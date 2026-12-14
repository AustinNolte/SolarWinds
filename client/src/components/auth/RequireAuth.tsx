import { Navigate, Outlet } from "react-router";
import { useAuth } from "../../auth/AuthContext";

export default function RequireAuth() {
  const { user, loading } = useAuth();

  if (loading) return <p className="p-4 text-dim">$ loading…</p>;
  if (!user) return <Navigate to="/auth/login" replace />;

  return <Outlet />;
}
