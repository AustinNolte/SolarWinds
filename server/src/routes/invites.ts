import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { chatRooms, usersToChatRooms, invitations } from "../db/schema.js";
import { and, eq } from "drizzle-orm";
import { createChatRoomSchema, updateChatRoomSchema } from "shared";
import { authed } from "../middleware/authed.js";

export const inviteRouter = Router();
