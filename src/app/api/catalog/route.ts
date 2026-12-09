import { MODELS } from "@/lib/catalog";
import { PROVIDERS } from "@/lib/providers";

export function GET() {
  const configured = Object.fromEntries(Object.entries(PROVIDERS).map(([k, p]) => [k, p.isConfigured()]));
  return Response.json({ models: MODELS, configured });
}
