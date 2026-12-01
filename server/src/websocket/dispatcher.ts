import type { Connection } from "./connection.js";
import { clientToServerSchema, joinMessageSchema } from "shared";
import type { Join, Leave, Message, SocketError } from "shared";

type DispatchError = SocketError | void;
/*
 * dispatches websockets messages into their respective methods
 * requires two variables, conn -> Connection in ./connection.ts and payload which is the RawData in string format
 */
export function dispatch(conn: Connection, payload: string): void {
  const parsed = clientToServerSchema.safeParse(JSON.parse(payload));

  if (!parsed.success) {
    conn.ws.send(JSON.stringify({ type: "error", message: "invalid message" }));
    return;
  }
  switch (parsed.data.type) {
    case "Join": {
      const err: DispatchError = handleJoin(conn, parsed.data);
      if (err) {
        conn.ws.send(JSON.stringify(err));
      }

      break;
    }
    case "Message": {
      const err: DispatchError = handleMessage(conn, parsed.data);
      if (err) {
        conn.ws.send(JSON.stringify(err));
      }

      break;
    }
    case "Leave": {
      const err: DispatchError = handleLeave(conn, parsed.data);
      if (err) {
        conn.ws.send(JSON.stringify(err));
      }
      break;
    }
  }
}

function handleJoin(conn: Connection, message: Join): DispatchError {}
function handleMessage(conn: Connection, message: Message): DispatchError {}
function handleLeave(conn: Connection, message: Leave): DispatchError {}
