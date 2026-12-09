"use client";
import { useState } from "react";
import JobCard from "@/components/JobCard";
import { useFolders, useJobs } from "@/components/lib";

export default function Bibliothek() {
  const [kind, setKind] = useState("");
  const [folder, setFolder] = useState("");
  const { folders } = useFolders();
  const { jobs, setJobs } = useJobs(`limit=200&kind=${kind}&folder=${folder}`);
  const done = jobs.filter((j) => j.status === "done");
  return (
    <div className="h-full overflow-y-auto p-5 space-y-4">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold mr-4">Bibliothek</h2>
        {[["", "Alle"], ["video", "Videos"], ["image", "Bilder"]].map(([k, l]) => (
          <button key={k} onClick={() => setKind(k)} className={`btn !py-1 text-sm ${kind === k ? "!bg-accent" : ""}`}>{l}</button>
        ))}
        <select className="input text-sm" value={folder} onChange={(e) => setFolder(e.target.value)}>
          <option value="">Alle Mappen</option>
          {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <span className="ml-auto text-sm text-neutral-500">{done.length} Ergebnisse</span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
        {done.map((j) => <JobCard key={j.id} job={j} compact onDeleted={(id) => setJobs((x) => x.filter((y) => y.id !== id))} />)}
      </div>
    </div>
  );
}
