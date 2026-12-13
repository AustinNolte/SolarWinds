import { useState } from "react";
import { api, errorMessage } from "../../api";
import type { PublicUser } from "../../types/api";

interface InviteUserProps {
  roomId: string;
  users: PublicUser[];
}

export default function InviteUser({ roomId, users }: InviteUserProps) {
  const [invitedUserId, setInvitedUserId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const invite = async (event: React.SubmitEvent) => {
    event.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await api("/api/invites", {
        method: "POST",
        body: JSON.stringify({ roomId, invitedUserId }),
      });
      setMessage("Invite sent");
      setInvitedUserId("");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <form onSubmit={invite}>
      <select
        value={invitedUserId}
        onChange={(event) => setInvitedUserId(event.target.value)}
        required
      >
        <option value="" disabled>
          Invite a user
        </option>
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </select>
      <button type="submit" disabled={!invitedUserId}>
        Invite
      </button>
      {message && <p>{message}</p>}
      {error && <p>{error}</p>}
    </form>
  );
}
