import type { ReactNode } from "react";
import type { AuthTypes } from "../../types/auth";
import { TermButton } from "../ui/terminal";

export interface AuthButtonProps {
  label: AuthTypes;
  onClick: () => void;
  children?: ReactNode;
}

function AuthButton({ label, onClick, children }: AuthButtonProps) {
  return (
    <span>
      <TermButton onClick={onClick}>{label}</TermButton>
      {children}
    </span>
  );
}

export default AuthButton;
