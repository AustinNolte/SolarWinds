import { Outlet } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { useNavigate } from "react-router";
import { api } from "../api";
import InviteNotifications from "./notifications/inviteNotifications";

/*
 * The terminal window itself: a slate screen with one bordered panel.
 * Every route renders inside it, so the frame never moves between pages.
 */
export default function Layout() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    navigate("/auth/login");
  };

  return (
    <div className="min-h-screen bg-void p-3 sm:p-6">
      <div className="mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-5xl flex-col border border-edge sm:min-h-[calc(100vh-3rem)]">
        <header className="flex items-center justify-between border-b border-edge px-4 py-2 text-sm">
          <span className="text-phosphor">solarwinds:~$</span>
          <span className="flex items-center gap-4">
            <span className="text-dim">{user ? user.name : "guest"}</span>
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
    </div>
  );
}
