import "reflect-metadata"

import { User } from "../../generated/prisma/client"
import { AddressInfo } from "net"
import { Server } from "http"
import { sign } from "jsonwebtoken"
import { createExpressServer } from "routing-controllers"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { myCurrentUserChecker } from "../../utils/auth/myCurrentUserChecker"
import myPrismaClient from "../../utils/myPrismaClient"
import { FILTERS_MAX_JSON_LENGTH } from "./types/UserRatedIdeasFilterGroupDto"
import { UserRatedIdeasFilterGroupController } from "./UserRatedIdeasFilterGroupController"

// Real express app + real Postgres (docker compose, see `npm run test`).
// Nothing is mocked.

process.env.JWT_SECRET = "integration-test-secret"

const route = "/me/rated-ideas-filter-groups"

let server: Server
let baseUrl: string
let owner: User
let other: User

const createUser = (suffix: string) => {
  const unique = `${suffix}-${Date.now()}-${Math.random().toString(36).slice(2)}`
  return myPrismaClient.user.create({
    data: {
      username: `filter-group-${unique}`,
      email: `filter-group-${unique}@test.com`,
      password: "not-used",
    },
  })
}

const call = (
  user: User,
  method: string,
  path: string,
  body?: unknown
): Promise<Response> =>
  fetch(baseUrl + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-auth-token": sign({ userId: user.id }, process.env.JWT_SECRET!),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

beforeAll(async () => {
  owner = await createUser("owner")
  other = await createUser("other")

  const app = createExpressServer({
    controllers: [UserRatedIdeasFilterGroupController],
    currentUserChecker: myCurrentUserChecker,
  })
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve())
  })
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
})

afterAll(async () => {
  await new Promise((resolve) => server?.close(resolve))
  // groups are removed by ON DELETE CASCADE
  await myPrismaClient.user.deleteMany({
    where: { id: { in: [owner?.id, other?.id].filter(Boolean) } },
  })
})

describe("UserRatedIdeasFilterGroupController (integration)", () => {
  it("runs the full CRUD for the owner and blocks other users", async () => {
    // create
    const createRes = await call(owner, "POST", route, {
      name: "  My open ideas  ",
      filters: { completion: "not-completed" },
    })
    expect(createRes.status).toBe(200)
    const created = await createRes.json()
    expect(created).toMatchObject({
      userId: owner.id,
      name: "My open ideas",
      filters: { completion: "not-completed" },
    })

    // list: owner sees it, other user does not
    const ownerList = await (await call(owner, "GET", route)).json()
    expect(ownerList.map((g: any) => g.id)).toEqual([created.id])
    const otherList = await (await call(other, "GET", route)).json()
    expect(otherList).toEqual([])

    // update by other user -> 403, unchanged
    const forbiddenUpdate = await call(other, "PUT", `${route}/${created.id}`, {
      name: "Hacked",
      filters: {},
    })
    expect(forbiddenUpdate.status).toBe(403)

    // update by owner
    const updateRes = await call(owner, "PUT", `${route}/${created.id}`, {
      name: "Completed ideas",
      filters: { completion: "completed" },
    })
    expect(updateRes.status).toBe(200)
    expect(await updateRes.json()).toMatchObject({
      name: "Completed ideas",
      filters: { completion: "completed" },
    })

    // delete by other user -> 403
    const forbiddenDelete = await call(other, "DELETE", `${route}/${created.id}`)
    expect(forbiddenDelete.status).toBe(403)

    // delete by owner
    const deleteRes = await call(owner, "DELETE", `${route}/${created.id}`)
    expect(deleteRes.status).toBe(200)
    expect(await (await call(owner, "GET", route)).json()).toEqual([])

    // delete again -> 404
    const notFound = await call(owner, "DELETE", `${route}/${created.id}`)
    expect(notFound.status).toBe(404)
  })

  it("returns 401 without a valid token", async () => {
    const res = await fetch(baseUrl + route)
    expect([401, 403]).toContain(res.status)
  })

  it.each([
    ["blank name", { name: "   ", filters: {} }],
    ["name too long", { name: "a".repeat(101), filters: {} }],
    ["filters not an object", { name: "ok", filters: "x" }],
    [
      "filters too big",
      { name: "ok", filters: { labels: "a".repeat(FILTERS_MAX_JSON_LENGTH) } },
    ],
  ])("returns 400 for %s", async (_, body) => {
    const res = await call(owner, "POST", route, body)
    expect(res.status).toBe(400)
  })
})
