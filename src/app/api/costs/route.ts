import { db } from "@/lib/server/db";
import { MODELS } from "@/lib/catalog";

export function GET(req: Request) {
  const days = Number(new URL(req.url).searchParams.get("days")) || 30;
  const since = Date.now() - days * 86400000;
  const q = (sql: string) => db().prepare(sql).all(since);
  const name = (id: string) => MODELS.find((m) => m.id === id)?.name ?? id;
  return Response.json({
    total: q("SELECT COALESCE(SUM(cost),0) usd, COUNT(*) n FROM jobs WHERE status='done' AND created_at>=?")[0],
    byDay: q("SELECT date(created_at/1000,'unixepoch') day, SUM(cost) usd, COUNT(*) n FROM jobs WHERE status='done' AND created_at>=? GROUP BY day ORDER BY day"),
    byModel: (q("SELECT model_id, SUM(cost) usd, COUNT(*) n FROM jobs WHERE status='done' AND created_at>=? GROUP BY model_id ORDER BY usd DESC") as { model_id: string }[]).map((r) => ({ ...r, name: name(r.model_id) })),
    byProvider: q("SELECT provider, SUM(cost) usd, COUNT(*) n FROM jobs WHERE status='done' AND created_at>=? GROUP BY provider ORDER BY usd DESC"),
    byFolder: q("SELECT COALESCE(f.name,'Ohne Mappe') name, SUM(j.cost) usd, COUNT(*) n FROM jobs j LEFT JOIN folders f ON f.id=j.folder_id WHERE j.status='done' AND j.created_at>=? GROUP BY j.folder_id ORDER BY usd DESC"),
    byUser: q("SELECT COALESCE(u.name,'?') name, SUM(j.cost) usd, COUNT(*) n FROM jobs j LEFT JOIN users u ON u.id=j.user_id WHERE j.status='done' AND j.created_at>=? GROUP BY j.user_id ORDER BY usd DESC"),
    failed: q("SELECT COUNT(*) n FROM jobs WHERE status='failed' AND created_at>=?")[0],
  });
}
