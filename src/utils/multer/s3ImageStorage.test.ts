import sharp from "sharp"
import { Readable } from "stream"
import { describe, expect, test, vi } from "vitest"

const uploadedParams: any[] = []
const uploadedBodies: Buffer[] = []

vi.mock("@aws-sdk/lib-storage", () => ({
  Upload: class {
    constructor(private readonly args: any) {
      uploadedParams.push(args.params)
    }
    async done() {
      const chunks: Buffer[] = []
      for await (const chunk of this.args.params.Body) chunks.push(chunk)
      uploadedBodies.push(Buffer.concat(chunks))
      return {
        ETag: '"etag"',
        Location: `https://endoh.s3.amazonaws.com/${this.args.params.Key}`,
      }
    }
    async abort() {}
  },
}))

import { createS3ImageStorage } from "./s3ImageStorage"

const handleFile = (storage: any, file: any) =>
  new Promise<any>((resolve, reject) =>
    storage._handleFile({}, file, (err: any, info: any) =>
      err ? reject(err) : resolve(info)
    )
  )

const makePng = (width: number, height: number) =>
  sharp({
    create: { width, height, channels: 3, background: "#ff0000" },
  })
    .png()
    .toBuffer()

describe("createS3ImageStorage", () => {
  test("resizes the image and returns the S3 Location", async () => {
    const png = await makePng(800, 600)
    const storage = createS3ImageStorage({ resize: { width: 300, height: 300 } })

    const info = await handleFile(storage, {
      originalname: "pic.png",
      mimetype: "image/png",
      stream: Readable.from([png]),
    })

    expect(info.Location).toMatch(/^https:\/\/endoh\.s3\.amazonaws\.com\/[0-9a-f]{32}-pic\.png$/)
    expect(uploadedParams[uploadedParams.length - 1]).toMatchObject({
      Bucket: "endoh",
      ACL: "public-read",
      ContentType: "image/png",
    })
    const meta = await sharp(uploadedBodies[uploadedBodies.length - 1]).metadata()
    expect([meta.width, meta.height]).toEqual([300, 300])
  })

  test("uploads the original file when no resize is set", async () => {
    const png = await makePng(800, 600)
    const storage = createS3ImageStorage()

    const info = await handleFile(storage, {
      originalname: "pic.png",
      mimetype: "image/png",
      stream: Readable.from([png]),
    })

    expect(info.Location).toContain("-pic.png")
    expect(uploadedBodies[uploadedBodies.length - 1].equals(png)).toBe(true)
  })

  test("fails when the file is not a valid image and resize is set", async () => {
    const storage = createS3ImageStorage({ resize: { width: 300, height: 300 } })

    await expect(
      handleFile(storage, {
        originalname: "bad.png",
        mimetype: "image/png",
        stream: Readable.from([Buffer.from("not an image")]),
      })
    ).rejects.toThrow()
  })
})
