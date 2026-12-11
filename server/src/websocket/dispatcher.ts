import type { Connection } from "./connection.js";
import { clientToServerSchema } from "shared";
import type {
  ClientToServerMessages,
  Join,
  Leave,
  Message,
  ServerToClientMessages,
  SocketError,
  Joined,
  Messaged,
  Left,
} from "shared";
import { uuid, z } from "zod";
import { db } from "../db/index.js";
import { messages, usersToChatRooms } from "../db/schema.js";
import { broadcast, join, leave } from "./protocols.js";
import { and, eq } from "drizzle-orm";

type DispatchReturn = ServerToClientMessages | void;
/*
 * dispatches websockets messages into their respective methods
 * requires two variables, conn -> Connection in ./connection.ts and payload which is the RawData in string format
 */
export async function dispatch(conn: Connection, payload: string) {
  const raw = tryJSONParse(payload);
  if (raw === undefined) {
    conn.ws.send(JSON.stringify({ type: "error", message: "invalid message" }));
    return;
  }
  const parsed = clientToServerSchema.safeParse(raw);
  if (!parsed.success) {
    conn.ws.send(JSON.stringify({ type: "error", message: "invalid message" }));
    return;
  }
  const reply = await run(conn, parsed.data);
  if (reply) {
    conn.ws.send(JSON.stringify(reply));
  }
}

/*
 * Routes a validated message to its handler. Returns an error only;
 * successful outcomes are delivered via broadcast.
 */
async function run(conn: Connection, data: ClientToServerMessages): Promise<DispatchReturn> {
  switch (data.type) {
    case "Join":
      return handleJoin(conn, data);
    case "Message":
      return handleMessage(conn, data);
    case "Leave":
      return handleLeave(conn, data);
  }
}

async function handleJoin(conn: Connection, message: Join): Promise<DispatchReturn> {
  try {
    await db
      .insert(usersToChatRooms)
      .values({ userId: conn.userId, roomId: message.roomId })
      .onConflictDoNothing();
  } catch (err) {
    const code =
      (err as { code?: string; cause?: { code?: string } }).cause?.code ??
      (err as { code?: string }).code;
    if (code === "23503") {
      const err: SocketError = { type: "Error", message: "room not found" };
      return err;
    }
    throw err;
  }
  join(conn, message.roomId);
  // Delivery rule: broadcast reaches everyone in the room, excluding the user
  const rMessage: Joined = { type: "Joined", roomId: message.roomId, userId: conn.userId };
  conn.ws.send(JSON.stringify(rMessage));
  broadcast(conn, message.roomId, rMessage);
}

async function handleMessage(conn: Connection, message: Message): Promise<DispatchReturn> {
  if (!conn.rooms.has(message.roomId)) {
    const err: SocketError = { type: "Error", message: "you are not a member of this room" };
    return err;
  }

  try {
    const [newMessage] = await db
      .insert(messages)
      .values({ content: message.content, userId: conn.userId, roomId: message.roomId })
      .returning();
    const rMessage: Messaged = {
      type: "Messaged",
      content: message.content,
      roomId: message.roomId,
      senderId: conn.userId,
      sentAt: newMessage.createdAt.toISOString(),
      id: newMessage.id,
    };

    conn.ws.send(JSON.stringify(rMessage));
    broadcast(conn, message.roomId, rMessage);
  } catch {
    const err: SocketError = {
      type: "Error",
      message: "Message could not be sent, try again later",
    };
    return err;
  }
}
async function handleLeave(conn: Connection, message: Leave): Promise<DispatchReturn> {
  try {
    await db
      .delete(usersToChatRooms)
      .where(
        and(eq(usersToChatRooms.userId, conn.userId), eq(usersToChatRooms.roomId, message.roomId)),
      );
    // Direct confirmation to the leaver, then broadcast the departure to the
    // remaining members before the connection leaves the room set.
    const rMessage: Left = { type: "Left", roomId: message.roomId, userId: conn.userId };
    conn.ws.send(JSON.stringify(rMessage));
    broadcast(conn, message.roomId, rMessage);
    leave(conn, message.roomId);
  } catch {
    const err: SocketError = { type: "Error", message: "Could not leave room, try again later" };
    return err;
  }
}

function tryJSONParse(payload: string): unknown {
  try {
    return JSON.parse(payload);
  } catch {
    return undefined;
  }
}
