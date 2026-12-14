import { Link } from "react-router";
import type { Invite } from "shared";
import { useSocket } from "../../socket/SocketContext";

/*
 * System-line notification for incoming invites, shown under the terminal
 * header on every page. Dismissing it only clears the banner; the invite
 * itself stays on the home page until accepted or declined.
 */
export default function InviteNotifications() {
  const { invites, resolveInvite } = useSocket();
  const incoming = invites.filter((frame): frame is Invite => frame.type === "Invite");

  if (incoming.length === 0) return null;

  return (
    <div className="border-b border-edge-dim bg-phosphor/5" role="status">
      {incoming.map((invite) => (
        <p key={invite.inviteId} className="px-4 py-2">
          <span className="text-phosphor">[!]</span> you were invited to{" "}
          <span className="text-ink">#{invite.roomName ?? "a room"}</span>{" "}
          <Link to="/" className="text-phosphor hover:bg-phosphor/10">
            [ view invites ]
          </Link>{" "}
          <button
            className="text-dim hover:text-phosphor"
            onClick={() => resolveInvite(invite.inviteId)}
          >
            [ dismiss ]
          </button>
        </p>
      ))}
    </div>
  );
}
