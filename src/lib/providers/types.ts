import type { Job, Model, Offer } from "../catalog";

export type PollResult =
  | { status: "running" }
  | { status: "done"; urls: string[] }
  | { status: "failed"; error: string };

export interface Provider {
  label: string;
  isConfigured(): boolean;
  /** Start the job, return the provider's task id. */
  submit(model: Model, offer: Offer, job: Job, callbackUrl?: string): Promise<string>;
  poll(taskId: string, offer: Offer): Promise<PollResult>;
}
