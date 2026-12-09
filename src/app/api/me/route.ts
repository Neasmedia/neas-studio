import { getSession } from "@/lib/server/auth";
export async function GET() { return Response.json(await getSession()); }
