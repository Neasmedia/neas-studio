"use client";
import { useState } from "react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    if (!res.ok) return setError((await res.json()).error);
    const next = new URLSearchParams(location.search).get("next") || "/";
    location.href = next.startsWith("/") ? next : "/";
  }
  return (
    <div className="min-h-screen grid place-items-center p-4">
      <form onSubmit={submit} className="panel p-6 w-full max-w-sm space-y-3">
        <div className="flex items-center gap-2 font-semibold text-lg mb-2"><span className="size-8 rounded-lg bg-accent grid place-items-center">N</span> Neas Studio</div>
        <input className="input w-full" type="email" placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        <input className="input w-full" type="password" placeholder="Passwort" value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button className="btn btn-primary w-full !py-2.5">Einloggen</button>
      </form>
    </div>
  );
}
