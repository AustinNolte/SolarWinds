import { Navigate, Outlet } from "react-router";
import { useAuth } from "../../auth/AuthContext";

export default function RequireAuth() {
  const { user, loading } = useAuth();

  if (loading) return <p>Loading...</p>;
  if (!user) return <Navigate to="/auth/login" replace />;

  return <Outlet />;
}
