import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { InviteAccepted, InviteDeclined, Messaged, SendMessage } from "shared";
import { api, errorMessage } from "../../api";
import { useSocket } from "../../socket/SocketContext";
import type { PublicUser, Room } from "../../types/api";
import MessageDisplay from "./messageDisplay";
import MessageInputBox from "../sockets/messageInputBox";
import InviteUser from "./inviteUser";

export default function RoomPage() {
  const { roomId = "" } = useParams();
  const navigate = useNavigate();
  const { status, messages, invites, wsError, sendJoin, sendMessage, sendLeave } = useSocket();

  const [room, setRoom] = useState<Room | null>(null);
  const [history, setHistory] = useState<Messaged[]>([]);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [members, setMembers] = useState<PublicUser[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadMembers = useCallback(
    () =>
      api<{ members: PublicUser[] }>(`/api/rooms/${roomId}/members`)
        .then((data) => setMembers(data.members))
        .catch(() => undefined),
    [roomId],
  );

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api<{ rooms: Room[] }>("/api/rooms"),
      api<{ messages: Messaged[] }>(`/api/rooms/${roomId}/messages`),
      api<{ users: PublicUser[] }>("/api/users"),
      api<{ members: PublicUser[] }>(`/api/rooms/${roomId}/members`),
    ])
      .then(([roomsData, historyData, usersData, membersData]) => {
        if (cancelled) return;
        setRoom(roomsData.rooms.find((r) => r.id === roomId) ?? null);
        setHistory(historyData.messages);
        setUsers(usersData.users);
        setMembers(membersData.members);
        setLoaded(true);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(errorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [roomId]);

  useEffect(() => {
    if (status === "connected") sendJoin({ type: "Join", roomId });
  }, [status, roomId, sendJoin]);

  const notices = invites.filter(
    (invite): invite is InviteAccepted | InviteDeclined =>
      invite.type !== "Invite" && invite.roomId === roomId,
  );
  const acceptedCount = notices.filter((notice) => notice.type === "InviteAccepted").length;

  useEffect(() => {
    if (acceptedCount > 0) loadMembers();
  }, [acceptedCount, loadMembers]);

  const names = useMemo(
    () => Object.fromEntries(users.map((u) => [u.id, u.name])),
    [users],
  );

  const invitable = useMemo(() => {
    const memberIds = new Set(members.map((m) => m.id));
    return users.filter((u) => !memberIds.has(u.id));
  }, [users, members]);

  const roomMessages = useMemo(() => {
    const live = messages.filter(
      (message): message is Messaged => message.type === "Messaged" && message.roomId === roomId,
    );
    const byId = new Map<number, Messaged>();
    for (const message of [...history, ...live]) byId.set(message.id, message);
    return [...byId.values()];
  }, [history, messages, roomId]);

  const handleSend = async (message: SendMessage) => {
    if (status !== "connected") throw new Error("Not connected to the chat server");
    sendMessage(message);
  };

  const leave = () => {
    sendLeave({ type: "Leave", roomId });
    navigate("/");
  };

  if (loadError) {
    return (
      <div>
        <p>{loadError}</p>
        <Link to="/">Back to rooms</Link>
      </div>
    );
  }
  if (!loaded) return <p>Loading...</p>;
  if (!room) {
    return (
      <div>
        <p>Room not found</p>
        <Link to="/">Back to rooms</Link>
      </div>
    );
  }

  const joined = status === "connected";

  return (
    <div>
      <Link to="/">Back to rooms</Link>
      <h2>{room.name}</h2>
      <p>Connection: {status}</p>
      <button onClick={leave} disabled={!joined}>
        Leave room
      </button>

      {wsError && <p>{wsError.message}</p>}

      <MessageDisplay messages={roomMessages} names={names} />
      <MessageInputBox onSubmit={handleSend} roomName={room.name} roomId={roomId} />

      {joined && <InviteUser roomId={roomId} users={invitable} />}

      <ul>
        {notices.map((notice, index) => (
          <li key={index}>
            {notice.type === "InviteAccepted"
              ? `${names[notice.acceptedUserId] ?? "A user"} accepted the invite`
              : "An invite was declined"}
          </li>
        ))}
      </ul>
    </div>
  );
}
