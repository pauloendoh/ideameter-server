import "reflect-metadata"

import { Server } from "http"
import { sign } from "jsonwebtoken"
import { AddressInfo } from "net"
import { createExpressServer } from "routing-controllers"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { myCurrentUserChecker } from "../../utils/auth/myCurrentUserChecker"
import myPrismaClient from "../../utils/myPrismaClient"
import { GroupController } from "../group/GroupController"
import { AuthController } from "./AuthController"

// Real express app + real Postgres (docker compose, see `npm run test`) + real bcrypt/jsonwebtoken.
// Only the email provider (Resend) is mocked.

const sendEmail = vi.fn().mockResolvedValue({ data: { id: "email" }, error: null })
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendEmail }
  },
}))

process.env.JWT_SECRET = "integration-test-secret"

let server: Server
let baseUrl: string
const unique = `${Date.now()}${Math.random().toString(36).slice(2, 8)}`
const username = `auth${unique}`
const email = `auth-${unique}@test.com`
const password = "secret123"

const post = (path: string, body: unknown) =>
  fetch(baseUrl + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })

const getGroups = (token: string) =>
  fetch(baseUrl + "/group", { headers: { "x-auth-token": token } })

beforeAll(async () => {
  const app = createExpressServer({
    controllers: [AuthController, GroupController],
    currentUserChecker: myCurrentUserChecker,
  })
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve())
  })
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  await new Promise((resolve) => server?.close(resolve))
  await myPrismaClient.user.deleteMany({ where: { username } })
})

describe("AuthController (integration)", () => {
  let token: string
  let userId: string

  it("registers a user with a bcrypt hash and returns a valid JWT", async () => {
    const res = await post("/auth/register", {
      email,
      username,
      password1: password,
      password2: password,
    })
    expect(res.status).toBe(200)

    const body = await res.json()
    expect(body).toMatchObject({ username, email })
    expect(body.token).toEqual(expect.any(String))
    userId = body.id

    const saved = await myPrismaClient.user.findUnique({ where: { id: userId } })
    expect(saved?.password).toMatch(/^\$2[aby]\$10\$/)
    expect(saved?.password).not.toBe(password)
  })

  it("logs in with username or email and the right password", async () => {
    for (const identificator of [username, email]) {
      const res = await post("/auth/login", { identificator, password })
      expect(res.status).toBe(200)
      const body = await res.json()
      expect(body.id).toBe(userId)
      token = body.token
    }
  })

  it("rejects login with the wrong password", async () => {
    const res = await post("/auth/login", { identificator: username, password: "wrong-pass" })
    expect(res.status).toBe(400)
    expect((await res.json()).message).toBe("Password not correct")
  })

  it("accepts the login token on an authenticated route", async () => {
    const res = await getGroups(token)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual([])
  })

  it("rejects an invalid token", async () => {
    const res = await getGroups("not-a-jwt")
    expect(res.status).toBe(401)
  })

  it("rejects a token signed with another secret", async () => {
    const res = await getGroups(sign({ userId }, "another-secret"))
    expect(res.status).toBe(401)
  })

  it("rejects an expired token", async () => {
    const expired = sign({ userId, exp: Math.floor(Date.now() / 1000) - 60 }, process.env.JWT_SECRET!)
    const res = await getGroups(expired)
    expect(res.status).toBe(401)
  })
})
