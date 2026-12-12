import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { usersToChatRooms, invitations } from "../db/schema.js";
import { pushToUser } from "../websocket/protocols.js";
import type { Invite, InviteAccepted, InviteDeclined } from "shared";
import { createInviteSchema } from "shared";
import { authed } from "../middleware/authed.js";
import { and, eq } from "drizzle-orm";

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

inviteRouter.get(
  "/invites",
  authed(async (_req, res, user) => {
    const invites = await db.query.invitations.findMany({
      where: { invitedUserId: user.id },
      with: { room: true },
    });
    return res.status(200).json({ invites: invites });
  }),
);

inviteRouter.post(
  "/invites/:id/accept",
  authed(async (req, res, user) => {
    const id = z.uuid().safeParse(req.params.id);
    if (!id.success) return res.status(400).json({ error: z.prettifyError(id.error) });

    // The transaction does DB work only and reports what happened through its
    // return value; the handler turns outcomes into HTTP *outside*. Responses
    // never leave from inside the callback, and the callback never returns a
    // response object.
    const result = await db.transaction(async (tx) => {
      // Consume the invite first (delete-on-terminal): accepting must always
      // end with the invite gone. No row matched means nothing was written,
      // so a plain return commits an empty, no-op transaction.
      const [invite] = await tx
        .delete(invitations)
        .where(and(eq(invitations.id, id.data), eq(invitations.invitedUserId, user.id)))
        .returning();
      if (!invite) return { outcome: "notFound" as const };

      try {
        await tx
          .insert(usersToChatRooms)
          .values({ userId: invite.invitedUserId, roomId: invite.roomId });
        return { outcome: "accepted" as const, invite };
      } catch (err) {
        const code =
          (err as { code?: string; cause?: { code?: string } }).cause?.code ??
          (err as { code?: string }).code;
        // Already a member (e.g. raced a leave/re-join): swallow and keep the
        // commit — it consumes the stale invite. Anything else rethrows, which
        // aborts the transaction (rollback-by-throw).
        if (code === "23505") return { outcome: "alreadyMember" as const, invite };
        throw err;
      }
    });

    switch (result.outcome) {
      case "notFound":
        return res.status(404).json({ error: "Invite cannot be found" });
      case "alreadyMember":
        // The stale invite was consumed by the commit either way.
        return res.status(409).json({ error: "You are already a member of this room" });
      case "accepted": {
        // Live ping to the inviter so their view updates without a refresh.
        const frame: InviteAccepted = {
          type: "InviteAccepted",
          roomId: result.invite.roomId,
          acceptedUserId: user.id,
        };
        pushToUser(result.invite.invitedByUserId, frame);

        // 200 carries the roomId so the accepting client can immediately
        // send its WS Join (which now passes the handleJoin gate, since the
        // membership row was just created in the same transaction).
        return res.status(200).json({ roomId: result.invite.roomId });
      }
    }
  }),
);

inviteRouter.post(
  "/invites/:id/decline",
  authed(async (req, res, user) => {
    const id = z.uuid().safeParse(req.params.id);
    if (!id.success) return res.status(400).json({ error: z.prettifyError(id.error) });

    // One delete with returning: authz, existence, and the row all in one
    // statement — the old findFirst + truthiness check on a non-returning
    // delete was redundant.
    const [deleted] = await db
      .delete(invitations)
      .where(and(eq(invitations.id, id.data), eq(invitations.invitedUserId, user.id)))
      .returning();

    if (!deleted) {
      return res.status(404).json({ error: "Invite cannot be found" });
    }

    const frame: InviteDeclined = {
      type: "InviteDeclined",
      roomId: deleted.roomId,
    };
    pushToUser(deleted.invitedByUserId, frame);

    return res.status(200).json({ status: "ok" });
  }),
);
