// Model catalog + per-provider prices.
// Prices: USD, researched 2026-12-09 (see README). Update here when providers change prices.
// `endpoint` is the provider-specific model id; fill in from each provider's docs.

export type Kind = "video" | "image";
export type ProviderId = "replicate" | "fal" | "kie" | "runware" | "vertex" | "kling" | "reseller";

export interface Offer {
  provider: ProviderId;
  endpoint: string;
  // video: USD per second at 720p / 1080p. image: USD per image.
  price720?: number;
  price1080?: number;
  pricePerImage?: number;
  audioIncluded?: boolean;
}

export interface Model {
  id: string;
  name: string;
  kind: Kind;
  modes: ("text" | "image")[]; // text-to-X, image-to-X
  durations?: number[]; // seconds
  offers: Offer[];
}

export const MODELS: Model[] = [
  {
    id: "veo-3.1-lite", name: "Veo 3.1 Lite", kind: "video", modes: ["text", "image"], durations: [4, 6, 8],
    offers: [{ provider: "vertex", endpoint: "veo-3.1-lite", price720: 0.05, price1080: 0.08, audioIncluded: true }],
  },
  {
    id: "veo-3.1-fast", name: "Veo 3.1 Fast", kind: "video", modes: ["text", "image"], durations: [4, 6, 8],
    offers: [{ provider: "vertex", endpoint: "veo-3.1-fast", price720: 0.10, price1080: 0.12, audioIncluded: true }],
  },
  {
    id: "wan-3.0", name: "Wan 3.0", kind: "video", modes: ["text", "image"], durations: [5, 10],
    offers: [{ provider: "reseller", endpoint: "wan-3.0", price720: 0.07, price1080: 0.14, audioIncluded: true }],
  },
  {
    id: "kling-3.0", name: "Kling 3.0", kind: "video", modes: ["text", "image"], durations: [5, 10],
    offers: [
      { provider: "kling", endpoint: "kling-v3", price720: 0.084, price1080: 0.112 },
      { provider: "fal", endpoint: "fal-ai/kling-video/v3", price720: 0.153 },
    ],
  },
  {
    id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", kind: "video", modes: ["text", "image"], durations: [5, 10],
    offers: [
      { provider: "reseller", endpoint: "seedance-2.0-fast", price720: 0.084, price1080: 0.183, audioIncluded: true },
      { provider: "fal", endpoint: "fal-ai/bytedance/seedance/v2/fast", price720: 0.09 },
    ],
  },
  {
    id: "seedance-2.5", name: "Seedance 2.5", kind: "video", modes: ["text", "image"], durations: [5, 10],
    offers: [
      { provider: "reseller", endpoint: "seedance-2.5", price720: 0.195, price1080: 0.484, audioIncluded: true },
      { provider: "replicate", endpoint: "bytedance/seedance-2.5", price720: 0.231 },
      { provider: "runware", endpoint: "bytedance:seedance@2.5", price720: 0.233, price1080: 0.614 },
      { provider: "kie", endpoint: "seedance-2.5", price720: 0.315, price1080: 0.79 },
      { provider: "fal", endpoint: "fal-ai/bytedance/seedance/v2.5", price720: 0.473, price1080: 1.164 },
    ],
  },
  {
    id: "seedream-5-flash", name: "Seedream 5.0 Flash", kind: "image", modes: ["text", "image"],
    offers: [{ provider: "replicate", endpoint: "bytedance/seedream-5-flash", pricePerImage: 0.018 }],
  },
  {
    id: "nano-banana-2.1", name: "Nano Banana 2.1", kind: "image", modes: ["text", "image"],
    offers: [{ provider: "vertex", endpoint: "gemini-image-2.1", pricePerImage: 0.0336 }],
  },
  {
    id: "flux-3", name: "FLUX 3", kind: "image", modes: ["text", "image"],
    offers: [{ provider: "fal", endpoint: "fal-ai/flux-3", pricePerImage: 0.048 }],
  },
];

export interface Job {
  modelId: string;
  prompt: string;
  imageUrl?: string;
  duration?: number;
  resolution?: "720p" | "1080p";
}

export function offerCost(model: Model, offer: Offer, job: Job): number | null {
  if (model.kind === "image") return offer.pricePerImage ?? null;
  const perSec = job.resolution === "1080p" ? offer.price1080 : offer.price720;
  if (perSec == null) return null;
  return perSec * (job.duration ?? model.durations?.[0] ?? 5);
}
