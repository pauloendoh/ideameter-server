import "reflect-metadata"

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { mockClient } from "aws-sdk-client-mock"
import { Server } from "http"
import { sign } from "jsonwebtoken"
import { AddressInfo } from "net"
import { createExpressServer } from "routing-controllers"
import sharp from "sharp"
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import { User } from "../../generated/prisma/client"
import { myCurrentUserChecker } from "../auth/myCurrentUserChecker"
import myPrismaClient from "../myPrismaClient"

// Real express app + real Postgres (docker compose, see `npm run test`) + real sharp.
// Only S3 is mocked (aws-sdk-client-mock), so @aws-sdk/lib-storage still runs.

process.env.JWT_SECRET = "integration-test-secret"
process.env.IS_S3_STORAGE = "true"
// prod sets only AWS_DEFAULT_REGION (SDK v3 reads AWS_REGION)
delete process.env.AWS_REGION
process.env.AWS_DEFAULT_REGION = "us-east-1"
process.env.AWS_ACCESS_KEY_ID = "test"
process.env.AWS_SECRET_ACCESS_KEY = "test"

const s3Mock = mockClient(S3Client)

let server: Server
let baseUrl: string
let user: User
const createdImageUrls: string[] = []

const makePng = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: "#00ff00" } })
    .png()
    .toBuffer()

const upload = async (method: string, path: string, png: Buffer) => {
  const form = new FormData()
  form.append("file", new Blob([new Uint8Array(png)], { type: "image/png" }), "pic.png")
  return fetch(baseUrl + path, {
    method,
    headers: { "x-auth-token": sign({ userId: user.id }, process.env.JWT_SECRET!) },
    body: form,
  })
}

const lastPutObject = () => {
  const calls = s3Mock.commandCalls(PutObjectCommand)
  expect(calls.length).toBe(1)
  return calls[0].args[0].input
}

beforeAll(async () => {
  const unique = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  user = await myPrismaClient.user.create({
    data: {
      username: `upload-${unique}`,
      email: `upload-${unique}@test.com`,
      password: "not-used",
      profile: { create: { bio: "", pictureUrl: "" } },
    },
  })

  // imported after the env vars above: the multer configs read IS_S3_STORAGE on load
  const { ProfileController } = await import("../../domains/profile/ProfileController")
  const { GroupController } = await import("../../domains/group/GroupController")
  const { ProfileController: RteImageController } = await import(
    "../../domains/rteImage/RteImageController"
  )

  const app = createExpressServer({
    controllers: [ProfileController, GroupController, RteImageController],
    currentUserChecker: myCurrentUserChecker,
  })
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve())
  })
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

beforeEach(() => {
  s3Mock.reset()
  s3Mock.on(PutObjectCommand).resolves({ ETag: '"etag"' })
})

afterAll(async () => {
  await new Promise((resolve) => server?.close(resolve))
  await myPrismaClient.rteImage.deleteMany({
    where: { imageUrl: { in: createdImageUrls } },
  })
  // profile is removed by ON DELETE CASCADE
  await myPrismaClient.user.deleteMany({ where: { id: user?.id } })
})

describe("image upload routes with S3 storage (integration)", () => {
  it("PUT /profiles/picture resizes to 300x300 and saves the S3 URL in the profile", async () => {
    const res = await upload("PUT", "/profiles/picture", await makePng(800, 600))
    expect(res.status).toBe(200)

    const input = lastPutObject()
    expect(input).toMatchObject({
      Bucket: "endoh",
      ACL: "public-read",
      ContentType: "image/png",
    })
    expect(input.Key).toMatch(/^[0-9a-f]{32}-pic\.png$/)
    const meta = await sharp(input.Body as Buffer).metadata()
    expect([meta.width, meta.height]).toEqual([300, 300])

    const profile = await myPrismaClient.profile.findUnique({
      where: { userId: user.id },
    })
    expect(profile?.pictureUrl).toMatch(
      new RegExp(`^https://endoh\\.s3\\.(us-east-1\\.)?amazonaws\\.com/${input.Key}$`)
    )
  })

  it("PUT /group/image resizes to 300x300 and returns the S3 URL", async () => {
    const res = await upload("PUT", "/group/image", await makePng(800, 600))
    expect(res.status).toBe(200)

    const input = lastPutObject()
    const meta = await sharp(input.Body as Buffer).metadata()
    expect([meta.width, meta.height]).toEqual([300, 300])
    expect(await res.text()).toContain(input.Key!)
  })

  it("POST /rte-images keeps the original size and saves the S3 URL", async () => {
    const res = await upload("POST", "/rte-images", await makePng(800, 600))
    expect(res.status).toBe(200)

    const input = lastPutObject()
    const meta = await sharp(input.Body as Buffer).metadata()
    expect([meta.width, meta.height]).toEqual([800, 600])

    const rteImage = await res.json()
    createdImageUrls.push(rteImage.imageUrl)
    expect(rteImage.imageUrl).toContain(input.Key!)
    expect(rteImage.userId).toBe(user.id)
    await expect(
      myPrismaClient.rteImage.findUnique({ where: { imageUrl: rteImage.imageUrl } })
    ).resolves.not.toBeNull()
  })

  it("rejects a non-image file without calling S3", async () => {
    const form = new FormData()
    form.append("file", new Blob(["hello"], { type: "text/plain" }), "a.txt")
    const res = await fetch(baseUrl + "/profiles/picture", {
      method: "PUT",
      headers: { "x-auth-token": sign({ userId: user.id }, process.env.JWT_SECRET!) },
      body: form,
    })

    expect(res.status).toBeGreaterThanOrEqual(400)
    expect(s3Mock.commandCalls(PutObjectCommand)).toHaveLength(0)
  })
})
