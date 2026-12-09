import { requireSession } from "@/lib/server/auth";
import { createJob, listJobs, publicJob } from "@/lib/server/jobs";

export async function GET(req: Request) {
  const u = new URL(req.url);
  const rows = await listJobs({ kind: u.searchParams.get("kind") || undefined, folderId: Number(u.searchParams.get("folder")) || undefined, limit: Number(u.searchParams.get("limit")) || 60 });
  return Response.json({ jobs: rows.map(publicJob) });
}

export async function POST(req: Request) {
  const s = await requireSession();
  const { folderId, runs = 1, ...job } = await req.json();
  try {
    const n = Math.min(Math.max(1, Number(runs) || 1), 4);
    const out = [];
    for (let i = 0; i < n; i++) out.push(publicJob(await createJob(s.uid, job, folderId ?? null)));
    return Response.json({ jobs: out });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
