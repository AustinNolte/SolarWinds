import { WebSocket } from "ws";
import type { Connection } from "./connection.js";
import type { ServerToClientMessages } from "shared";

const rooms = new Map<string, Set<Connection>>();
const connByUser = new Map<string, Set<Connection>>();

export function join(conn: Connection, roomId: string): void {
  let set = rooms.get(roomId);
  if (!set) {
    set = new Set();
    rooms.set(roomId, set);
  }
  set.add(conn);
  conn.rooms.add(roomId);
}

export function leave(conn: Connection, roomId: string): void {
  rooms.get(roomId)?.delete(conn);
  conn.rooms.delete(roomId);
}

export function broadcast(
  connFromUser: Connection,
  roomId: string,
  payload: ServerToClientMessages,
): void {
  rooms.get(roomId)?.forEach((conn) => {
    if (conn.ws.readyState === WebSocket.OPEN && conn != connFromUser)
      conn.ws.send(JSON.stringify(payload));
  });
}

export function pushToUser(userId: string, payload: ServerToClientMessages): void {
  connByUser.get(userId)?.forEach((conn) => {
    if (conn.ws.readyState === WebSocket.OPEN) conn.ws.send(JSON.stringify(payload));
  });
}

export function removeConnection(conn: Connection): void {
  conn.rooms.forEach((roomId) => {
    const set = rooms.get(roomId);
    set?.delete(conn);
    if (set && set.size === 0) rooms.delete(roomId);
  });
  conn.rooms.clear();

  connByUser.get(conn.userId)?.delete(conn);
  if (connByUser.get(conn.userId)?.size === 0) connByUser.delete(conn.userId);
}

export function registerConnection(conn: Connection): void {
  let set = connByUser.get(conn.userId);
  if (!set) {
    set = new Set();
    connByUser.set(conn.userId, set);
  }
  set.add(conn);
}
