import bcrypt from "bcryptjs";
import { db } from "@/lib/server/db";
import { requireSession } from "@/lib/server/auth";

export async function GET() {
  return Response.json({ users: db().prepare("SELECT id,email,name,role,created_at FROM users ORDER BY id").all() });
}

export async function POST(req: Request) {
  const s = await requireSession();
  if (s.role !== "admin") return Response.json({ error: "Nur Admins" }, { status: 403 });
  const { email, name, password, role } = await req.json();
  if (!email || !name || !password || password.length < 8) return Response.json({ error: "E-Mail, Name und Passwort (min. 8 Zeichen) nötig" }, { status: 400 });
  try {
    db().prepare("INSERT INTO users (email,name,password_hash,role,created_at) VALUES (?,?,?,?,?)")
      .run(email.toLowerCase(), name, bcrypt.hashSync(password, 10), role === "admin" ? "admin" : "member", Date.now());
  } catch { return Response.json({ error: "E-Mail existiert schon" }, { status: 400 }); }
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const s = await requireSession();
  if (s.role !== "admin") return Response.json({ error: "Nur Admins" }, { status: 403 });
  const { id } = await req.json();
  if (id === s.uid) return Response.json({ error: "Du kannst dich nicht selbst löschen" }, { status: 400 });
  db().prepare("DELETE FROM users WHERE id=?").run(id);
  return Response.json({ ok: true });
}
