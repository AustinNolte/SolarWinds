import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { usersToChatRooms, invitations } from "../db/schema.js";
import { pushToUser } from "../websocket/protocols.js";
import type { Invite } from "shared";
import { createInviteSchema } from "shared";
import { authed } from "../middleware/authed.js";

export const inviteRouter = Router();

inviteRouter.post(
  "/invites",
  authed(async (req, res, user) => {
    // 1. Validation — shape of what the client sent (untrusted input)
    const parsed = createInviteSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: z.prettifyError(parsed.error) });
    const { roomId, invitedUserId } = parsed.data;

    // 2. Does the invitee exist? Client-supplied reference, so verify.
    //    SELECTs never throw constraint codes — an empty result IS the answer.
    const invitedUser = await db.query.users.findFirst({ where: { id: invitedUserId } });
    if (!invitedUser) return res.status(404).json({ error: "User to be invited does not exist" });

    // 3. Is the invitee already a member? Pure business rule — no constraint
    //    enforces it, so a query is the only line of defense.
    const inviteeMembership = await db.query.usersToChatRooms.findFirst({
      where: { userId: invitedUserId, roomId },
    });
    if (inviteeMembership)
      return res.status(409).json({ error: "User is already a member of this room" });

    // 4. Is the inviter a member? (authorization — WHERE clause with both keys,
    //    the database does the comparing). `with: room` grabs the room's name
    //    so the Invited frame below needs no second query.
    const inviterMembership = await db.query.usersToChatRooms.findFirst({
      where: { userId: user.id, roomId },
      with: { room: true },
    });
    if (!inviterMembership) return res.status(404).json({ error: "Room not found" });

    // 5. Insert — the one mutating statement, so the one that throws constraint
    //    codes. 05 = duplicate (unique index), 03 = missing (FK, race safety net).
    let invite: typeof invitations.$inferSelect | undefined;
    try {
      const [row] = await db
        .insert(invitations)
        .values({ roomId, invitedUserId, invitedByUserId: user.id })
        .returning();
      invite = row;
    } catch (err) {
      const code =
        (err as { code?: string; cause?: { code?: string } }).cause?.code ??
        (err as { code?: string }).code;
      if (code === "23505")
        return res.status(409).json({ error: "An invite is already pending for this user" });
      if (code === "23503") return res.status(404).json({ error: "Room not found" });
      throw err;
    }
    if (!invite) return res.status(500).json({ error: "Could not create invite, try again later" });

    // 6. Notification — best-effort ping to the invitee's live connections.
    //    The DB row above is the delivery; this is just the doorbell.
    const frame: Invite = {
      type: "Invite",
      roomId,
      // Non-null assertion: invitations.room_id is NOT NULL, so a matching
      // membership row always has its room.
      roomName: inviterMembership.room!.name,
      invitedByUserId: user.id,
      inviteId: invite.id,
    };
    pushToUser(invitedUserId, frame);

    // 7. The durable answer to the inviter.
    return res.status(201).json({ invite });
  }),
);
