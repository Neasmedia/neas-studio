import { db } from "@/lib/server/db";
import { getJob, publicJob, refreshJob } from "@/lib/server/jobs";

export async function GET(_: Request, ctx: RouteContext<"/api/jobs/[id]">) {
  const { id } = await ctx.params;
  const row = getJob(id);
  if (!row) return Response.json({ error: "Nicht gefunden" }, { status: 404 });
  await refreshJob(row);
  return Response.json(publicJob(getJob(id)!));
}

export async function DELETE(_: Request, ctx: RouteContext<"/api/jobs/[id]">) {
  const { id } = await ctx.params;
  db().prepare("DELETE FROM jobs WHERE id=?").run(id);
  return Response.json({ ok: true });
}
