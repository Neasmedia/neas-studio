import { MODELS, Job, Offer, offerCost } from "./catalog";
import { PROVIDERS } from "./providers";

export interface RankedOffer { offer: Offer; cost: number; available: boolean }

// All offers for a job, cheapest first. "available" = provider has an API key configured.
export function rankOffers(job: Job): RankedOffer[] {
  const model = MODELS.find((m) => m.id === job.modelId);
  if (!model) throw new Error(`Unknown model ${job.modelId}`);
  return model.offers
    .map((offer) => ({ offer, cost: offerCost(model, offer, job), available: !!PROVIDERS[offer.provider]?.isConfigured() }))
    .filter((r): r is RankedOffer => r.cost != null)
    .sort((a, b) => a.cost - b.cost);
}

// Try the cheapest configured provider; on failure fall back to the next one.
export async function generate(job: Job) {
  const ranked = rankOffers(job).filter((r) => r.available);
  if (!ranked.length) throw new Error("Kein Anbieter für dieses Modell konfiguriert (API-Key fehlt).");
  const errors: string[] = [];
  for (const r of ranked) {
    try {
      const result = await PROVIDERS[r.offer.provider].run(r.offer, job);
      return { ...result, provider: r.offer.provider, cost: r.cost };
    } catch (e) {
      errors.push(`${r.offer.provider}: ${(e as Error).message}`);
    }
  }
  throw new Error("Alle Anbieter fehlgeschlagen: " + errors.join(" | "));
}
