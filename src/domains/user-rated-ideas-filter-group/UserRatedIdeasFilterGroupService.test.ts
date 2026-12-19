import { describe, expect, it, vi } from "vitest"
import { UserRatedIdeasFilterGroupRepository } from "./UserRatedIdeasFilterGroupRepository"
import { UserRatedIdeasFilterGroupService } from "./UserRatedIdeasFilterGroupService"

const dto = { name: "My open ideas", filters: { completed: false } }

const buildRepo = (found: { id: string; userId: string } | null) =>
  ({
    findById: vi.fn().mockResolvedValue(found),
    update: vi.fn().mockResolvedValue({ ...found, ...dto }),
    delete: vi.fn().mockResolvedValue(found),
  } as unknown as UserRatedIdeasFilterGroupRepository)

describe("UserRatedIdeasFilterGroupService", () => {
  it("updates when requester is the owner", async () => {
    const repo = buildRepo({ id: "g1", userId: "u1" })
    const sut = new UserRatedIdeasFilterGroupService(repo)
    await sut.updateFilterGroup("u1", "g1", dto)
    expect(repo.update).toHaveBeenCalledWith("g1", dto)
  })

  it("throws 403 when updating someone else's group", async () => {
    const repo = buildRepo({ id: "g1", userId: "u2" })
    const sut = new UserRatedIdeasFilterGroupService(repo)
    await expect(sut.updateFilterGroup("u1", "g1", dto)).rejects.toMatchObject({ httpCode: 403 })
    expect(repo.update).not.toHaveBeenCalled()
  })

  it("throws 404 when deleting a non-existing group", async () => {
    const repo = buildRepo(null)
    const sut = new UserRatedIdeasFilterGroupService(repo)
    await expect(sut.deleteFilterGroup("u1", "g1")).rejects.toMatchObject({ httpCode: 404 })
    expect(repo.delete).not.toHaveBeenCalled()
  })
})
