import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/prisma/client"
import { getPgSslConfig } from "./getPgSslConfig"

// unique prisma client to avoid error
// "FATAL: sorry, too many clients already"
const myPrismaClient = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL,
    ssl: getPgSslConfig(process.env.DATABASE_URL),
  }),
})
export default myPrismaClient
