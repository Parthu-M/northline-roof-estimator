"use client";

import { FormEvent, useState } from "react";
import { useSearchParams } from "next/navigation";

export function LoginForm() {
  const searchParams = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(body.error ?? "Unable to sign in.");
      const target = searchParams.get("next");
      window.location.assign(target?.startsWith("/admin") ? target : "/admin");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="login-form" onSubmit={submit}>
      <div className="field-group field-group--compact">
        <label htmlFor="username">Username</label>
        <input className="text-input" id="username" autoComplete="username" value={username} onChange={(event) => setUsername(event.target.value)} required autoFocus />
      </div>
      <div className="field-group field-group--compact">
        <label htmlFor="password">Password</label>
        <input className="text-input" id="password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
      </div>
      {error && <div className="alert alert--error">{error}</div>}
      <button className="button button--primary button--wide" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
    </form>
  );
}
