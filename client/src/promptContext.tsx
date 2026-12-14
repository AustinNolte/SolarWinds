import { createContext, useContext, useState, type ReactNode } from "react";

/*
 * Tracks the "current directory" for the terminal header prompt.
 * The room page publishes its room name here; everything else is home (~).
 */
interface PromptContextValue {
  roomName: string | null;
  setRoomName: (roomName: string | null) => void;
}

const PromptContext = createContext<PromptContextValue | null>(null);

export function PromptProvider({ children }: { children: ReactNode }) {
  const [roomName, setRoomName] = useState<string | null>(null);

  return <PromptContext value={{ roomName, setRoomName }}>{children}</PromptContext>;
}

export function usePrompt() {
  const ctx = useContext(PromptContext);
  if (!ctx) throw new Error("usePrompt must be inside <PromptProvider>");
  return ctx;
}
