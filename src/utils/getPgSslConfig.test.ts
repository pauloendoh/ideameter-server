import { describe, expect, test } from "vitest"
import { getPgSslConfig } from "./getPgSslConfig"

describe("getPgSslConfig", () => {
  test("remote database without sslmode -> SSL without certificate validation", () => {
    expect(
      getPgSslConfig("postgresql://postgres:pw@db.example.com:5432/ideameter")
    ).toEqual({ rejectUnauthorized: false })
  })

  test("sslmode in the URL -> leaves it to node-pg", () => {
    expect(
      getPgSslConfig("postgresql://u:p@db.example.com/ideameter?sslmode=disable")
    ).toBeUndefined()
    expect(
      getPgSslConfig("postgresql://u:p@db.example.com/ideameter?sslmode=verify-full")
    ).toBeUndefined()
  })

  test("local database -> no SSL", () => {
    expect(getPgSslConfig("postgresql://prisma:prisma@localhost:5433/tests")).toBeUndefined()
    expect(getPgSslConfig("postgresql://u:p@127.0.0.1/db")).toBeUndefined()
  })

  test("missing or invalid URL -> undefined", () => {
    expect(getPgSslConfig(undefined)).toBeUndefined()
    expect(getPgSslConfig("not a url")).toBeUndefined()
  })
})
