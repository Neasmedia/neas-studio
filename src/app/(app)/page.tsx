"use client";
import { useEffect, useMemo, useState } from "react";
import ModelPicker from "@/components/ModelPicker";
import RefPicker, { Ref } from "@/components/RefPicker";
import JobCard from "@/components/JobCard";
import PriceBox, { useQuote } from "@/components/PriceBox";
import { JobView, Model, api, useCatalog, useJobs, usd } from "@/components/lib";

export default function VideoStudio() {
  const catalog = useCatalog();
  const [model, setModel] = useState<Model>();
  const [prompt, setPrompt] = useState("");
  const [refs, setRefs] = useState<Ref[]>([]);
  const [folderId, setFolderId] = useState<number | null>(null);
  const [duration, setDuration] = useState(5);
  const [aspect, setAspect] = useState("9:16");
  const [resolution, setResolution] = useState<"480p" | "720p" | "1080p">("720p");
  const [runs, setRuns] = useState(1);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const { jobs, setJobs, reload } = useJobs("kind=video");

  useEffect(() => { if (catalog && !model) setModel(catalog.models.find((m) => m.kind === "video")); }, [catalog, model]);
  useEffect(() => { if (model?.durations && !model.durations.includes(duration)) setDuration(model.durations[0]); }, [model, duration]);

  const job = useMemo(() => model && ({ modelId: model.id, prompt, duration, resolution, aspect: aspect as never, imageUrls: refs.map((r) => r.url) }), [model, prompt, duration, resolution, aspect, refs]);
  const { offers, best } = useQuote(job ? { ...job, prompt: "" } : null);

  async function generate() {
    if (!job) return;
    setSending(true); setError("");
    try {
      const d = await api<{ jobs: JobView[] }>("/api/jobs", { method: "POST", json: { ...job, imageUrls: job.imageUrls?.length ? job.imageUrls : undefined, folderId, runs } });
      setJobs((j) => [...d.jobs, ...j]);
      const failed = d.jobs.find((j) => j.status === "failed");
      if (failed) setError(failed.error ?? "Fehlgeschlagen");
    } catch (e) { setError((e as Error).message); }
    setSending(false);
  }

  function reuse(j: JobView) {
    setModel(catalog?.models.find((m) => m.id === j.modelId));
    setPrompt(j.prompt);
    if (j.params.duration) setDuration(j.params.duration);
    if (j.params.aspect) setAspect(j.params.aspect);
    if (j.params.resolution) setResolution(j.params.resolution as "720p");
    setRefs((j.params.imageUrls ?? []).map((u) => ({ url: u, path: new URL(u).pathname })));
    setFolderId(j.folderId);
  }

  if (!catalog) return <div className="p-8 text-neutral-500">Lädt…</div>;

  return (
    <div className="h-full grid grid-cols-[360px_1fr]">
      <aside className="border-r border-[#1f1f29] flex flex-col min-h-0">
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <section className="space-y-2">
            <h3 className="text-xs uppercase tracking-wide text-neutral-500">Startbild / Referenzen</h3>
            <RefPicker refs={refs} setRefs={setRefs} folderId={folderId} setFolderId={setFolderId} />
          </section>
          <section className="space-y-2">
            <h3 className="text-xs uppercase tracking-wide text-neutral-500">Prompt</h3>
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={7} className="input w-full text-sm resize-none"
              placeholder="Beschreibe Szene, Bewegung und Kamera …" />
          </section>
          <ModelPicker catalog={catalog} kind="video" value={model} onChange={setModel} />
          <div className="grid grid-cols-3 gap-2 text-sm">
            <label className="space-y-1"><span className="text-[11px] text-neutral-500">Dauer</span>
              <select className="input w-full" value={duration} onChange={(e) => setDuration(+e.target.value)}>
                {model?.durations?.map((d) => <option key={d} value={d}>{d}s</option>)}
              </select>
            </label>
            <label className="space-y-1"><span className="text-[11px] text-neutral-500">Format</span>
              <select className="input w-full" value={aspect} onChange={(e) => setAspect(e.target.value)}>
                {catalog.aspects.map((a) => <option key={a}>{a}</option>)}
              </select>
            </label>
            <label className="space-y-1"><span className="text-[11px] text-neutral-500">Qualität</span>
              <select className="input w-full" value={resolution} onChange={(e) => setResolution(e.target.value as "720p")}>
                <option>480p</option><option>720p</option><option>1080p</option>
              </select>
            </label>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-[11px] text-neutral-500 mr-1">Anzahl</span>
            {[1, 2, 3, 4].map((n) => (
              <button key={n} onClick={() => setRuns(n)} className={`size-8 rounded-lg ${runs === n ? "bg-accent" : "bg-[#1d1d27]"}`}>{n}</button>
            ))}
          </div>
          <PriceBox offers={offers} catalog={catalog} />
        </div>
        <div className="p-4 border-t border-[#1f1f29] space-y-2">
          {error && <p className="text-xs text-red-400 line-clamp-3">{error}</p>}
          <button onClick={generate} disabled={sending || !prompt.trim() || !best} className="btn btn-primary w-full !py-3">
            {sending ? "Wird gestartet…" : best ? `Generieren · ${usd(best.cost * runs)}` : "Kein Anbieter konfiguriert"}
          </button>
        </div>
      </aside>
      <main className="overflow-y-auto p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Verlauf</h2>
          <button className="btn !py-1 text-xs" onClick={reload}>Aktualisieren</button>
        </div>
        {jobs.length === 0 && <p className="text-neutral-500 text-sm">Noch keine Videos. Links Prompt eingeben und generieren.</p>}
        {jobs.map((j) => <JobCard key={j.id} job={j} onReuse={reuse} onDeleted={(id) => setJobs((x) => x.filter((y) => y.id !== id))} />)}
      </main>
    </div>
  );
}
