import { Outlet, useNavigate } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { api } from "../api";
import InviteNotifications from "./notifications/inviteNotifications";
import { PromptProvider, usePrompt } from "../promptContext";
import { useSocket } from "../socket/SocketContext";

/*
 * The terminal window: a slate screen with one bordered panel.
 * Top bar is the shell prompt (user:path$); bottom is the tmux bar
 * with SolarWinds, room actions (back / invite / leave), and status.
 */
function TerminalWindow() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { room, inviteOpen, setInviteOpen } = usePrompt();
  const { status, sendLeave } = useSocket();

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    navigate("/auth/login");
  };

  const leaveRoom = () => {
    if (!room) return;
    if (!window.confirm(`Leave #${room.name}?`)) return;
    sendLeave({ type: "Leave", roomId: room.roomId });
    setInviteOpen(false);
    navigate("/");
  };

  const joined = status === "connected";

  return (
    <div className="min-h-screen bg-void p-3 sm:p-6">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-5xl flex-col sm:min-h-[calc(100vh-3rem)]">
        <header className="flex items-center justify-between border border-edge px-4 py-2 text-sm">
          <span>
            <span className="text-phosphor">{user ? user.name : "guest"}</span>
            <span className="text-dim">:</span>
            <span className="text-ink">{room ? `~/rooms/${room.name}` : "~"}</span>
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
        <div className="flex min-h-0 flex-1 flex-col border border-edge border-t-0">
          <InviteNotifications />
          <Outlet />
        </div>
        <footer className="flex items-center justify-between border border-edge border-t-0 bg-panel px-4 py-1 text-xs">
          <span className="text-ink">SolarWinds</span>
          <span className="flex items-center gap-4">
            {room && (
              <>
                <button
                  className="text-phosphor hover:bg-phosphor/10"
                  onClick={() => navigate("/")}
                >
                  [ back ]
                </button>
                <button
                  className="text-phosphor hover:bg-phosphor/10 disabled:text-dim disabled:hover:bg-transparent"
                  disabled={!joined}
                  onClick={() => setInviteOpen(!inviteOpen)}
                >
                  [ invite ]
                </button>
                <button
                  className="text-phosphor hover:bg-phosphor/10 disabled:text-dim disabled:hover:bg-transparent"
                  disabled={!joined}
                  onClick={leaveRoom}
                >
                  [ leave ]
                </button>
              </>
            )}
          </span>
          <span className="flex items-center gap-3">
            <span className={joined ? "text-phosphor" : "text-dim"}>● {status}</span>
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
