import ForbiddenError403 from "../../utils/errors/ForbiddenError403"
import NotFoundError404 from "../../utils/errors/NotFoundError404"
import { UserRatedIdeasFilterGroupDto } from "./types/UserRatedIdeasFilterGroupDto"
import { UserRatedIdeasFilterGroupRepository } from "./UserRatedIdeasFilterGroupRepository"

export class UserRatedIdeasFilterGroupService {
  constructor(private readonly repo = new UserRatedIdeasFilterGroupRepository()) {}

  findMyFilterGroups(requesterId: string) {
    return this.repo.findManyByUserId(requesterId)
  }

  createFilterGroup(requesterId: string, dto: UserRatedIdeasFilterGroupDto) {
    return this.repo.create(requesterId, dto)
  }

  async updateFilterGroup(
    requesterId: string,
    id: string,
    dto: UserRatedIdeasFilterGroupDto
  ) {
    await this.#throwIfNotOwner(requesterId, id)
    return this.repo.update(id, dto)
  }

  async deleteFilterGroup(requesterId: string, id: string) {
    await this.#throwIfNotOwner(requesterId, id)
    await this.repo.delete(id)
    return true
  }

  async #throwIfNotOwner(requesterId: string, id: string) {
    const found = await this.repo.findById(id)
    if (!found) throw new NotFoundError404("Filter group not found")
    if (found.userId !== requesterId)
      throw new ForbiddenError403("Not allowed")
    return found
  }
}
