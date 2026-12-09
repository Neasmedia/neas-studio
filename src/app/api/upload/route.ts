import fs from "fs";
import path from "path";
import { nanoid } from "nanoid";
import { db, FILES_DIR } from "@/lib/server/db";
import { appUrl } from "@/lib/server/jobs";

const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/quicktime": "mov" };

// multipart: file, optional folderId, label
export async function POST(req: Request) {
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Keine Datei" }, { status: 400 });
  const ext = EXT[file.type];
  if (!ext) return Response.json({ error: "Nur JPG, PNG, WEBP, MP4, MOV" }, { status: 400 });
  if (file.size > 100 * 1024 * 1024) return Response.json({ error: "Max. 100 MB" }, { status: 400 });
  const name = `up-${nanoid(16)}.${ext}`;
  fs.writeFileSync(path.join(FILES_DIR, name), Buffer.from(await file.arrayBuffer()));
  const folderId = Number(form.get("folderId")) || null;
  if (folderId)
    db().prepare("INSERT INTO assets (folder_id,file,mime,label,created_at) VALUES (?,?,?,?,?)").run(folderId, name, file.type, String(form.get("label") || ""), Date.now());
  return Response.json({ file: name, path: `/api/files/${name}`, url: `${appUrl()}/api/files/${name}` });
}
