import type { Messaged } from "shared";

interface MessageDisplayProps {
  messages: Messaged[];
}

export default function MessageDisplay({ messages }: MessageDisplayProps) {
  return (
    <div>
      <ul>
        {messages.map((message) => (
          <li key={message.id}>
            <SingleMessageDisplay message={message} />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SingleMessageDisplayProps {
  message: Messaged;
}

function SingleMessageDisplay({ message }: SingleMessageDisplayProps) {
  return (
    <div>
      {message.senderId} {message.content}
    </div>
  );
}
