import { MODELS, ASPECTS } from "@/lib/catalog";
import { PROVIDERS } from "@/lib/providers";

export function GET() {
  const providers = Object.fromEntries(Object.entries(PROVIDERS).map(([k, p]) => [k, { label: p.label, configured: p.isConfigured() }]));
  return Response.json({ models: MODELS, providers, aspects: ASPECTS });
}
