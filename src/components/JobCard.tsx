"use client";
import { JobView, api, usd } from "./lib";

const STATUS: Record<string, string> = { queued: "In Warteschlange", running: "Wird generiert…", failed: "Fehlgeschlagen", done: "" };

export default function JobCard({ job, onReuse, onDeleted, compact }: {
  job: JobView; onReuse?: (j: JobView) => void; onDeleted?: (id: string) => void; compact?: boolean;
}) {
  const out = job.outputs[0];
  const media = (u: string) => job.kind === "video"
    ? <video key={u} src={u} controls loop playsInline className="w-full h-full object-contain bg-black" />
    : <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={job.prompt} className="w-full h-full object-cover" /></a>;

  return (
    <div className={`panel overflow-hidden ${compact ? "" : "grid md:grid-cols-[1fr_280px]"}`}>
      <div className={`bg-black/40 grid ${job.outputs.length > 1 ? "grid-cols-2 gap-0.5" : ""} ${compact ? "aspect-square" : "min-h-64 max-h-[520px]"}`}>
        {job.status === "done" && out ? job.outputs.map(media) : (
          <div className="grid place-items-center text-sm text-neutral-400 p-6 text-center">
            {job.status === "failed" ? <span className="text-red-400">{job.error}</span> : (
              <span className="flex items-center gap-2"><span className="size-3 rounded-full bg-accent animate-pulse" />{STATUS[job.status]}</span>
            )}
          </div>
        )}
      </div>
      <div className="p-4 space-y-3 text-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium">{job.modelName}</span>
          {job.provider && <span className="chip">{job.provider}</span>}
        </div>
        {!compact && <p className="text-neutral-400 text-xs leading-relaxed line-clamp-6 whitespace-pre-wrap">{job.prompt}</p>}
        <div className="flex flex-wrap gap-1.5">
          {job.params.resolution && <span className="chip">{job.params.resolution}</span>}
          {job.params.duration && <span className="chip">{job.params.duration}s</span>}
          {job.params.aspect && <span className="chip">{job.params.aspect}</span>}
          <span className="chip">{usd(job.cost)}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {out && <a className="btn !py-1 !text-xs" href={`${out}${out.startsWith("/api/files/") ? "?download" : ""}`}>Download</a>}
          {onReuse && <button className="btn !py-1 !text-xs" onClick={() => onReuse(job)}>Wiederverwenden</button>}
          <button className="btn !py-1 !text-xs" onClick={() => navigator.clipboard.writeText(job.prompt)}>Prompt kopieren</button>
          {onDeleted && <button className="btn !py-1 !text-xs text-red-300" onClick={async () => { if (confirm("Löschen?")) { await api(`/api/jobs/${job.id}`, { method: "DELETE" }); onDeleted(job.id); } }}>Löschen</button>}
        </div>
        {!compact && <p className="text-[11px] text-neutral-500">{new Date(job.createdAt).toLocaleString("de-DE")}</p>}
      </div>
    </div>
  );
}
