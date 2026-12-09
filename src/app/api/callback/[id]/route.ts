import { getJob, refreshJob } from "@/lib/server/jobs";

// Providers call this when a task finishes; we re-poll the provider instead of trusting the body.
export async function POST(_: Request, ctx: RouteContext<"/api/callback/[id]">) {
  const { id } = await ctx.params;
  const row = getJob(id);
  if (row) await refreshJob({ ...row, updated_at: 0 });
  return Response.json({ ok: true });
}
