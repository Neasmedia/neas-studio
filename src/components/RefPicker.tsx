"use client";
import { useEffect, useState } from "react";
import { Asset, api, uploadFile, useFolders } from "./lib";

export interface Ref { path: string; url: string }

/** Reference / start-frame images: upload or pick from a client folder. */
export default function RefPicker({ refs, setRefs, folderId, setFolderId, max = 4 }: {
  refs: Ref[]; setRefs: (r: Ref[]) => void; folderId: number | null; setFolderId: (id: number | null) => void; max?: number;
}) {
  const { folders } = useFolders();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!folderId) return setAssets([]);
    api<{ assets: Asset[] }>(`/api/folders/${folderId}`).then((d) => setAssets(d.assets.filter((a) => a.mime.startsWith("image/"))));
  }, [folderId]);
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setBusy(true);
    const added: Ref[] = [];
    for (const f of Array.from(files).slice(0, max - refs.length)) {
      const r = await uploadFile(f);
      added.push({ path: r.path, url: r.url || origin + r.path });
    }
    setRefs([...refs, ...added]);
    setBusy(false);
  }
  const toggle = (a: Asset) => {
    const p = `/api/files/${a.file}`;
    if (refs.some((r) => r.path === p)) setRefs(refs.filter((r) => r.path !== p));
    else if (refs.length < max) setRefs([...refs, { path: p, url: origin + p }]);
  };

  return (
    <div className="space-y-2">
      <select className="input w-full text-sm" value={folderId ?? ""} onChange={(e) => setFolderId(Number(e.target.value) || null)}>
        <option value="">Keine Kunden-Mappe</option>
        {folders.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
      <div className="flex flex-wrap gap-2">
        {refs.map((r) => (
          <button key={r.path} onClick={() => setRefs(refs.filter((x) => x !== r))} title="Entfernen" className="relative size-16 rounded-lg overflow-hidden group">
            <img src={r.path} alt="" className="size-full object-cover" />
            <span className="absolute inset-0 bg-black/60 hidden group-hover:grid place-items-center text-xs">✕</span>
          </button>
        ))}
        {refs.length < max && (
          <label className="size-16 rounded-lg border border-dashed border-[#33333f] grid place-items-center text-neutral-500 cursor-pointer hover:border-accent">
            {busy ? "…" : "+"}
            <input type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
          </label>
        )}
      </div>
      {assets.length > 0 && (
        <div>
          <p className="text-[11px] text-neutral-500 mb-1">Aus der Mappe wählen</p>
          <div className="flex flex-wrap gap-1.5">
            {assets.map((a) => {
              const on = refs.some((r) => r.path === `/api/files/${a.file}`);
              return (
                <button key={a.id} onClick={() => toggle(a)} className={`size-11 rounded-md overflow-hidden ring-2 ${on ? "ring-accent" : "ring-transparent"}`}>
                  <img src={`/api/files/${a.file}`} alt={a.label} className="size-full object-cover" />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
