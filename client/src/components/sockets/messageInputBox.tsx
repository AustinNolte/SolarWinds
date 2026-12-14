import { useState } from "react";
import type { SendMessage } from "shared";
import { errorMessage } from "../../api";
import { TermButton, TermInput } from "../ui/terminal";

interface MessageInputBoxProps {
  onSubmit: (message: SendMessage) => Promise<void>;
  roomName: string;
  roomId: string;
}

/*
 * The prompt line: `<room> >` pinned to the bottom-left of the room page.
 * Enter sends; the [ send ] button is there for discoverability.
 */
export default function MessageInputBox({ roomName, roomId, onSubmit }: MessageInputBoxProps) {
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.SubmitEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({ type: "Message", roomId, content });
      setContent("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="flex items-center gap-2 px-4 py-3">
        <span className="text-dim">{roomName}</span>
        <span className="text-phosphor">&gt;</span>
        <TermInput
          name="content"
          placeholder="type a message…"
          maxLength={255}
          required
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className="flex-1 border-b-0 focus:border-b-0"
        />
        <TermButton type="submit" disabled={submitting}>
          send
        </TermButton>
      </div>
      {error && <p className="px-4 pb-2 text-alert">! {error}</p>}
    </form>
  );
}
