import { rankOffers } from "@/lib/router";

export async function POST(req: Request) {
  try { return Response.json({ offers: rankOffers(await req.json()) }); }
  catch (e) { return Response.json({ error: (e as Error).message }, { status: 400 }); }
}
