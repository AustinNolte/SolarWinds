import type { ReactNode } from "react";
import type { AuthTypes } from "../../types/auth";
import { UserCircleIcon, UserPlusIcon } from "@heroicons/react/24/outline";

export interface AuthButtonProps {
  label: AuthTypes;
  onClick: () => void;
  children?: ReactNode;
}

function AuthButton({ label, onClick, children }: AuthButtonProps) {
  return (
    <div>
      <button
        className=""
        onClick={onClick}
      >
        {label === "login" && <UserCircleIcon className="size-4" />}
        {label === "sign-up" && <UserPlusIcon className="size-4" />}
        {label}
      </button>
      {children}
    </div>
  );
}

export default AuthButton;
