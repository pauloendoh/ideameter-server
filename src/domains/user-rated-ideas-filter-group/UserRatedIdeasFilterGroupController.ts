import { User } from "../../generated/prisma/client"
import {
  Body,
  CurrentUser,
  Delete,
  Get,
  JsonController,
  Param,
  Post,
  Put,
} from "routing-controllers"
import { UserRatedIdeasFilterGroupDto } from "./types/UserRatedIdeasFilterGroupDto"
import { UserRatedIdeasFilterGroupService } from "./UserRatedIdeasFilterGroupService"

// explicit `type` so validation also works where decorator metadata
// is not emitted (eg: vitest/esbuild); global validation is off in this app
const bodyOptions = {
  required: true,
  validate: true,
  type: UserRatedIdeasFilterGroupDto,
}

@JsonController()
export class UserRatedIdeasFilterGroupController {
  constructor(private readonly service = new UserRatedIdeasFilterGroupService()) {}

  @Get("/me/rated-ideas-filter-groups")
  findMyFilterGroups(@CurrentUser({ required: true }) user: User) {
    return this.service.findMyFilterGroups(user.id)
  }

  @Post("/me/rated-ideas-filter-groups")
  createFilterGroup(
    @CurrentUser({ required: true }) user: User,
    @Body(bodyOptions) body: UserRatedIdeasFilterGroupDto
  ) {
    return this.service.createFilterGroup(user.id, body)
  }

  @Put("/me/rated-ideas-filter-groups/:id")
  updateFilterGroup(
    @CurrentUser({ required: true }) user: User,
    @Param("id") id: string,
    @Body(bodyOptions) body: UserRatedIdeasFilterGroupDto
  ) {
    return this.service.updateFilterGroup(user.id, id, body)
  }

  @Delete("/me/rated-ideas-filter-groups/:id")
  deleteFilterGroup(
    @CurrentUser({ required: true }) user: User,
    @Param("id") id: string
  ) {
    return this.service.deleteFilterGroup(user.id, id)
  }
}
