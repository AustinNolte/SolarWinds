import { useNavigate } from "react-router";
import AuthButton from "./components/auth/AuthButtons";
import type { AuthTypes } from "./types/auth";
import { useAuth } from "./auth/AuthContext";
import RoomList from "./components/rooms/roomList";
import InvitesPanel from "./components/rooms/invitesPanel";

function App() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

  const authButtons: { label: AuthTypes; onClick: () => void }[] = [
    { label: "login", onClick: () => navigate("/auth/login") },
    { label: "sign-up", onClick: () => navigate("/auth/signup") },
  ];

  if (loading) return <p className="p-4 text-dim">$ loading…</p>;

  if (!user)
    return (
      <div className="flex flex-1 items-center justify-center gap-4">
        {authButtons.map((btn) => (
          <AuthButton key={btn.label} label={btn.label} onClick={btn.onClick} />
        ))}
      </div>
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RoomList />
      <InvitesPanel />
    </div>
  );
}

export default App;
