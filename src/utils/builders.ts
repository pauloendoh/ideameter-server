import { User } from "../generated/prisma/client"

export const buildUser = (p?: Partial<User>): User => ({
  id: "",
  googleId: "",
  username: "",
  email: "",
  password: "",
  isAdmin: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  lastOpenedGroupId: "",
  lastOnlineAt: new Date(),
  ...p,
})
