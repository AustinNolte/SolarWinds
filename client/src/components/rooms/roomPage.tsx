import { useState, useEffect } from "react";
import type { SendMessage, SocketError } from "shared";
import { useSocket } from "../../socket/SocketContext";
import MessageDisplay from "./messageDisplay";
import MessageInputBox from "../sockets/messageInputBox";

interface RoomPageProps {
  children: React.ReactNode;

  roomName: string;
  roomId: string;
}

export default function RoomPage({ children, roomName, roomId }: RoomPageProps) {
  const [error, setError] = useState<SocketError | null>(null);

  const { messages, sendMessage, sendLeave } = useSocket();

  const handleSendMessage = (message: SendMessage): Promise<void> => {
    sendMessage(message);
    return Promise.resolve();
  };

  return (
    <div>
      <MessageDisplay messages={messages.filter((message) => message.type === "Messaged")} />
      <MessageInputBox onSubmit={handleSendMessage} roomName={roomName} roomId={roomId} />
      <div>{children}</div>
    </div>
  );
}
