import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { InviteAccepted, InviteDeclined, Messaged, SendMessage } from "shared";
import { api, errorMessage } from "../../api";
import { useSocket } from "../../socket/SocketContext";
import type { PublicUser, Room } from "../../types/api";
import MessageDisplay from "./messageDisplay";
import MessageInputBox from "../sockets/messageInputBox";
import InviteUser from "./inviteUser";
import { TermButton } from "../ui/terminal";
import { usePrompt } from "../../promptContext";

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
  const [showInvite, setShowInvite] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const { setRoomName } = usePrompt();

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

  // Publish the room name to the header prompt; clear it when leaving the page.
  useEffect(() => {
    if (room) setRoomName(room.name);
    return () => setRoomName(null);
  }, [room, setRoomName]);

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

  // Keep the feed pinned to the newest line, like a terminal tailing a log.
  useEffect(() => {
    const feed = feedRef.current;
    if (feed) feed.scrollTop = feed.scrollHeight;
  }, [roomMessages]);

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
      <div className="flex flex-1 flex-col items-start gap-2 p-4">
        <p className="text-alert">! {loadError}</p>
        <Link to="/" className="text-phosphor hover:bg-phosphor/10">
          [ back to rooms ]
        </Link>
      </div>
    );
  }
  if (!loaded) return <p className="p-4 text-dim">$ loading…</p>;
  if (!room) {
    return (
      <div className="flex flex-1 flex-col items-start gap-2 p-4">
        <p className="text-alert">! room not found</p>
        <Link to="/" className="text-phosphor hover:bg-phosphor/10">
          [ back to rooms ]
        </Link>
      </div>
    );
  }

  const joined = status === "connected";
  const statusColor = joined ? "text-phosphor" : "text-dim";

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-3 border-b border-edge-dim px-4 py-2">
        <Link to="/" className="text-dim hover:text-phosphor">
          [ back ]
        </Link>
        <h2 className="text-phosphor">#{room.name}</h2>
        <span className={`text-xs ${statusColor}`}>● {status}</span>
        <span className="ml-auto flex items-center gap-2">
          {joined && (
            <TermButton onClick={() => setShowInvite((open) => !open)}>invite</TermButton>
          )}
          <TermButton onClick={leave} disabled={!joined}>
            leave
          </TermButton>
        </span>
      </div>

      {wsError && <p className="px-4 py-1 text-alert">! {wsError.message}</p>}

      {showInvite && joined && (
        <div className="border-b border-edge-dim px-4 py-3">
          <InviteUser roomId={roomId} users={invitable} />
        </div>
      )}

      <div ref={feedRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {notices.map((notice, index) => (
          <p key={index} className="text-dim">
            * {notice.type === "InviteAccepted" ? `${names[notice.acceptedUserId] ?? "a user"} accepted the invite` : "an invite was declined"}
          </p>
        ))}
        <MessageDisplay messages={roomMessages} names={names} />
        {roomMessages.length === 0 && (
          <p className="text-dim"># no messages yet — say something</p>
        )}
      </div>

      <div className="border-t border-edge-dim">
        <MessageInputBox onSubmit={handleSend} roomName={room.name} roomId={roomId} />
      </div>
    </div>
  );
}
