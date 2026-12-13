import type { ReactNode } from "react";
import React, { useState } from "react";
import type { AuthTypes } from "../../types/auth";
import "../../index.css";
import { useAuth } from "../../auth/AuthContext";
import { useNavigate } from "react-router";
import { ArrowUturnLeftIcon, ArrowUturnRightIcon } from "@heroicons/react/24/outline";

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

  const onSubmit = async (event: React.FormEvent) => {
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
    <div className="flex justify-center py-4">
      <form onSubmit={onSubmit}>
        {isSignup && (
          <div>
            <label htmlFor="name">Name:</label>
            <input
              type="text"
              id="name"
              name="name"
              className="form-input"
              placeholder="Enter name"
              value={formData.name}
              onChange={handleChange}
            />
          </div>
        )}
        <div>
          <label htmlFor="email">Email:</label>
          <input
            type="email"
            id="email"
            name="email"
            className="form-input"
            placeholder="Enter email"
            value={formData.email}
            onChange={handleChange}
          />
        </div>
        <div>
          <label htmlFor="password">Password:</label>
          <input
            type="password"
            id="password"
            name="password"
            className="form-input"
            placeholder="Enter password"
            value={formData.password}
            onChange={handleChange}
          />
        </div>
        <div className="flex justify-center">
          <button className="" type="submit" disabled={submitting}>
            <ArrowUturnRightIcon className="size-4" />
            Submit
          </button>
          <button className="" type="button" onClick={() => navigate("/")}>
            <ArrowUturnLeftIcon className="size-4" />
            Back
          </button>
        </div>
      </form>
      {children}
      {error && <p> {error} </p>}
    </div>
  );
}

export default AuthForm;
