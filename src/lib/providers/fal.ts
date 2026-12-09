import type { Provider } from "./index";

const KEY = () => process.env.FAL_KEY;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// fal.ai queue API: submit, poll status, fetch result.
export const fal: Provider = {
  label: "fal.ai",
  isConfigured: () => !!KEY(),
  async run(offer, job) {
    const headers = { Authorization: `Key ${KEY()}`, "Content-Type": "application/json" };
    const input: Record<string, unknown> = { prompt: job.prompt };
    if (job.imageUrl) input.image_url = job.imageUrl;
    if (job.duration) input.duration = String(job.duration);
    if (job.resolution) input.resolution = job.resolution;
    const sub = await fetch(`https://queue.fal.run/${offer.endpoint}`, { method: "POST", headers, body: JSON.stringify(input) });
    if (!sub.ok) throw new Error(`submit ${sub.status}: ${await sub.text()}`);
    const { status_url, response_url } = await sub.json();
    for (let i = 0; i < 180; i++) {
      await sleep(5000);
      const s = await (await fetch(status_url, { headers })).json();
      if (s.status === "COMPLETED") break;
      if (s.status === "FAILED" || s.error) throw new Error(JSON.stringify(s.error ?? s));
    }
    const out = await (await fetch(response_url, { headers })).json();
    const url = out.video?.url ?? out.images?.[0]?.url;
    if (!url) throw new Error("Kein Ergebnis-URL");
    return { url };
  },
};
