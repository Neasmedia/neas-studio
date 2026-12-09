// Model catalog + per-provider prices.
// Prices: USD, researched 2026-12-09 (see README). Update here when providers change prices.
// `endpoint` is the provider-specific model id; fill in from each provider's docs.

export type Kind = "video" | "image";
export type ProviderId = "replicate" | "fal" | "kie" | "runware" | "vertex" | "kling" | "reapi" | "wavespeed" | "videorouter" | "whatstoken";

export interface Offer {
  provider: ProviderId;
  endpoint: string;
  // video: USD per second at 720p / 1080p. image: USD per image.
  price480?: number;
  price720?: number;
  price1080?: number;
  pricePerImage?: number;
  audioIncluded?: boolean;
  remix?: boolean; // accepts a source video + reference images (video remix)
}

export interface Model {
  id: string;
  name: string;
  kind: Kind;
  modes: ("text" | "image")[]; // text-to-X, image-to-X
  durations?: number[]; // seconds
  offers: Offer[];
}

// Rates marked (ref) are the provider costs the reference studio uses internally (Dec 2026).
// Token-billed providers: USD/s = tokensPerSec[res] * USD-per-million / 1e6 (480p 9720, 720p 21600, 1080p 48600 tok/s).
const tok = (usdPerM: number, res: number) => +((res * usdPerM) / 1e6).toFixed(4);

export const MODELS: Model[] = [
  {
    id: "wan-3.0", name: "Wan 3.0", kind: "video", modes: ["text", "image"], durations: [5, 10, 15],
    offers: [
      { provider: "reapi", endpoint: "wan3.0-video", remix: true, price480: 0.0263, price720: 0.0504, price1080: 0.1019, audioIncluded: true }, // (ref)
      { provider: "kie", endpoint: "wan/3-0-video", remix: true, price480: 0.04, price720: 0.08, price1080: 0.16 }, // (ref)
      { provider: "wavespeed", endpoint: "wan-3.0", price720: 0.10, price1080: 0.20 }, // (ref)
      { provider: "fal", endpoint: "alibaba/wan-3.0/text-to-video", price480: 0.05, price720: 0.10, price1080: 0.20 },
    ],
  },
  {
    id: "wan-3.0-prime", name: "Wan 3.0 Prime", kind: "video", modes: ["text", "image"], durations: [5, 10, 15],
    offers: [
      { provider: "reapi", endpoint: "wan3.0-video-prime", remix: true, price720: 0.0798, price1080: 0.1596 }, // (ref)
      { provider: "kie", endpoint: "wan/3-0-video-prime", remix: true, price720: 0.1224, price1080: 0.2448 }, // (ref)
      { provider: "wavespeed", endpoint: "wan-3.0-prime", price720: 0.15, price1080: 0.30 }, // (ref)
      { provider: "fal", endpoint: "alibaba/wan-3.0-prime/text-to-video", price720: 0.15, price1080: 0.30 }, // price assumed = wavespeed, verify
    ],
  },
  {
    id: "veo-3.1-lite", name: "Veo 3.1 Lite", kind: "video", modes: ["text", "image"], durations: [4, 6, 8],
    offers: [{ provider: "vertex", endpoint: "veo-3.1-lite", price720: 0.05, price1080: 0.08, audioIncluded: true }],
  },
  {
    id: "veo-3.1-fast", name: "Veo 3.1 Fast", kind: "video", modes: ["text", "image"], durations: [4, 6, 8],
    offers: [{ provider: "vertex", endpoint: "veo-3.1-fast", price720: 0.10, price1080: 0.12, audioIncluded: true }],
  },
  {
    id: "kling-3.0", name: "Kling 3.0", kind: "video", modes: ["text", "image"], durations: [5, 10],
    offers: [
      { provider: "kling", endpoint: "kling-v3", price720: 0.084, price1080: 0.112 },
      { provider: "kie", endpoint: "kling-3.0/video", price720: 0.126 },
      { provider: "fal", endpoint: "fal-ai/kling-video/v3", price720: 0.153 },
    ],
  },
  {
    id: "seedance-2.5-flash", name: "Seedance 2.5 Flash", kind: "video", modes: ["text", "image"], durations: [5, 10, 15],
    offers: [{ provider: "videorouter", endpoint: "seedance-2.5-flash", price720: 0.168 }], // (ref) 0.1361 * 1.234
  },
  {
    id: "seedance-2.5", name: "Seedance 2.5", kind: "video", modes: ["text", "image"], durations: [5, 10, 15],
    offers: [
      { provider: "whatstoken", endpoint: "seedance-2.5-economy", price720: tok(7.383, 21600), price1080: tok(8.073, 48600), audioIncluded: true }, // (ref) ~$1.59/10s
      { provider: "reapi", endpoint: "doubao-seedance-2.5-eco", remix: true, price720: 0.201, price1080: 0.347 },
      { provider: "videorouter", endpoint: "seedance-2.5", price720: 0.2225, price1080: 0.547 }, // (ref)
      { provider: "replicate", endpoint: "bytedance/seedance-2.5", price720: 0.231 },
      { provider: "runware", endpoint: "bytedance:seedance@2.5", price720: 0.233, price1080: 0.614 },
      { provider: "kie", endpoint: "bytedance/seedance-2-5", remix: true, price720: 0.315, price1080: 0.79 },
      { provider: "fal", endpoint: "fal-ai/bytedance/seedance/v2.5", price720: 0.473, price1080: 1.164 },
    ],
  },
  {
    id: "seedance-2.0-fast", name: "Seedance 2.0 Fast", kind: "video", modes: ["text", "image"], durations: [5, 10],
    offers: [{ provider: "fal", endpoint: "fal-ai/bytedance/seedance/v2/fast", price720: 0.09 }],
  },
  {
    id: "seedream-5-flash", name: "Seedream 5.0 Flash", kind: "image", modes: ["text", "image"],
    offers: [{ provider: "replicate", endpoint: "bytedance/seedream-5-flash", pricePerImage: 0.018 }],
  },
  {
    id: "seedream-5.5", name: "Seedream 5.5", kind: "image", modes: ["text", "image"],
    offers: [
      { provider: "reapi", endpoint: "doubao-seedream-5-5", pricePerImage: 0.04 }, // estimate, reAPI prices live on its model page
      { provider: "fal", endpoint: "fal-ai/bytedance/seedream/v5.5", pricePerImage: 0.043 }, // ref UI shows $0.043 @2K
    ],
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

export const ASPECTS = ["16:9", "9:16", "1:1", "4:3", "3:4"] as const;

export interface Job {
  modelId: string;
  prompt: string;
  imageUrls?: string[]; // start frame / references (public URLs)
  duration?: number;
  resolution?: "480p" | "720p" | "1080p";
  aspect?: (typeof ASPECTS)[number];
  count?: number; // images per run
  videoUrls?: string[]; // remix: source video (public URL)
  refSeconds?: number; // remix: length of the source video, billed on top
}

export const isRemixModel = (m: Model) => m.offers.some((o) => o.remix);

export function offerCost(model: Model, offer: Offer, job: Job): number | null {
  if (model.kind === "image") return offer.pricePerImage != null ? offer.pricePerImage * (job.count ?? 1) : null;
  const perSec = job.resolution === "1080p" ? offer.price1080 : job.resolution === "480p" ? offer.price480 ?? (offer.price720 != null ? offer.price720 / 2 : undefined) : offer.price720;
  if (perSec == null) return null;
  if (job.videoUrls?.length && !offer.remix) return null; // provider can't take a source video
  return perSec * ((job.duration ?? model.durations?.[0] ?? 5) + (job.videoUrls?.length ? job.refSeconds ?? 0 : 0));
}
