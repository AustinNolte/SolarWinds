import { Outlet } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { useNavigate } from "react-router";
import { api } from "../api";
import InviteNotifications from "./notifications/inviteNotifications";
import { PromptProvider, usePrompt } from "../promptContext";
import { useSocket } from "../socket/SocketContext";

/*
 * The terminal window itself: a slate screen with one bordered panel.
 * Every route renders inside it, so the frame never moves between pages.
 * The header is a shell prompt showing the current user and directory:
 * `test1:~$` at home, `test1:~/rooms/<name>$` inside a room.
 */
function TerminalWindow() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { roomName } = usePrompt();
  const { status } = useSocket();

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    navigate("/auth/login");
  };

  return (
    <div className="min-h-screen bg-void p-3 sm:p-6">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-5xl flex-col sm:min-h-[calc(100vh-3rem)]">
        <div className="flex items-center justify-center border border-edge border-b-0 py-1 text-xs">
          <span className="text-ink">SolarWinds</span>
          <span className="text-dim">
            {" "}
            — {user && roomName ? `~/rooms/${roomName}` : "~"}
          </span>
        </div>
        <div className="flex min-h-0 flex-1 flex-col border border-edge">
        <header className="flex items-center justify-between border-b border-edge px-4 py-2 text-sm">
          <span>
            <span className="text-phosphor">{user ? user.name : "guest"}</span>
            <span className="text-dim">:</span>
            <span className="text-ink">{roomName ? `~/rooms/${roomName}` : "~"}</span>
            <span className="text-dim">$</span>
          </span>
          <span className="flex items-center gap-4">
            {user && (
              <button className="text-phosphor hover:bg-phosphor/10" onClick={logout}>
                [ logout ]
              </button>
            )}
          </span>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">
          <InviteNotifications />
          <Outlet />
        </div>
        </div>
        <footer className="flex items-center justify-between border border-edge border-t-0 bg-panel px-4 py-1 text-xs">
          <span className="text-ink">SolarWinds</span>
          <span className="flex items-center gap-3">
            <span className={status === "connected" ? "text-phosphor" : "text-dim"}>
              ● {status}
            </span>
            <span className="text-dim">{user ? user.name : "guest"}</span>
          </span>
        </footer>
      </div>
    </div>
  );
}

export default function Layout() {
  return (
    <PromptProvider>
      <TerminalWindow />
    </PromptProvider>
  );
}
