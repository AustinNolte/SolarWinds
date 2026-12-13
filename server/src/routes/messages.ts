import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { messages } from "../db/schema.js";
import { desc, eq } from "drizzle-orm";
import type { Messaged } from "shared";
import { authed } from "../middleware/authed.js";

export const messageRouter = Router();

const HISTORY_LIMIT = 50;

messageRouter.get(
  "/rooms/:id/messages",
  authed(async (req, res, user) => {
    const id = z.uuid().safeParse(req.params.id);
    if (!id.success) return res.status(400).json({ error: z.prettifyError(id.error) });

    const membership = await db.query.usersToChatRooms.findFirst({
      where: { userId: user.id, roomId: id.data },
    });
    if (!membership) return res.status(404).json({ error: "Room not found" });

    const rows = await db
      .select()
      .from(messages)
      .where(eq(messages.roomId, id.data))
      .orderBy(desc(messages.id))
      .limit(HISTORY_LIMIT);

    const history: Messaged[] = rows.reverse().map((row) => ({
      type: "Messaged",
      id: row.id,
      content: row.content,
      roomId: row.roomId,
      senderId: row.userId,
      sentAt: row.createdAt.toISOString(),
    }));

    return res.status(200).json({ messages: history });
  }),
);
