import type { ReactNode } from "react";
import { useState } from "react";
import type { AuthTypes } from "../../types/auth";
import { useAuth } from "../../auth/AuthContext";
import { useNavigate } from "react-router";
import { TermButton, TermInput } from "../ui/terminal";

export interface AuthFormProps {
  label: AuthTypes;
  children?: ReactNode;
}

function AuthForm({ label, children }: AuthFormProps) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
  });
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const isSignup = label === "sign-up";
  const { setUser } = useAuth();

  const onSubmit = async (event: React.SubmitEvent) => {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const endpoint = isSignup ? "/api/auth/signup" : "/api/auth/login";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await response.json().catch(() => null);
      if (response.ok) {
        if (isSignup) {
          navigate("/auth/login");
        } else {
          setUser(data.user);
          navigate("/");
        }
      } else {
        setError(data?.error ?? "Something went wrong");
      }
    } catch {
      setError("Could not reach the server");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-sm p-4">
      <h2 className="text-phosphor">
        $ solarwinds {isSignup ? "--signup" : "--login"}
      </h2>
      <form onSubmit={onSubmit} className="mt-4 flex flex-col gap-4">
        {isSignup && (
          <div className="flex items-center gap-2">
            <label htmlFor="name" className="text-dim">
              name:
            </label>
            <TermInput
              type="text"
              id="name"
              name="name"
              placeholder="enter name"
              value={formData.name}
              onChange={handleChange}
              className="flex-1"
            />
          </div>
        )}
        <div className="flex items-center gap-2">
          <label htmlFor="email" className="text-dim">
            email:
          </label>
          <TermInput
            type="email"
            id="email"
            name="email"
            placeholder="enter email"
            value={formData.email}
            onChange={handleChange}
            className="flex-1"
          />
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="password" className="text-dim">
            pass:
          </label>
          <TermInput
            type="password"
            id="password"
            name="password"
            placeholder="enter password"
            value={formData.password}
            onChange={handleChange}
            className="flex-1"
          />
        </div>
        <div className="flex justify-center gap-4">
          <TermButton type="submit" disabled={submitting}>
            {isSignup ? "sign up" : "log in"}
          </TermButton>
          <TermButton type="button" onClick={() => navigate("/")}>
            back
          </TermButton>
        </div>
      </form>
      {children}
      {error && <p className="mt-4 text-alert">! {error}</p>}
    </div>
  );
}

export default AuthForm;
