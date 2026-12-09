import type { Provider } from "./types";

const KEY = () => process.env.FAL_KEY;
const headers = () => ({ Authorization: `Key ${KEY()}`, "Content-Type": "application/json" });

// fal.ai queue API. Task id stored as "<endpoint>|<request_id>".
export const fal: Provider = {
  label: "fal.ai",
  isConfigured: () => !!KEY(),
  async submit(model, offer, job, callbackUrl) {
    const input: Record<string, unknown> = { prompt: job.prompt };
    if (job.imageUrls?.length) {
      if (model.kind === "video") input.image_url = job.imageUrls[0];
      else input.image_urls = job.imageUrls;
    }
    if (job.duration) input.duration = String(job.duration);
    if (job.resolution) input.resolution = job.resolution;
    if (job.aspect) input.aspect_ratio = job.aspect;
    if (model.kind === "image") input.num_images = job.count ?? 1;
    const url = `https://queue.fal.run/${offer.endpoint}${callbackUrl ? `?fal_webhook=${encodeURIComponent(callbackUrl)}` : ""}`;
    const res = await fetch(url, { method: "POST", headers: headers(), body: JSON.stringify(input) });
    if (!res.ok) throw new Error(`fal ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const { request_id } = await res.json();
    return `${offer.endpoint}|${request_id}`;
  },
  async poll(taskId) {
    const [endpoint, id] = taskId.split("|");
    const base = `https://queue.fal.run/${endpoint.split("/").slice(0, 2).join("/")}/requests/${id}`;
    const s = await (await fetch(`${base}/status`, { headers: headers() })).json();
    if (s.status !== "COMPLETED") return { status: "running" };
    const res = await fetch(base, { headers: headers() });
    const out = await res.json();
    if (!res.ok) return { status: "failed", error: JSON.stringify(out).slice(0, 300) };
    const urls: string[] = out.video?.url ? [out.video.url] : (out.images ?? []).map((i: { url: string }) => i.url);
    return urls.length ? { status: "done", urls } : { status: "failed", error: "Kein Ergebnis" };
  },
};
