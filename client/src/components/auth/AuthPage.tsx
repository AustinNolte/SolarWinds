import type { AuthTypes } from "../../types/auth";
import AuthForm from "./AuthForm";

interface AuthPageProps {
  mode: AuthTypes;
}

function AuthPage({ mode }: AuthPageProps) {
  return <AuthForm label={mode} />;
}

export default AuthPage;
