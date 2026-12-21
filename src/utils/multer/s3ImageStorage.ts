import { DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3"
import { Upload } from "@aws-sdk/lib-storage"
import { randomBytes } from "crypto"
import { StorageEngine } from "multer"
import sharp from "sharp"
import { Readable } from "stream"

const BUCKET = "endoh"
const ACL = "public-read"

let s3Client: S3Client | undefined

// Credentials come from the standard AWS env vars (AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY).
// SDK v3 only reads AWS_REGION; prod sets AWS_DEFAULT_REGION (read by SDK v2), so accept both.
const getS3Client = () => {
  if (!s3Client)
    s3Client = new S3Client({
      region:
        process.env.AWS_REGION || process.env.AWS_DEFAULT_REGION || "us-east-1",
    })
  return s3Client
}

type S3ImageStorageOptions = {
  resize?: { width: number; height: number }
}

// Multer storage engine that uploads the file to S3, optionally resizing it with sharp.
// Replaces multer-sharp-s3, which only worked with aws-sdk v2.
export const createS3ImageStorage = (
  options: S3ImageStorageOptions = {}
): StorageEngine => ({
  _handleFile(req, file, cb) {
    let finished = false
    const done = (error: any, info?: any) => {
      if (finished) return
      finished = true
      cb(error, info)
    }

    // garantir que os nomes não se sobreponham
    const key = `${randomBytes(16).toString("hex")}-${file.originalname}`

    let body: Readable = file.stream
    if (options.resize) {
      const resizer = sharp().resize(options.resize.width, options.resize.height)
      resizer.on("error", (error) => {
        upload.abort().catch(() => {})
        done(error)
      })
      body = file.stream.pipe(resizer)
    }

    const upload = new Upload({
      client: getS3Client(),
      params: {
        Bucket: BUCKET,
        Key: key,
        Body: body,
        ACL,
        ContentType: file.mimetype,
      },
    })

    upload
      .done()
      .then((result) =>
        done(null, {
          ACL,
          Bucket: BUCKET,
          Key: key,
          key,
          ETag: result.ETag,
          Location: result.Location,
          ContentType: file.mimetype,
        })
      )
      .catch((error) => done(error))
  },

  _removeFile(req, file, cb) {
    const key = (file as any).Key as string | undefined
    if (!key) return cb(null)

    getS3Client()
      .send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }))
      .then(() => cb(null))
      .catch((error) => cb(error))
  },
})
