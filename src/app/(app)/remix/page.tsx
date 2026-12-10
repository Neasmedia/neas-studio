"use client";
import { useEffect, useMemo, useState } from "react";
import ModelPicker from "@/components/ModelPicker";
import RefPicker, { Ref } from "@/components/RefPicker";
import JobCard from "@/components/JobCard";
import PriceBox, { useQuote } from "@/components/PriceBox";
import { Catalog, JobView, Model, api, uploadFile, useCatalog, useJobs, usd } from "@/components/lib";

type Mode = "motion" | "object" | "place" | "free";
const MODES: { id: Mode; label: string; hint: string; what: string }[] = [
  { id: "motion", label: "Person / Figur ersetzen", hint: "Bewegung, Kamera und Timing bleiben, die Person kommt aus dem Referenzbild.", what: "z. B. die Frau im Video" },
  { id: "object", label: "Produkt / Objekt tauschen", hint: "Alles bleibt gleich, nur das Objekt wird durch das aus dem Referenzbild ersetzt.", what: "z. B. die Flasche in ihrer Hand" },
  { id: "place", label: "Ort / Hintergrund tauschen", hint: "Person und Bewegung bleiben, die Umgebung kommt aus dem Referenzbild oder Text.", what: "z. B. die Küche" },
  { id: "free", label: "Frei", hint: "Eigener Prompt. Video 1 = Quellvideo, Image 1 … = Referenzbilder.", what: "" },
];

function buildPrompt(mode: Mode, target: string, extra: string, nImages: number) {
  const imgs = nImages ? Array.from({ length: nImages }, (_, i) => `Image ${i + 1}`).join(", ") : "";
  const t = target.trim();
  let p = "";
  if (mode === "motion")
    p = `Recreate the motion, gestures, camera movement, timing and framing of Video 1 exactly. Replace ${t || "the main subject"} with the person from ${imgs || "the description"}, keeping their face, hair, body and outfit identical to the reference. Keep lighting consistent and natural.`;
  else if (mode === "object")
    p = `Keep Video 1 identical: same people, motion, camera, lighting and background. Only replace ${t || "the main product"} with the item shown in ${imgs || "the description"}, matching its exact shape, colors, label and branding, with correct scale, perspective and hand contact.`;
  else if (mode === "place")
    p = `Keep the people, their motion and the camera movement of Video 1 identical. Replace ${t || "the background and location"} with ${imgs ? `the location shown in ${imgs}` : "the described location"}, with matching lighting, shadows and perspective.`;
  return [p, extra.trim()].filter(Boolean).join(" ");
}

/** Smallest supported output length that covers the source clip. */
function pickDuration(model: Model | undefined, seconds: number) {
  const ds = model?.durations ?? [5];
  return ds.find((d) => d >= Math.ceil(seconds)) ?? ds[ds.length - 1];
}

export default function Remix() {
  const catalog = useCatalog();
  const remixCatalog = useMemo<Catalog | null>(() => catalog && {
    ...catalog,
    models: catalog.models.filter((m) => m.kind === "video" && m.offers.some((o) => o.remix)).map((m) => ({ ...m, offers: m.offers.filter((o) => o.remix) })),
  }, [catalog]);
  const [model, setModel] = useState<Model>();
  const [video, setVideo] = useState<{ path: string; url: string; seconds: number } | null>(null);
  const [vBusy, setVBusy] = useState(false);
  const [mode, setMode] = useState<Mode>("motion");
  const [target, setTarget] = useState("");
  const [extra, setExtra] = useState("");
  const [refs, setRefs] = useState<Ref[]>([]);
  const [folderId, setFolderId] = useState<number | null>(null);
  const [aspect, setAspect] = useState("9:16");
  const [resolution, setResolution] = useState<"480p" | "720p" | "1080p">("720p");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const { jobs, setJobs, reload } = useJobs("kind=video");
  const remixJobs = jobs.filter((j) => j.params.videoUrls?.length);

  useEffect(() => { if (remixCatalog && !model) setModel(remixCatalog.models[0]); }, [remixCatalog, model]);
  useEffect(() => { if (resolution === "480p" && model && !model.offers.some((o) => o.price480 != null)) setResolution("720p"); }, [model, resolution]);

  async function onVideo(f: File | undefined) {
    if (!f) return;
    setError("");
    const seconds = await new Promise<number>((res) => {
      const v = document.createElement("video");
      v.preload = "metadata";
      v.onloadedmetadata = () => { res(v.duration || 0); URL.revokeObjectURL(v.src); };
      v.onerror = () => res(0);
      v.src = URL.createObjectURL(f);
    });
    if (seconds > 15.5) { setError(`Das Video ist ${seconds.toFixed(1)}s lang. Maximal 15 Sekunden.`); return; }
    setVBusy(true);
    try {
      const r = await uploadFile(f, folderId ?? undefined);
      setVideo({ path: r.path, url: r.url || window.location.origin + r.path, seconds });
    } catch (e) { setError((e as Error).message); }
    setVBusy(false);
  }

  const prompt = mode === "free" ? extra : buildPrompt(mode, target, extra, refs.length);
  const duration = pickDuration(model, video?.seconds ?? 5);
  const refSeconds = Math.ceil(video?.seconds ?? 5);
  const job = useMemo(() => model && ({
    modelId: model.id, prompt, duration, resolution, aspect: aspect as never,
    imageUrls: refs.map((r) => r.url), videoUrls: [video?.url ?? "pending"], refSeconds,
  }), [model, prompt, duration, resolution, aspect, refs, video, refSeconds]);
  const { offers, best } = useQuote(job ? { ...job, prompt: "" } : null);
  const needsRefs = mode !== "free" && mode !== "place" && refs.length === 0;

  async function generate() {
    if (!job || !video) return;
    setSending(true); setError("");
    try {
      const d = await api<{ jobs: JobView[] }>("/api/jobs", { method: "POST", json: { ...job, imageUrls: job.imageUrls.length ? job.imageUrls : undefined, folderId } });
      setJobs((j) => [...d.jobs, ...j]);
      const failed = d.jobs.find((j) => j.status === "failed");
      if (failed) setError(failed.error ?? "Fehlgeschlagen");
    } catch (e) { setError((e as Error).message); }
    setSending(false);
  }

  function reuse(j: JobView) {
    setModel(remixCatalog?.models.find((m) => m.id === j.modelId));
    setMode("free");
    setExtra(j.prompt);
    if (j.params.aspect) setAspect(j.params.aspect);
    if (j.params.resolution) setResolution(j.params.resolution as "720p");
    setRefs((j.params.imageUrls ?? []).map((u) => ({ url: u, path: new URL(u).pathname })));
    const v = j.params.videoUrls?.[0];
    if (v) setVideo({ url: v, path: new URL(v).pathname, seconds: j.params.refSeconds ?? 5 });
    setFolderId(j.folderId);
  }

  if (!remixCatalog) return <div className="p-8 text-neutral-500">Lädt…</div>;
  const m = MODES.find((x) => x.id === mode)!;
  const ready = !!video && !!best && !!prompt.trim() && !needsRefs;

  return (
    <div className="h-full grid grid-cols-[360px_1fr]">
      <aside className="border-r border-[#1f1f29] flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <section className="space-y-2">
            <h3 className="text-xs uppercase tracking-wide text-neutral-500">1 · Quellvideo (max. 15s)</h3>
            {video ? (
              <div className="relative rounded-lg overflow-hidden bg-black">
                <video src={video.path} className="w-full max-h-56 object-contain" muted loop autoPlay playsInline />
                <span className="absolute left-2 bottom-2 text-[11px] bg-black/70 rounded px-1.5 py-0.5">{video.seconds.toFixed(1)}s</span>
                <button onClick={() => setVideo(null)} className="absolute right-2 top-2 btn !py-0.5 !px-2 text-xs">Ändern</button>
              </div>
            ) : (
              <label className="h-28 rounded-lg border border-dashed border-[#33333f] grid place-items-center text-sm text-neutral-500 cursor-pointer hover:border-accent">
                {vBusy ? "Lädt hoch…" : "Video hochladen (mp4 / mov)"}
                <input type="file" accept="video/mp4,video/quicktime" hidden onChange={(e) => onVideo(e.target.files?.[0])} />
              </label>
            )}
          </section>
          <section className="space-y-2">
            <h3 className="text-xs uppercase tracking-wide text-neutral-500">2 · Was soll getauscht werden?</h3>
            <div className="grid grid-cols-2 gap-1.5">
              {MODES.map((x) => (
                <button key={x.id} onClick={() => setMode(x.id)} className={`rounded-lg px-2 py-2 text-xs text-left ${mode === x.id ? "bg-accent text-white" : "bg-[#1d1d27] text-neutral-300"}`}>{x.label}</button>
              ))}
            </div>
            <p className="text-[11px] text-neutral-500">{m.hint}</p>
            {mode !== "free" && (
              <input className="input w-full text-sm" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={`Was im Video? ${m.what}`} />
            )}
          </section>
          <section className="space-y-2">
            <h3 className="text-xs uppercase tracking-wide text-neutral-500">3 · Referenzbilder {mode === "place" || mode === "free" ? "(optional)" : ""}</h3>
            <RefPicker refs={refs} setRefs={setRefs} folderId={folderId} setFolderId={setFolderId} max={4} />
          </section>
          <section className="space-y-2">
            <h3 className="text-xs uppercase tracking-wide text-neutral-500">{mode === "free" ? "Prompt" : "Zusatz (optional)"}</h3>
            <textarea value={extra} onChange={(e) => setExtra(e.target.value)} rows={mode === "free" ? 6 : 3} className="input w-full text-sm resize-none"
              placeholder={mode === "free" ? "z. B. Keep Video 1 identical, but the person wears the jacket from Image1." : "z. B. Abendlicht, leichte Filmkörnung"} />
            {mode !== "free" && prompt && (
              <details className="text-[11px] text-neutral-500"><summary className="cursor-pointer">Prompt ansehen</summary><p className="mt-1">{prompt}</p></details>
            )}
          </section>
          <ModelPicker catalog={remixCatalog} kind="video" value={model} onChange={setModel} />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <label className="space-y-1"><span className="text-[11px] text-neutral-500">Format</span>
              <select className="input w-full" value={aspect} onChange={(e) => setAspect(e.target.value)}>
                {remixCatalog.aspects.map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
            <label className="space-y-1"><span className="text-[11px] text-neutral-500">Qualität</span>
              <select className="input w-full" value={resolution} onChange={(e) => setResolution(e.target.value as "720p")}>
                {(model?.offers.some((o) => o.price480 != null) ? ["480p", "720p", "1080p"] : ["720p", "1080p"]).map((r) => <option key={r}>{r}</option>)}
              </select>
            </label>
          </div>
          <p className="text-[11px] text-neutral-500">Ausgabe {duration}s. Die {refSeconds}s Quellvideo werden vom Anbieter mitberechnet und sind im Preis enthalten.</p>
          <PriceBox offers={offers} catalog={remixCatalog} />
        </div>
        <div className="p-4 border-t border-[#1f1f29] space-y-2">
          {error && <p className="text-xs text-red-400 line-clamp-3">{error}</p>}
          {needsRefs && video && <p className="text-[11px] text-amber-400">Bitte mindestens ein Referenzbild hinzufügen.</p>}
          <button onClick={generate} disabled={sending || !ready} className="btn btn-primary w-full !py-3">
            {sending ? "Wird gestartet…" : !video ? "Erst Video hochladen" : best ? `Remix erstellen · ${usd(best.cost)}` : "Kein Anbieter konfiguriert"}
          </button>
        </div>
      </aside>
      <main className="overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Remix-Verlauf</h2>
          <button className="btn !py-1 text-xs" onClick={reload}>Aktualisieren</button>
        </div>
        {remixJobs.length === 0 && <p className="text-neutral-500 text-sm">Noch keine Remixe. Video hochladen, Referenzbild wählen und loslegen.</p>}
        {remixJobs.map((j) => <JobCard key={j.id} job={j} onReuse={reuse} onDeleted={(id) => setJobs((x) => x.filter((y) => y.id !== id))} />)}
      </main>
    </div>
  );
}
