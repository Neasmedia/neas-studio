import type { ProviderId } from "../catalog";
import type { Provider } from "./types";
import { fal } from "./fal";
import { kie } from "./kie";
import { replicate } from "./replicate";
import { reapi } from "./reapi";

export type { Provider } from "./types";

// Adapter still to be built (needs the provider's API docs / account).
const notYet = (label: string): Provider => ({
  label,
  isConfigured: () => false,
  submit: async () => { throw new Error(`${label}-Adapter noch nicht gebaut`); },
  poll: async () => ({ status: "failed", error: "nicht gebaut" }),
});

export const PROVIDERS: Record<ProviderId, Provider> = {
  fal,
  kie,
  replicate,
  reapi,
  runware: notYet("Runware"),
  vertex: notYet("Google Vertex AI"),
  kling: notYet("Kling API"),
  wavespeed: notYet("WaveSpeedAI"),
  videorouter: notYet("VideoRouter"),
  whatstoken: notYet("WhatsToken"),
};
