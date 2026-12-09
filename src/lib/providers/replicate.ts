import type { Provider } from "./index";

const KEY = () => process.env.REPLICATE_API_TOKEN;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Replicate predictions API for official models: POST /v1/models/{owner}/{name}/predictions
export const replicate: Provider = {
  label: "Replicate",
  isConfigured: () => !!KEY(),
  async run(offer, job) {
    const headers = { Authorization: `Bearer ${KEY()}`, "Content-Type": "application/json" };
    const input: Record<string, unknown> = { prompt: job.prompt };
    if (job.imageUrl) input.image = job.imageUrl;
    if (job.duration) input.duration = job.duration;
    if (job.resolution) input.resolution = job.resolution;
    const res = await fetch(`https://api.replicate.com/v1/models/${offer.endpoint}/predictions`, {
      method: "POST", headers, body: JSON.stringify({ input }),
    });
    if (!res.ok) throw new Error(`submit ${res.status}: ${await res.text()}`);
    let p = await res.json();
    for (let i = 0; i < 180 && !["succeeded", "failed", "canceled"].includes(p.status); i++) {
      await sleep(5000);
      p = await (await fetch(p.urls.get, { headers })).json();
    }
    if (p.status !== "succeeded") throw new Error(p.error ?? p.status);
    const url = Array.isArray(p.output) ? p.output[0] : p.output;
    return { url };
  },
};
