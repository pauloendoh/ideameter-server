import { ConnectionOptions } from "tls"

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"]

// Prisma <= 6 (Rust engine) used sslmode=prefer by default: it encrypted the connection
// without validating the certificate. node-pg (Prisma 7 adapter) connects WITHOUT SSL unless
// asked, and the prod database rejects that ("no pg_hba.conf entry ... no encryption").
// - URL with sslmode: let node-pg handle it (returns undefined)
// - local database: no SSL (docker compose / tests)
// - otherwise: SSL without certificate validation, like the old default
export const getPgSslConfig = (
  connectionString: string | undefined
): ConnectionOptions | undefined => {
  if (!connectionString) return undefined

  let url: URL
  try {
    url = new URL(connectionString)
  } catch {
    return undefined
  }

  if (url.searchParams.has("sslmode")) return undefined
  if (LOCAL_HOSTS.includes(url.hostname.replace(/^\[|\]$/g, ""))) return undefined

  return { rejectUnauthorized: false }
}
