"use client";
import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);
  return (
    <form action={action} className="panel" style={{ display: "grid", gap: 14 }}>
      {state?.error && <div className="msg err" role="alert" style={{ margin: 0 }}>{state.error}</div>}
      <div className="field">
        <label htmlFor="email">Email</label>
        <input key={state?.email ?? ""} id="email" name="email" type="email" className="input" autoComplete="username" defaultValue={state?.email ?? ""} required />
      </div>
      <div className="field">
        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <button type="submit" className="btn solid" disabled={pending} style={{ padding: "11px 16px" }}>
        {pending ? "Memeriksa…" : "Masuk"}
      </button>
    </form>
  );
}
