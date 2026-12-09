"use client";
import { useEffect, useMemo, useState } from "react";

type Offer = { provider: string; endpoint: string; price720?: number; price1080?: number; pricePerImage?: number };
type Model = { id: string; name: string; kind: "video" | "image"; durations?: number[]; offers: Offer[] };
type Ranked = { offer: Offer; cost: number; available: boolean };
type Item = { url: string; model: string; provider: string; cost: number; prompt: string; kind: string };

const usd = (n: number) => "$" + n.toFixed(n < 0.1 ? 3 : 2);

export default function Studio() {
  const [models, setModels] = useState<Model[]>([]);
  const [kind, setKind] = useState<"video" | "image">("video");
  const [modelId, setModelId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [duration, setDuration] = useState(5);
  const [resolution, setResolution] = useState<"720p" | "1080p">("720p");
  const [offers, setOffers] = useState<Ranked[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [gallery, setGallery] = useState<Item[]>([]);

  useEffect(() => { fetch("/api/catalog").then((r) => r.json()).then((d) => setModels(d.models)); }, []);
  const list = useMemo(() => models.filter((m) => m.kind === kind), [models, kind]);
  const model = list.find((m) => m.id === modelId) ?? list[0];

  useEffect(() => {
    if (!model) return;
    if (model.durations && !model.durations.includes(duration)) setDuration(model.durations[0]);
    fetch("/api/quote", { method: "POST", body: JSON.stringify({ modelId: model.id, duration, resolution }) })
      .then((r) => r.json()).then((d) => setOffers(d.offers ?? []));
  }, [model, duration, resolution]);

  const best = offers.find((o) => o.available) ?? offers[0];

  async function run() {
    if (!model || !prompt) return;
    setBusy(true); setError("");
    const job = { modelId: model.id, prompt, imageUrl: imageUrl || undefined, duration: model.kind === "video" ? duration : undefined, resolution };
    const res = await fetch("/api/generate", { method: "POST", body: JSON.stringify(job) });
    const d = await res.json();
    setBusy(false);
    if (d.error) return setError(d.error);
    setGallery((g) => [{ url: d.url, model: model.name, provider: d.provider, cost: d.cost, prompt, kind: model.kind }, ...g]);
  }

  // cheapest price per model for the list
  const cheapest = (m: Model) => Math.min(...m.offers.map((o) => (m.kind === "image" ? o.pricePerImage : o.price720) ?? Infinity));

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex">
      <aside className="w-80 border-r border-neutral-800 p-4 space-y-4">
        <h1 className="text-xl font-semibold">Neas Studio</h1>
        <div className="flex gap-2">
          {(["video", "image"] as const).map((k) => (
            <button key={k} onClick={() => { setKind(k); setModelId(""); }}
              className={`flex-1 rounded-lg py-2 text-sm ${kind === k ? "bg-white text-black" : "bg-neutral-800"}`}>
              {k === "video" ? "Video" : "Bild"}
            </button>
          ))}
        </div>
        <div className="space-y-1">
          {list.map((m) => (
            <button key={m.id} onClick={() => setModelId(m.id)}
              className={`w-full text-left rounded-lg px-3 py-2 text-sm flex justify-between ${model?.id === m.id ? "bg-neutral-700" : "hover:bg-neutral-800"}`}>
              <span>{m.name}</span>
              <span className="text-neutral-400">ab {usd(cheapest(m) * (m.kind === "video" ? 10 : 1))}{m.kind === "video" ? "/10s" : ""}</span>
            </button>
          ))}
        </div>
      </aside>

      <main className="flex-1 p-6 space-y-6">
        <div className="space-y-3 max-w-3xl">
          <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={4} placeholder="Beschreibe, was entstehen soll …"
            className="w-full rounded-xl bg-neutral-900 border border-neutral-800 p-3" />
          <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="Optional: Bild-URL als Startbild"
            className="w-full rounded-xl bg-neutral-900 border border-neutral-800 p-2 text-sm" />
          <div className="flex flex-wrap items-center gap-3 text-sm">
            {model?.kind === "video" && (
              <>
                <select value={duration} onChange={(e) => setDuration(+e.target.value)} className="bg-neutral-900 border border-neutral-800 rounded-lg p-2">
                  {model.durations?.map((d) => <option key={d} value={d}>{d} s</option>)}
                </select>
                <select value={resolution} onChange={(e) => setResolution(e.target.value as "720p" | "1080p")} className="bg-neutral-900 border border-neutral-800 rounded-lg p-2">
                  <option>720p</option><option>1080p</option>
                </select>
              </>
            )}
            <button onClick={run} disabled={busy || !prompt}
              className="rounded-lg bg-white text-black px-5 py-2 font-medium disabled:opacity-40">
              {busy ? "Generiere …" : `Generieren${best ? " · " + usd(best.cost) : ""}`}
            </button>
          </div>
          {error && <p className="text-red-400 text-sm">{error}</p>}
          <div className="text-xs text-neutral-400 space-y-0.5">
            <p className="font-medium text-neutral-300">Anbieter (günstigster zuerst):</p>
            {offers.map((o) => (
              <p key={o.offer.provider}>
                {o === best ? "→ " : "  "}{o.offer.provider}: {usd(o.cost)} {o.available ? "" : "(kein API-Key)"}
              </p>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {gallery.map((g, i) => (
            <figure key={i} className="rounded-xl overflow-hidden bg-neutral-900">
              {g.kind === "video" ? <video src={g.url} controls className="w-full" /> : <img src={g.url} alt={g.prompt} className="w-full" />}
              <figcaption className="p-2 text-xs text-neutral-400">{g.model} · {g.provider} · {usd(g.cost)}</figcaption>
            </figure>
          ))}
        </div>
      </main>
    </div>
  );
}
