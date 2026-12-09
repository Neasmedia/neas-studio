import fs from "fs";
import path from "path";
import { FILES_DIR } from "@/lib/server/db";

const TYPES: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime" };

// Public on purpose: providers must be able to fetch reference images. Names are unguessable.
export async function GET(req: Request, ctx: RouteContext<"/api/files/[name]">) {
  const { name } = await ctx.params;
  if (!/^[\w-]+\.(jpg|png|webp|mp4|mov)$/.test(name)) return new Response("Bad name", { status: 400 });
  const p = path.join(FILES_DIR, name);
  if (!fs.existsSync(p)) return new Response("Not found", { status: 404 });
  const size = fs.statSync(p).size;
  const type = TYPES[name.split(".").pop()!];
  const range = req.headers.get("range");
  if (range) {
    const [s, e] = range.replace("bytes=", "").split("-");
    const start = Number(s), end = e ? Number(e) : size - 1;
    const stream = fs.createReadStream(p, { start, end }) as unknown as ReadableStream;
    return new Response(stream, { status: 206, headers: { "Content-Type": type, "Content-Range": `bytes ${start}-${end}/${size}`, "Accept-Ranges": "bytes", "Content-Length": String(end - start + 1) } });
  }
  const download = new URL(req.url).searchParams.has("download");
  return new Response(fs.readFileSync(p), {
    headers: { "Content-Type": type, "Content-Length": String(size), "Accept-Ranges": "bytes", "Cache-Control": "public, max-age=31536000, immutable", ...(download ? { "Content-Disposition": `attachment; filename="${name}"` } : {}) },
  });
}
