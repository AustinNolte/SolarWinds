import { WebSocket } from "ws";

export interface Connection {
  ws: WebSocket;
  userId: string;
  rooms: Set<string>;
}
