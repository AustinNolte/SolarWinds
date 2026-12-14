import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

/*
 * Shared terminal-flavored primitives.
 * Buttons read as [ label ], inputs read as underlined prompt lines.
 */

type TermButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
};

export function TermButton({ children, className = "", ...rest }: TermButtonProps) {
  return (
    <button
      className={`text-phosphor hover:bg-phosphor/10 disabled:text-dim disabled:hover:bg-transparent ${className}`}
      {...rest}
    >
      [{" "}
      {children}{" "}
      ]
    </button>
  );
}

type TermInputProps = InputHTMLAttributes<HTMLInputElement>;

export function TermInput({ className = "", ...rest }: TermInputProps) {
  return (
    <input
      className={`border-b border-edge bg-transparent px-1 py-1 text-ink caret-phosphor outline-none placeholder:text-dim focus:border-phosphor ${className}`}
      {...rest}
    />
  );
}
