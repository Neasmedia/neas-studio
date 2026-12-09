import { db } from "@/lib/server/db";

export function GET() {
  const rows = db().prepare(`SELECT f.*, (SELECT COUNT(*) FROM assets a WHERE a.folder_id=f.id) assets,
    (SELECT file FROM assets a WHERE a.folder_id=f.id AND mime LIKE 'image/%' ORDER BY id LIMIT 1) cover,
    (SELECT COUNT(*) FROM jobs j WHERE j.folder_id=f.id) jobs FROM folders f ORDER BY name COLLATE NOCASE`).all();
  return Response.json({ folders: rows });
}

export async function POST(req: Request) {
  const { name, notes } = await req.json();
  if (!name?.trim()) return Response.json({ error: "Name fehlt" }, { status: 400 });
  const r = db().prepare("INSERT INTO folders (name,notes,created_at) VALUES (?,?,?)").run(name.trim(), notes || "", Date.now());
  return Response.json({ id: r.lastInsertRowid });
}
