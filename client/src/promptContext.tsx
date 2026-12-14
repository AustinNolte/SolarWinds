import { createContext, useContext, useState, type ReactNode } from "react";

/*
 * Tracks the room the user is in, for the terminal header prompt and the
 * tmux bar. The room page publishes its room here; everywhere else is home (~).
 * inviteOpen toggles the invite picker panel on the room page.
 */
interface RoomRef {
  roomId: string;
  name: string;
}

interface PromptContextValue {
  room: RoomRef | null;
  setRoom: (room: RoomRef | null) => void;
  inviteOpen: boolean;
  setInviteOpen: (open: boolean) => void;
}

const PromptContext = createContext<PromptContextValue | null>(null);

export function PromptProvider({ children }: { children: ReactNode }) {
  const [room, setRoom] = useState<RoomRef | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);

  return (
    <PromptContext value={{ room, setRoom, inviteOpen, setInviteOpen }}>
      {children}
    </PromptContext>
  );
}

export function usePrompt() {
  const ctx = useContext(PromptContext);
  if (!ctx) throw new Error("usePrompt must be inside <PromptProvider>");
  return ctx;
}
