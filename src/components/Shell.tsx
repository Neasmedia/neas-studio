"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { api } from "./lib";

const NAV = [
  { href: "/", label: "Video" },
  { href: "/remix", label: "Remix" },
  { href: "/bilder", label: "Bilder" },
  { href: "/bibliothek", label: "Bibliothek" },
  { href: "/mappen", label: "Kunden-Mappen" },
  { href: "/kosten", label: "Kosten" },
  { href: "/team", label: "Team" },
];

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [me, setMe] = useState<{ name: string; role: string } | null>(null);
  useEffect(() => { api<{ name: string; role: string }>("/api/me").then(setMe).catch(() => {}); }, []);
  return (
    <div className="h-screen flex flex-col">
      <header className="flex items-center gap-6 px-5 h-14 border-b border-[#1f1f29] shrink-0">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="size-7 rounded-lg bg-accent grid place-items-center text-sm">N</span> Neas Studio
        </Link>
        <nav className="flex gap-1 text-sm">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <Link key={n.href} href={n.href} className={`px-3 py-1.5 rounded-lg ${active ? "bg-[#1f1f2b] text-white" : "text-neutral-400 hover:text-white"}`}>
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-3 text-sm text-neutral-400">
          {me && <span>{me.name}</span>}
          <button className="btn !py-1" onClick={async () => { await api("/api/logout", { method: "POST" }); location.href = "/login"; }}>Logout</button>
        </div>
      </header>
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}
