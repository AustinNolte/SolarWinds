import { useState } from "react";
import { api, errorMessage } from "../../api";
import type { PublicUser } from "../../types/api";
import { TermButton, TermInput } from "../ui/terminal";

interface InviteUserProps {
  roomId: string;
  users: PublicUser[];
}

const MAX_VISIBLE = 5;
const MAX_NAME = 18;

function shortName(name: string): string {
  return name.length > MAX_NAME ? `${name.slice(0, MAX_NAME - 1)}…` : name;
}

/*
 * Terminal-style picker: a filter box plus a single column of
 * [ invite name ] rows below it, capped at MAX_VISIBLE.
 * Users invited in this session drop off the list, since the server
 * rejects a second pending invite with 409.
 */
export default function InviteUser({ roomId, users }: InviteUserProps) {
  const [filter, setFilter] = useState("");
  const [invited, setInvited] = useState<Set<string>>(new Set());
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = filter.trim().toLowerCase();
  const matches = users.filter(
    (user) => !invited.has(user.id) && user.name.toLowerCase().includes(query),
  );
  const visible = matches.slice(0, MAX_VISIBLE);
  const hidden = matches.length - visible.length;

  const invite = async (user: PublicUser) => {
    setError(null);
    setSentTo(null);
    try {
      await api("/api/invites", {
        method: "POST",
        body: JSON.stringify({ roomId, invitedUserId: user.id }),
      });
      setInvited((prev) => new Set(prev).add(user.id));
      setSentTo(user.name);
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
      {visible.length === 0 ? (
        <p className="mt-2 text-dim"># no users to invite</p>
      ) : (
        <div className="mt-2 flex flex-col items-start gap-1">
          {visible.map((user) => (
            <TermButton key={user.id} onClick={() => invite(user)} className="w-56">
              invite {shortName(user.name)}
            </TermButton>
          ))}
          {hidden > 0 && (
            <p className="text-dim"># and {hidden} more — keep typing to narrow it down</p>
          )}
        </div>
      )}
      {sentTo && <p className="mt-2 text-dim"># invite sent to {sentTo}</p>}
      {error && <p className="mt-2 text-alert">! {error}</p>}
    </div>
  );
}
