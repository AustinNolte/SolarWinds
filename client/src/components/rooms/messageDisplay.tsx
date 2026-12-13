import type { Messaged } from "shared";

interface MessageDisplayProps {
  messages: Messaged[];
  names: Record<string, string>;
}

export default function MessageDisplay({ messages, names }: MessageDisplayProps) {
  return (
    <ul>
      {messages.map((message) => (
        <li key={message.id}>
          <strong>{names[message.senderId] ?? "Unknown user"}:</strong> {message.content}
        </li>
      ))}
    </ul>
  );
}
