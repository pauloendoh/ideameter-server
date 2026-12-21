import { User } from "../../../generated/prisma/client";
import { Request } from "express";

export interface MyAuthRequest extends Request {
  user: User;
}
