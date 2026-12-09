"use client";
import { useCallback, useEffect, useState } from "react";
import type { Model, Offer } from "@/lib/catalog";

export type { Model, Offer };
export interface ProviderInfo { label: string; configured: boolean }
export interface Catalog { models: Model[]; providers: Record<string, ProviderInfo>; aspects: string[] }
export interface Ranked { offer: Offer; cost: number; available: boolean }
export interface JobView {
  id: string; kind: "video" | "image"; modelId: string; modelName: string; provider: string | null; prompt: string;
  params: { duration?: number; resolution?: string; aspect?: string; count?: number; imageUrls?: string[]; videoUrls?: string[]; refSeconds?: number };
  status: "queued" | "running" | "done" | "failed"; error: string | null; cost: number | null; folderId: number | null;
  createdAt: number; outputs: string[];
}
export interface Folder { id: number; name: string; notes: string; assets: number; jobs: number; cover: string | null }
export interface Asset { id: number; folder_id: number; file: string; mime: string; label: string }

export const usd = (n: number | null | undefined) => (n == null ? "–" : "$" + n.toFixed(n < 0.1 ? 3 : 2));

export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: init?.json !== undefined ? { "Content-Type": "application/json" } : init?.headers,
    body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
  });
  if (res.status === 401 && typeof window !== "undefined") window.location.href = "/login";
  const d = await res.json();
  if (!res.ok) throw new Error(d.error || res.statusText);
  return d as T;
}

let catalogCache: Catalog | null = null;
export function useCatalog() {
  const [c, setC] = useState<Catalog | null>(catalogCache);
  useEffect(() => { if (!catalogCache) api<Catalog>("/api/catalog").then((d) => { catalogCache = d; setC(d); }); }, []);
  return c;
}

export function useFolders() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const reload = useCallback(() => api<{ folders: Folder[] }>("/api/folders").then((d) => setFolders(d.folders)), []);
  useEffect(() => { reload(); }, [reload]);
  return { folders, reload };
}

/** Job list that polls while something is running. */
export function useJobs(query: string) {
  const [jobs, setJobs] = useState<JobView[]>([]);
  const [loaded, setLoaded] = useState(false);
  const reload = useCallback(() => api<{ jobs: JobView[] }>(`/api/jobs?${query}`).then((d) => { setJobs(d.jobs); setLoaded(true); }), [query]);
  useEffect(() => { reload(); }, [reload]);
  const busy = jobs.some((j) => j.status === "running" || j.status === "queued");
  useEffect(() => {
    if (!busy) return;
    const t = setInterval(reload, 4000);
    return () => clearInterval(t);
  }, [busy, reload]);
  return { jobs, setJobs, reload, loaded };
}

export async function uploadFile(file: File, folderId?: number) {
  const fd = new FormData();
  fd.append("file", file);
  if (folderId) fd.append("folderId", String(folderId));
  return api<{ file: string; path: string; url: string }>("/api/upload", { method: "POST", body: fd });
}

/** Cheapest base price of a model for the list label. */
export function fromPrice(m: Model) {
  const v = Math.min(...m.offers.map((o) => (m.kind === "image" ? o.pricePerImage : o.price720) ?? Infinity));
  return m.kind === "video" ? `ab ${usd(v * 10)}/10s` : `ab ${usd(v)}/Bild`;
}
