import type { Provider } from "./types";

const KEY = () => process.env.REPLICATE_API_TOKEN;
const headers = () => ({ Authorization: `Bearer ${KEY()}`, "Content-Type": "application/json" });

export const replicate: Provider = {
  label: "Replicate",
  isConfigured: () => !!KEY(),
  async submit(model, offer, job, callbackUrl) {
    const input: Record<string, unknown> = { prompt: job.prompt };
    if (job.imageUrls?.length) input[model.kind === "video" ? "image" : "image_input"] = model.kind === "video" ? job.imageUrls[0] : job.imageUrls;
    if (job.duration) input.duration = job.duration;
    if (job.resolution) input.resolution = job.resolution;
    if (job.aspect) input.aspect_ratio = job.aspect;
    if (model.kind === "image" && job.count) input.num_outputs = job.count;
    const res = await fetch(`https://api.replicate.com/v1/models/${offer.endpoint}/predictions`, {
      method: "POST", headers: headers(),
      body: JSON.stringify({ input, ...(callbackUrl ? { webhook: callbackUrl, webhook_events_filter: ["completed"] } : {}) }),
    });
    if (!res.ok) throw new Error(`replicate ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return (await res.json()).id as string;
  },
  async poll(taskId) {
    const p = await (await fetch(`https://api.replicate.com/v1/predictions/${taskId}`, { headers: headers() })).json();
    if (p.status === "succeeded") return { status: "done", urls: Array.isArray(p.output) ? p.output : [p.output] };
    if (p.status === "failed" || p.status === "canceled") return { status: "failed", error: p.error ?? p.status };
    return { status: "running" };
  },
};
