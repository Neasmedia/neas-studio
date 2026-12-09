"use client";
import { useEffect, useState } from "react";
import { api, usd } from "@/components/lib";

type Row = { name?: string; provider?: string; usd: number; n: number };
interface Costs { total: { usd: number; n: number }; failed: { n: number }; byDay: (Row & { day: string })[]; byModel: Row[]; byProvider: Row[]; byFolder: Row[]; byUser: Row[] }

function Table({ title, rows, label }: { title: string; rows: Row[]; label: (r: Row) => string }) {
  const max = Math.max(...rows.map((r) => r.usd || 0), 0.0001);
  return (
    <div className="panel p-4 space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      {rows.length === 0 && <p className="text-xs text-neutral-500">Keine Daten</p>}
      {rows.map((r, i) => (
        <div key={i} className="text-sm">
          <div className="flex justify-between"><span>{label(r)}</span><span className="text-neutral-400">{usd(r.usd)} · {r.n}×</span></div>
          <div className="h-1.5 rounded bg-[#1d1d27] mt-1"><div className="h-full rounded bg-accent" style={{ width: `${(r.usd / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export default function Kosten() {
  const [days, setDays] = useState(30);
  const [c, setC] = useState<Costs | null>(null);
  useEffect(() => { api<Costs>(`/api/costs?days=${days}`).then(setC); }, [days]);
  if (!c) return <div className="p-8 text-neutral-500">Lädt…</div>;
  const maxDay = Math.max(...c.byDay.map((d) => d.usd), 0.0001);
  return (
    <div className="h-full overflow-y-auto p-5 space-y-5">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-semibold mr-4">Kosten</h2>
        {[7, 30, 90, 365].map((d) => <button key={d} onClick={() => setDays(d)} className={`btn !py-1 text-sm ${days === d ? "!bg-accent" : ""}`}>{d} Tage</button>)}
      </div>
      <div className="grid grid-cols-3 gap-3">
        <div className="panel p-4"><p className="text-xs text-neutral-500">Ausgaben</p><p className="text-2xl font-semibold">{usd(c.total.usd)}</p></div>
        <div className="panel p-4"><p className="text-xs text-neutral-500">Generierungen</p><p className="text-2xl font-semibold">{c.total.n}</p></div>
        <div className="panel p-4"><p className="text-xs text-neutral-500">Fehlgeschlagen (nicht berechnet)</p><p className="text-2xl font-semibold">{c.failed.n}</p></div>
      </div>
      <div className="panel p-4">
        <h3 className="text-sm font-medium mb-3">Pro Tag</h3>
        <div className="flex items-end gap-1 h-32">
          {c.byDay.map((d) => (
            <div key={d.day} title={`${d.day}: ${usd(d.usd)}`} className="flex-1 max-w-10 bg-accent/80 rounded-t" style={{ height: `${(d.usd / maxDay) * 100}%` }} />
          ))}
        </div>
      </div>
      <div className="grid md:grid-cols-2 gap-3">
        <Table title="Nach Modell" rows={c.byModel} label={(r) => r.name ?? "?"} />
        <Table title="Nach Anbieter" rows={c.byProvider} label={(r) => r.provider ?? "?"} />
        <Table title="Nach Kunden-Mappe" rows={c.byFolder} label={(r) => r.name ?? "?"} />
        <Table title="Nach Teammitglied" rows={c.byUser} label={(r) => r.name ?? "?"} />
      </div>
      <p className="text-xs text-neutral-500">Kosten sind Schätzungen aus der Preistabelle (Anbieterpreise). Die echte Abrechnung steht im Dashboard des jeweiligen Anbieters.</p>
    </div>
  );
}
