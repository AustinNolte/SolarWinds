import { useState } from "react";
import { api, errorMessage } from "../../api";
import type { PublicUser } from "../../types/api";
import { TermButton, TermInput } from "../ui/terminal";

interface InviteUserProps {
  roomId: string;
  users: PublicUser[];
}

/*
 * Terminal-style picker: filter box plus one [ invite ] button per user.
 * The server still rejects duplicates, so a stale list only costs a 409.
 */
export default function InviteUser({ roomId, users }: InviteUserProps) {
  const [filter, setFilter] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = filter.trim().toLowerCase();
  const matches = users.filter((user) => user.name.toLowerCase().includes(query));

  const invite = async (user: PublicUser) => {
    setError(null);
    setSentTo(null);
    try {
      await api("/api/invites", {
        method: "POST",
        body: JSON.stringify({ roomId, invitedUserId: user.id }),
      });
      setSentTo(user.name);
      setFilter("");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-phosphor">$ invite</span>
        <TermInput
          placeholder="filter users…"
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="w-48"
        />
      </div>
      {matches.length === 0 ? (
        <p className="mt-2 text-dim"># no users match</p>
      ) : (
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
          {matches.map((user) => (
            <TermButton key={user.id} onClick={() => invite(user)}>
              invite {user.name}
            </TermButton>
          ))}
        </div>
      )}
      {sentTo && <p className="mt-2 text-dim"># invite sent to {sentTo}</p>}
      {error && <p className="mt-2 text-alert">! {error}</p>}
    </div>
  );
}
