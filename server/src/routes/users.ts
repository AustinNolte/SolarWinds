import { Router } from "express";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { authed } from "../middleware/authed.js";

export const userRouter = Router();
userRouter.get(
  "/users",
  authed(async (_req, res, _user) => {
    const allUsers = await db
      .select({ id: users.id, name: users.name, profilePicture: users.profilePicture })
      .from(users);

    return res.status(200).json({ users: allUsers });
  }),
);
