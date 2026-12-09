"use client";
import { useEffect, useMemo, useState } from "react";
import ModelPicker from "@/components/ModelPicker";
import RefPicker, { Ref } from "@/components/RefPicker";
import JobCard from "@/components/JobCard";
import { useQuote } from "@/components/PriceBox";
import { JobView, Model, api, useCatalog, useJobs, usd } from "@/components/lib";

export default function Bilder() {
  const catalog = useCatalog();
  const [model, setModel] = useState<Model>();
  const [prompt, setPrompt] = useState("");
  const [refs, setRefs] = useState<Ref[]>([]);
  const [folderId, setFolderId] = useState<number | null>(null);
  const [aspect, setAspect] = useState("1:1");
  const [count, setCount] = useState(1);
  const [showRefs, setShowRefs] = useState(false);
  const [error, setError] = useState("");
  const { jobs, setJobs } = useJobs("kind=image");

  useEffect(() => { if (catalog && !model) setModel(catalog.models.find((m) => m.kind === "image")); }, [catalog, model]);
  const job = useMemo(() => model && ({ modelId: model.id, prompt, aspect: aspect as never, count, imageUrls: refs.map((r) => r.url) }), [model, prompt, aspect, count, refs]);
  const { best } = useQuote(job ? { ...job, prompt: "" } : null);

  async function generate() {
    if (!job || !prompt.trim()) return;
    setError("");
    try {
      const d = await api<{ jobs: JobView[] }>("/api/jobs", { method: "POST", json: { ...job, imageUrls: refs.length ? job.imageUrls : undefined, folderId } });
      setJobs((j) => [...d.jobs, ...j]);
      if (d.jobs[0]?.status === "failed") setError(d.jobs[0].error ?? "");
    } catch (e) { setError((e as Error).message); }
  }

  if (!catalog) return <div className="p-8 text-neutral-500">Lädt…</div>;
  return (
    <div className="h-full relative">
      <div className="h-full overflow-y-auto p-4 pb-56">
        {jobs.length === 0 && <p className="text-neutral-500 text-sm p-4">Noch keine Bilder.</p>}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {jobs.map((j) => <JobCard key={j.id} job={j} compact onDeleted={(id) => setJobs((x) => x.filter((y) => y.id !== id))}
            onReuse={(j) => { setPrompt(j.prompt); setModel(catalog.models.find((m) => m.id === j.modelId)); }} />)}
        </div>
      </div>
      <div className="absolute bottom-5 left-1/2 -translate-x-1/2 w-[min(900px,94%)] panel p-3 shadow-2xl space-y-2">
        {showRefs && <RefPicker refs={refs} setRefs={setRefs} folderId={folderId} setFolderId={setFolderId} max={10} />}
        <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} rows={2}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); generate(); } }}
          placeholder="Beschreibe das Bild … (Enter = generieren, Shift+Enter = neue Zeile)" className="w-full bg-transparent outline-none resize-none text-sm p-1" />
        {error && <p className="text-xs text-red-400">{error}</p>}
        <div className="flex items-center gap-2 text-sm">
          <button className={`btn !py-1.5 ${refs.length ? "!text-accent-soft" : ""}`} onClick={() => setShowRefs(!showRefs)}>Referenzen{refs.length ? ` (${refs.length})` : ""}</button>
          <div className="w-64"><ModelPicker catalog={catalog} kind="image" value={model} onChange={setModel} up /></div>
          <select className="input" value={aspect} onChange={(e) => setAspect(e.target.value)}>{catalog.aspects.map((a) => <option key={a}>{a}</option>)}</select>
          <div className="flex items-center gap-1">
            <button className="btn !px-2 !py-1" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
            <span className="w-8 text-center">{count}/4</span>
            <button className="btn !px-2 !py-1" onClick={() => setCount(Math.min(4, count + 1))}>+</button>
          </div>
          <button onClick={generate} disabled={!prompt.trim() || !best} className="btn btn-primary ml-auto">
            {best ? `Generieren · ${usd(best.cost)}` : "Kein Anbieter"}
          </button>
        </div>
      </div>
    </div>
  );
}
