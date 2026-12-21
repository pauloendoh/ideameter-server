import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../generated/prisma/client"

// unique prisma client to avoid error
// "FATAL: sorry, too many clients already"
const myPrismaClient = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
})
export default myPrismaClient
