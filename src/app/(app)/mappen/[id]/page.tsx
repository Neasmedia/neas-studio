"use client";
import { use, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import JobCard from "@/components/JobCard";
import { Asset, api, uploadFile, useJobs } from "@/components/lib";

export default function Mappe({ params }: { params: Promise<{ id: string }> }) {
  const id = Number(use(params).id);
  const router = useRouter();
  const [folder, setFolder] = useState<{ name: string; notes: string } | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [busy, setBusy] = useState(false);
  const { jobs } = useJobs(`folder=${id}&limit=100`);
  const load = useCallback(() => api<{ folder: { name: string; notes: string }; assets: Asset[] }>(`/api/folders/${id}`).then((d) => { setFolder(d.folder); setAssets(d.assets); }), [id]);
  useEffect(() => { load(); }, [load]);

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    for (const f of Array.from(files)) await uploadFile(f, id);
    setBusy(false); load();
  }
  if (!folder) return <div className="p-8 text-neutral-500">Lädt…</div>;
  return (
    <div className="h-full overflow-y-auto p-5 space-y-6">
      <div className="flex items-center gap-3">
        <input className="text-xl font-semibold bg-transparent outline-none" defaultValue={folder.name}
          onBlur={(e) => api(`/api/folders/${id}`, { method: "PATCH", json: { name: e.target.value } })} />
        <button className="btn !py-1 text-xs text-red-300 ml-auto" onClick={async () => { if (confirm("Mappe löschen? Generierte Ergebnisse bleiben in der Bibliothek.")) { await api(`/api/folders/${id}`, { method: "DELETE" }); router.push("/mappen"); } }}>Mappe löschen</button>
      </div>
      <textarea className="input w-full text-sm" rows={3} placeholder="Notizen: Markenfarben, Tonalität, Do's & Don'ts …" defaultValue={folder.notes}
        onBlur={(e) => api(`/api/folders/${id}`, { method: "PATCH", json: { notes: e.target.value } })} />
      <section className="space-y-2">
        <h3 className="text-sm font-medium">Referenzen ({assets.length})</h3>
        <div className="flex flex-wrap gap-2">
          {assets.map((a) => (
            <div key={a.id} className="relative size-28 rounded-lg overflow-hidden group">
              {a.mime.startsWith("video") ? <video src={`/api/files/${a.file}`} className="size-full object-cover" /> : <img src={`/api/files/${a.file}`} alt="" className="size-full object-cover" />}
              <button onClick={async () => { await api(`/api/folders/${id}`, { method: "PATCH", json: { removeAsset: a.id } }); load(); }}
                className="absolute top-1 right-1 size-6 rounded-full bg-black/70 text-xs hidden group-hover:block">✕</button>
            </div>
          ))}
          <label className="size-28 rounded-lg border border-dashed border-[#33333f] grid place-items-center text-neutral-500 cursor-pointer hover:border-accent text-sm">
            {busy ? "Lädt hoch…" : "+ Hochladen"}
            <input type="file" accept="image/*,video/mp4" multiple hidden onChange={(e) => onFiles(e.target.files)} />
          </label>
        </div>
      </section>
      <section className="space-y-2">
        <h3 className="text-sm font-medium">Generierungen ({jobs.length})</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3">
          {jobs.map((j) => <JobCard key={j.id} job={j} compact />)}
        </div>
      </section>
    </div>
  );
}
