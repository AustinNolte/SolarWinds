import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  type ReactNode,
  useRef,
  useCallback,
} from "react";
import {
  serverToClientSchema,
  type Invite,
  type InviteAccepted,
  type InviteDeclined,
  type Join,
  type Leave,
  type SendMessage,
  type ServerToClientMessages,
  type SocketError,
} from "shared";
import { useAuth } from "../auth/AuthContext";

type ConnectionStatus = "connecting" | "connected" | "disconnected";
type InviteTypes = Invite | InviteAccepted | InviteDeclined;

interface SocketContextValue {
  // current status of connetion
  status: ConnectionStatus;

  // messages from server
  messages: ServerToClientMessages[];
  wsError: SocketError | null;
  invites: InviteTypes[];
  resolveInvite: (inviteId: string) => void;

  // messages TO server
  sendJoin: (mesage: Join) => void;
  sendMessage: (message: SendMessage) => void;
  sendLeave: (message: Leave) => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

export default function SocketProvider({ children }: { children: ReactNode }) {
  const wsRef = useRef<WebSocket | null>(null);
  const [status, setStatus] = useState<ConnectionStatus>("disconnected");
  const [messages, setMessages] = useState<ServerToClientMessages[]>([]);
  const [wsError, setWSError] = useState<SocketError | null>(null);
  const [invites, setInvites] = useState<InviteTypes[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      wsRef.current?.close();
      wsRef.current = null;
      setStatus("disconnected");
      return;
    }
    setStatus("connecting");
    const ws = new WebSocket(import.meta.env.VITE_WS_ADDRESS ?? "ws://localhost:3000");
    wsRef.current = ws;

    ws.onopen = () => setStatus("connected");

    ws.onclose = () => setStatus("disconnected");

    ws.onerror = () => setStatus("disconnected");

    ws.onmessage = (event) => {
      try {
        const parsed = serverToClientSchema.safeParse(JSON.parse(event.data));
        if (!parsed.success) {
          console.error("invalid server message", parsed.error);
          return;
        }
        const frame = parsed.data;
        if (frame.type === "Error") {
          setWSError(frame);
          return;
        }
        if (frame.type === "Invite" || frame.type === "InviteAccepted" || frame.type === "InviteDeclined") {
          setInvites((prev) => [...prev, frame]);
          return;
        }
        setMessages((prev) => [...prev, frame]);
        setWSError(null);
      } catch {
        console.error("malformed frame from server");
      }
    };
    return () => {
      ws.close();
      wsRef.current = null;
      setStatus("disconnected");
      setWSError(null);
      setMessages([]);
      setInvites([]);
    };
  }, [user]);

  const send = useCallback((payload: unknown) => {
    wsRef.current?.send(JSON.stringify(payload));
  }, []);
  const sendJoin = useCallback((message: Join) => send(message), [send]);
  const sendMessage = useCallback((message: SendMessage) => send(message), [send]);
  const sendLeave = useCallback((message: Leave) => send(message), [send]);
  const resolveInvite = useCallback((inviteId: string) => {
    setInvites((prev) =>
      prev.filter((frame) => !(frame.type === "Invite" && frame.inviteId === inviteId)),
    );
  }, []);

  // Stable identity for the value object — the useMemo rule from day one.
  const value = useMemo(
    () => ({
      status,
      messages,
      invites,
      resolveInvite,
      sendJoin,
      sendMessage,
      sendLeave,
      wsError,
    }),
    [status, messages, invites, resolveInvite, sendJoin, sendMessage, sendLeave, wsError],
  );

  return <SocketContext value={value}>{children}</SocketContext>;
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be inside <SocketProvider>");
  return ctx;
}
