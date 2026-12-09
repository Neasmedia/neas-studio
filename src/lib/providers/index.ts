import type { Job, Offer, ProviderId } from "../catalog";
import { fal } from "./fal";
import { replicate } from "./replicate";

export interface GenResult { url: string }
export interface Provider {
  label: string;
  isConfigured(): boolean;
  run(offer: Offer, job: Job): Promise<GenResult>;
}

const notYet = (label: string, env: string): Provider => ({
  label,
  isConfigured: () => false, // adapter not implemented yet
  run: async () => { throw new Error(`${label}-Adapter noch nicht gebaut (${env})`); },
});

export const PROVIDERS: Record<ProviderId, Provider> = {
  fal,
  replicate,
  kie: notYet("Kie.ai", "KIE_API_KEY"),
  runware: notYet("Runware", "RUNWARE_API_KEY"),
  vertex: notYet("Google Vertex AI", "GOOGLE_APPLICATION_CREDENTIALS"),
  kling: notYet("Kling API", "KLING_API_KEY"),
  reseller: notYet("Günstiger Reseller", "RESELLER_API_KEY"),
};
