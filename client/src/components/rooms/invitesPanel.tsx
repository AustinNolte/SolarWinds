import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api, errorMessage } from "../../api";
import { useSocket } from "../../socket/SocketContext";
import type { PendingInvite, PublicUser } from "../../types/api";
import { TermButton } from "../ui/terminal";

export default function InvitesPanel() {
  const navigate = useNavigate();
  const { invites: liveInvites, resolveInvite } = useSocket();
  const [pending, setPending] = useState<PendingInvite[]>([]);
  const [names, setNames] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const [invitesData, usersData] = await Promise.all([
        api<{ invites: PendingInvite[] }>("/api/invites"),
        api<{ users: PublicUser[] }>("/api/users"),
      ]);
      setPending(invitesData.invites);
      setNames(Object.fromEntries(usersData.users.map((u) => [u.id, u.name])));
      setError(null);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh, liveInvites]);

  const accept = async (invite: PendingInvite) => {
    setError(null);
    try {
      const data = await api<{ roomId: string }>(`/api/invites/${invite.id}/accept`, {
        method: "POST",
      });
      resolveInvite(invite.id);
      navigate(`/rooms/${data.roomId}`);
    } catch (err) {
      setError(errorMessage(err));
      refresh();
    }
  };

  const decline = async (invite: PendingInvite) => {
    setError(null);
    try {
      await api(`/api/invites/${invite.id}/decline`, { method: "POST" });
      resolveInvite(invite.id);
    } catch (err) {
      setError(errorMessage(err));
    }
    refresh();
  };

  return (
    <section className="border-t border-edge-dim p-4">
      <h2 className="text-phosphor">$ invites</h2>
      {pending.length === 0 ? (
        <p className="text-dim"># no pending invites</p>
      ) : (
        <ul className="mt-2">
          {pending.map((invite) => (
            <li key={invite.id}>
              <span className="text-dim">{names[invite.invitedByUserId] ?? "someone"} →</span>{" "}
              <span className="text-ink">#{invite.room.name}</span>{" "}
              <TermButton onClick={() => accept(invite)}>accept</TermButton>{" "}
              <TermButton onClick={() => decline(invite)}>decline</TermButton>
            </li>
          ))}
        </ul>
      )}
      {error && <p className="mt-2 text-alert">! {error}</p>}
    </section>
  );
}
