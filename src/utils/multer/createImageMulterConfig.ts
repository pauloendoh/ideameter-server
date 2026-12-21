import { randomBytes } from "crypto"
import multer, { diskStorage } from "multer"
import path from "path"
import { createS3ImageStorage } from "./s3ImageStorage"

const UPLOAD_PATH = path.resolve(__dirname, "../../../public/uploads")
const ALLOWED_MIMES = ["image/jpeg", "image/pjpeg", "image/png", "image/gif"]

const localDiskStorage = diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_PATH)
  },

  filename: (req, file, cb) => {
    // garantir que os nomes não se sobreponham
    // usa-se um hash
    randomBytes(16, (err, hash) => {
      if (err) return cb(err, "")

      cb(null, `${hash.toString("hex")}-${file.originalname}`)
    })
  },
})

// Image upload config shared by the profile/group picture and the RTE images.
// IS_S3_STORAGE=true uploads to S3 (with optional resize); otherwise saves to public/uploads.
export const createImageMulterConfig = (
  options: { resize?: { width: number; height: number } } = {}
): multer.Options => ({
  storage:
    process.env.IS_S3_STORAGE === "true"
      ? createS3ImageStorage(options)
      : localDiskStorage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIMES.includes(file.mimetype)) {
      cb(null, true)
    } else {
      cb(new Error("Invalid file type."))
    }
  },
})
