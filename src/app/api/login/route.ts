import bcrypt from "bcryptjs";
import { db } from "@/lib/server/db";
import { createSession } from "@/lib/server/auth";

export async function POST(req: Request) {
  const { email, password } = await req.json();
  const u = db().prepare("SELECT * FROM users WHERE email=?").get(String(email || "").toLowerCase()) as
    | { id: number; email: string; name: string; role: string; password_hash: string } | undefined;
  if (!u || !bcrypt.compareSync(String(password || ""), u.password_hash))
    return Response.json({ error: "E-Mail oder Passwort falsch" }, { status: 401 });
  await createSession({ uid: u.id, email: u.email, name: u.name, role: u.role });
  return Response.json({ ok: true });
}
