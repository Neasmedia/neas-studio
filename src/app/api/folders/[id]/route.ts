import { db } from "@/lib/server/db";

export async function GET(_: Request, ctx: RouteContext<"/api/folders/[id]">) {
  const id = Number((await ctx.params).id);
  const folder = db().prepare("SELECT * FROM folders WHERE id=?").get(id);
  if (!folder) return Response.json({ error: "Nicht gefunden" }, { status: 404 });
  const assets = db().prepare("SELECT * FROM assets WHERE folder_id=? ORDER BY id").all(id);
  return Response.json({ folder, assets });
}

export async function PATCH(req: Request, ctx: RouteContext<"/api/folders/[id]">) {
  const id = Number((await ctx.params).id);
  const { name, notes, removeAsset } = await req.json();
  if (removeAsset) db().prepare("DELETE FROM assets WHERE id=? AND folder_id=?").run(removeAsset, id);
  if (name != null || notes != null)
    db().prepare("UPDATE folders SET name=COALESCE(?,name), notes=COALESCE(?,notes) WHERE id=?").run(name ?? null, notes ?? null, id);
  return Response.json({ ok: true });
}

export async function DELETE(_: Request, ctx: RouteContext<"/api/folders/[id]">) {
  const id = Number((await ctx.params).id);
  db().prepare("UPDATE jobs SET folder_id=NULL WHERE folder_id=?").run(id);
  db().prepare("DELETE FROM folders WHERE id=?").run(id);
  return Response.json({ ok: true });
}
