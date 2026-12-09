"use client";
import Link from "next/link";
import { useState } from "react";
import { api, useFolders } from "@/components/lib";

export default function Mappen() {
  const { folders, reload } = useFolders();
  const [name, setName] = useState("");
  async function create() {
    if (!name.trim()) return;
    await api("/api/folders", { method: "POST", json: { name } });
    setName(""); reload();
  }
  return (
    <div className="h-full overflow-y-auto p-5 space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Kunden-Mappen</h2>
        <p className="text-sm text-neutral-500">Pro Kunde oder Marke: Logos, Produktfotos, Personen und Stil-Referenzen. Im Studio als Referenz auswählbar, Kosten werden pro Mappe ausgewertet.</p>
      </div>
      <div className="flex gap-2 max-w-md">
        <input className="input flex-1" placeholder="Neue Mappe, z. B. Kunde XY" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && create()} />
        <button className="btn btn-primary" onClick={create}>Anlegen</button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
        {folders.map((f) => (
          <Link key={f.id} href={`/mappen/${f.id}`} className="panel overflow-hidden hover:border-accent">
            <div className="aspect-square bg-[#0f0f15] grid place-items-center text-3xl text-neutral-600">
              {f.cover ? <img src={`/api/files/${f.cover}`} alt="" className="size-full object-cover" /> : f.name[0]?.toUpperCase()}
            </div>
            <div className="p-3">
              <p className="font-medium truncate">{f.name}</p>
              <p className="text-xs text-neutral-500">{f.assets} Dateien · {f.jobs} Generierungen</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
