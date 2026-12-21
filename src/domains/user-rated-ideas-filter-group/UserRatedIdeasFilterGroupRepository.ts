import { Prisma } from "../../generated/prisma/client"
import myPrismaClient from "../../utils/myPrismaClient"
import { UserRatedIdeasFilterGroupDto } from "./types/UserRatedIdeasFilterGroupDto"

export class UserRatedIdeasFilterGroupRepository {
  constructor(private readonly prisma = myPrismaClient) {}

  findManyByUserId(userId: string) {
    return this.prisma.userRatedIdeasFilterGroup.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
    })
  }

  findById(id: string) {
    return this.prisma.userRatedIdeasFilterGroup.findUnique({
      where: { id },
    })
  }

  create(userId: string, dto: UserRatedIdeasFilterGroupDto) {
    return this.prisma.userRatedIdeasFilterGroup.create({
      data: {
        userId,
        name: dto.name.trim(),
        filters: dto.filters as Prisma.InputJsonObject,
      },
    })
  }

  update(id: string, dto: UserRatedIdeasFilterGroupDto) {
    return this.prisma.userRatedIdeasFilterGroup.update({
      where: { id },
      data: {
        name: dto.name.trim(),
        filters: dto.filters as Prisma.InputJsonObject,
      },
    })
  }

  delete(id: string) {
    return this.prisma.userRatedIdeasFilterGroup.delete({
      where: { id },
    })
  }
}
