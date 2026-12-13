import { useNavigate } from "react-router";
import AuthButton from "./components/auth/AuthButtons";
import type { AuthTypes } from "./types/auth";
import { useAuth } from "./auth/AuthContext";
import { api } from "./api";
import RoomList from "./components/rooms/roomList";
import InvitesPanel from "./components/rooms/invitesPanel";

function App() {
  const navigate = useNavigate();
  const { user, loading, setUser } = useAuth();

  const authButtons: { label: AuthTypes; onClick: () => void }[] = [
    { label: "login", onClick: () => navigate("/auth/login") },
    { label: "sign-up", onClick: () => navigate("/auth/signup") },
  ];

  if (loading) return <p>Loading...</p>;

  if (!user)
    return (
      <div className="flex items-center gap-2 w-full justify-center">
        {authButtons.map((btn) => (
          <AuthButton key={btn.label} label={btn.label} onClick={btn.onClick} />
        ))}
      </div>
    );

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    setUser(null);
    navigate("/auth/login");
  };

  return (
    <div>
      <header>
        <p>Signed in as {user.name}</p>
        <button onClick={logout}>Log out</button>
      </header>
      <RoomList />
      <InvitesPanel />
    </div>
  );
}

export default App;
