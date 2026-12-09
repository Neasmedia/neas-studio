import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";
import { MODELS, Job, Offer, offerCost } from "../catalog";
import { PROVIDERS } from "../providers";
import { db, FILES_DIR } from "./db";

export interface RankedOffer { offer: Offer; cost: number; available: boolean }

export interface JobRow {
  id: string; user_id: number; folder_id: number | null; kind: string; model_id: string;
  provider: string | null; provider_task: string | null; prompt: string; params: string;
  status: "queued" | "running" | "done" | "failed"; est_cost: number | null; cost: number | null;
  result_file: string | null; result_url: string | null; error: string | null; tried: string;
  created_at: number; updated_at: number;
}

export const appUrl = () => (process.env.APP_URL || "").replace(/\/$/, "");

/** All offers for a job, cheapest first; available = provider has a key and an adapter. */
export function rankOffers(job: Job): RankedOffer[] {
  const model = MODELS.find((m) => m.id === job.modelId);
  if (!model) throw new Error(`Unbekanntes Modell ${job.modelId}`);
  return model.offers
    .map((offer) => ({ offer, cost: offerCost(model, offer, job), available: !!PROVIDERS[offer.provider]?.isConfigured() }))
    .filter((r): r is RankedOffer => r.cost != null)
    .sort((a, b) => a.cost - b.cost);
}

const update = (id: string, fields: Partial<JobRow>) => {
  const keys = Object.keys(fields);
  db().prepare(`UPDATE jobs SET ${keys.map((k) => `${k}=@${k}`).join(",")}, updated_at=@now WHERE id=@id`).run({ ...fields, id, now: Date.now() });
};
export const getJob = (id: string) => db().prepare("SELECT * FROM jobs WHERE id=?").get(id) as JobRow | undefined;

/** Submit to the cheapest configured provider not tried yet; fall back on errors. */
async function submitNext(row: JobRow) {
  const job: Job = JSON.parse(row.params);
  const model = MODELS.find((m) => m.id === row.model_id)!;
  const tried: string[] = JSON.parse(row.tried);
  const errors: string[] = row.error ? [row.error] : [];
  for (const r of rankOffers(job).filter((r) => r.available && !tried.includes(r.offer.provider))) {
    tried.push(r.offer.provider);
    try {
      const cb = appUrl() ? `${appUrl()}/api/callback/${row.id}` : undefined;
      const task = await PROVIDERS[r.offer.provider].submit(model, r.offer, job, cb);
      update(row.id, { provider: r.offer.provider, provider_task: task, status: "running", est_cost: r.cost, tried: JSON.stringify(tried), error: null });
      return;
    } catch (e) {
      errors.push(`${r.offer.provider}: ${(e as Error).message}`);
    }
  }
  update(row.id, { status: "failed", tried: JSON.stringify(tried), error: errors.join(" | ") || "Kein Anbieter konfiguriert (API-Key fehlt)" });
}

export async function createJob(userId: number, job: Job, folderId: number | null) {
  const model = MODELS.find((m) => m.id === job.modelId);
  if (!model) throw new Error("Unbekanntes Modell");
  if (!job.prompt?.trim()) throw new Error("Prompt fehlt");
  const id = nanoid(12);
  const now = Date.now();
  db().prepare(`INSERT INTO jobs (id,user_id,folder_id,kind,model_id,prompt,params,status,created_at,updated_at)
    VALUES (?,?,?,?,?,?,?,'queued',?,?)`).run(id, userId, folderId, model.kind, model.id, job.prompt, JSON.stringify(job), now, now);
  await submitNext(getJob(id)!);
  return getJob(id)!;
}

async function download(url: string, base: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download ${res.status}`);
  const type = res.headers.get("content-type") || "";
  const ext = type.includes("video") || url.match(/\.mp4/i) ? "mp4" : type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  const name = `${base}.${ext}`;
  fs.writeFileSync(path.join(FILES_DIR, name), Buffer.from(await res.arrayBuffer()));
  return name;
}

const inflight = new Set<string>();

/** Poll a running job; store results locally; on failure fall back to the next provider. */
export async function refreshJob(row: JobRow) {
  if (row.status !== "running" || !row.provider || !row.provider_task || inflight.has(row.id)) return;
  inflight.add(row.id);
  try {
    const job: Job = JSON.parse(row.params);
    const offer = MODELS.find((m) => m.id === row.model_id)!.offers.find((o) => o.provider === row.provider)!;
    const r = await PROVIDERS[row.provider as Offer["provider"]].poll(row.provider_task, offer);
    if (r.status === "done") {
      const files: string[] = [];
      for (const [i, u] of r.urls.entries()) {
        try { files.push(await download(u, `${row.id}-${i}`)); } catch { /* keep remote url */ }
      }
      update(row.id, { status: "done", cost: row.est_cost, result_file: JSON.stringify(files), result_url: JSON.stringify(r.urls) });
    } else if (r.status === "failed") {
      update(row.id, { error: `${row.provider}: ${r.error}` });
      await submitNext(getJob(row.id)!);
    }
    void job;
  } catch (e) {
    console.error("refreshJob", row.id, e);
  } finally {
    inflight.delete(row.id);
  }
}

export async function listJobs(opts: { kind?: string; folderId?: number; limit?: number }) {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (opts.kind) { where.push("kind=?"); args.push(opts.kind); }
  if (opts.folderId) { where.push("folder_id=?"); args.push(opts.folderId); }
  const rows = db().prepare(`SELECT * FROM jobs ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC LIMIT ?`)
    .all(...args, opts.limit ?? 60) as JobRow[];
  const stale = rows.filter((r) => r.status === "running" && Date.now() - r.updated_at > 4000);
  await Promise.all(stale.map(refreshJob));
  return stale.length ? (db().prepare(`SELECT * FROM jobs ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC LIMIT ?`).all(...args, opts.limit ?? 60) as JobRow[]) : rows;
}

export function publicJob(r: JobRow) {
  const files: string[] = r.result_file ? JSON.parse(r.result_file) : [];
  const remote: string[] = r.result_url ? JSON.parse(r.result_url) : [];
  return {
    id: r.id, kind: r.kind, modelId: r.model_id, modelName: MODELS.find((m) => m.id === r.model_id)?.name ?? r.model_id,
    provider: r.provider, prompt: r.prompt, params: JSON.parse(r.params), status: r.status, error: r.error,
    cost: r.cost ?? r.est_cost, folderId: r.folder_id, createdAt: r.created_at,
    outputs: files.length ? files.map((f) => `/api/files/${f}`) : remote,
  };
}
