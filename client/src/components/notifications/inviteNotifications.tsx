import { Link } from "react-router";
import type { Invite } from "shared";
import { useSocket } from "../../socket/SocketContext";

export default function InviteNotifications() {
  const { invites, resolveInvite } = useSocket();
  const incoming = invites.filter((frame): frame is Invite => frame.type === "Invite");

  if (incoming.length === 0) return null;

  return (
    <div role="status">
      {incoming.map((invite) => (
        <div key={invite.inviteId}>
          <p>You were invited to {invite.roomName ?? "a room"}.</p>
          <Link to="/">View invites</Link>{" "}
          <button onClick={() => resolveInvite(invite.inviteId)}>Dismiss</button>
        </div>
      ))}
    </div>
  );
}
