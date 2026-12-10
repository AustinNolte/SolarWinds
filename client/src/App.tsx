import { useNavigate } from "react-router";
import AuthButton from "./components/auth/AuthButtons";
import type { AuthTypes } from "./types/auth";
import { useAuth } from "./auth/AuthContext";

function App() {
  const navigate = useNavigate();
  const { user, loading } = useAuth();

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

  return <div>Logged In!</div>;
}

export default App;
