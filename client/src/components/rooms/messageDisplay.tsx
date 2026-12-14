import type { Messaged } from "shared";

interface MessageDisplayProps {
  messages: Messaged[];
  names: Record<string, string>;
}

function shortTime(sentAt: string): string {
  return new Date(sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function MessageDisplay({ messages, names }: MessageDisplayProps) {
  return (
    <ul>
      {messages.map((message) => (
        <li
          key={message.id}
          className="border-b border-phosphor/10 py-1 last:border-b-0"
        >
          <span className="text-dim">[{shortTime(message.sentAt)}]</span>{" "}
          <span className="text-phosphor">{names[message.senderId] ?? "unknown"}</span>
          <span className="text-dim">:</span> {message.content}
        </li>
      ))}
    </ul>
  );
}
