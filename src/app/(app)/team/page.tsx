"use client";
import { useEffect, useState } from "react";
import { api, useCatalog } from "@/components/lib";

type User = { id: number; email: string; name: string; role: string };

export default function Team() {
  const [users, setUsers] = useState<User[]>([]);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "member" });
  const [msg, setMsg] = useState("");
  const catalog = useCatalog();
  const load = () => api<{ users: User[] }>("/api/users").then((d) => setUsers(d.users));
  useEffect(() => { load(); }, []);
  async function add() {
    setMsg("");
    try { await api("/api/users", { method: "POST", json: form }); setForm({ name: "", email: "", password: "", role: "member" }); load(); }
    catch (e) { setMsg((e as Error).message); }
  }
  return (
    <div className="h-full overflow-y-auto p-5 grid md:grid-cols-2 gap-5 items-start">
      <div className="panel p-4 space-y-3">
        <h2 className="font-semibold">Team</h2>
        {users.map((u) => (
          <div key={u.id} className="flex items-center justify-between text-sm">
            <span>{u.name} <span className="text-neutral-500">· {u.email}</span> {u.role === "admin" && <span className="chip">Admin</span>}</span>
            <button className="text-xs text-red-300" onClick={async () => { try { await api("/api/users", { method: "DELETE", json: { id: u.id } }); load(); } catch (e) { setMsg((e as Error).message); } }}>Entfernen</button>
          </div>
        ))}
        <div className="border-t border-[#23232d] pt-3 grid grid-cols-2 gap-2">
          <input className="input text-sm" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input text-sm" placeholder="E-Mail" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input className="input text-sm" type="password" placeholder="Passwort (min. 8)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <select className="input text-sm" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="member">Mitglied</option><option value="admin">Admin</option></select>
          <button className="btn btn-primary col-span-2" onClick={add}>Hinzufügen</button>
          {msg && <p className="text-xs text-red-400 col-span-2">{msg}</p>}
        </div>
      </div>
      <div className="panel p-4 space-y-2">
        <h2 className="font-semibold">Anbieter</h2>
        <p className="text-xs text-neutral-500">API-Keys werden als Umgebungsvariablen auf dem Server gesetzt (Railway → Variables).</p>
        {catalog && Object.entries(catalog.providers).map(([k, p]) => (
          <div key={k} className="flex justify-between text-sm">
            <span>{p.label}</span>
            <span className={p.configured ? "text-emerald-400" : "text-neutral-500"}>{p.configured ? "aktiv" : "nicht verbunden"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
