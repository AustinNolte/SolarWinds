import { useState } from "react";
import type { SendMessage } from "shared";
import { errorMessage } from "../../api";

interface MessageInputBoxProps {
  onSubmit: (message: SendMessage) => Promise<void>;
  roomName: string;
  roomId: string;
}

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
      <input
        type="text"
        name="content"
        placeholder={`Message in Room ${roomName}`}
        maxLength={255}
        required
        value={content}
        onChange={(event) => setContent(event.target.value)}
      />
      <button type="submit" disabled={submitting}>
        Send Message
      </button>
      {error && <p>{error}</p>}
    </form>
  );
}
