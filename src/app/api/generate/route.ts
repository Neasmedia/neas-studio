import { generate } from "@/lib/router";

export const maxDuration = 900;

export async function POST(req: Request) {
  try { return Response.json(await generate(await req.json())); }
  catch (e) { return Response.json({ error: (e as Error).message }, { status: 500 }); }
}
