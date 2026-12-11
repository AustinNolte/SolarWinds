import { useState } from "react";
import type { SendMessage } from "shared";

interface MessageInputBoxProps {
  onSubmit: (message: SendMessage) => Promise<void>;
  roomName: string;
  roomId: string;
}

export default function MessageInputBox({ roomName, roomId, onSubmit }: MessageInputBoxProps) {
  const [submitting, setSubmitting] = useState<boolean>(false);
  // sending as formData for now to account for further changes such as sending pictures or gifs, for now plain text
  const [formData, setFormData] = useState<SendMessage>({
    type: "Message",
    roomId: roomId,
    content: "",
  });

  const handleSubmit = async (event: React.SubmitEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSubmit(formData);
    } catch {
      console.error("Error submitting");
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };
  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        name="message"
        placeholder={`Message in Room ${roomName}`}
        required
        onChange={handleChange}
      />
      <button type="submit">Send Message</button>
    </form>
  );
}
