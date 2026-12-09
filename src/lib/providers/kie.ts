import type { Provider } from "./types";

// kie.ai Market API: POST /api/v1/jobs/createTask, GET /api/v1/jobs/recordInfo?taskId=
// Model ids (offer.endpoint) must match docs.kie.ai/market/... ; image-to-video variants
// use the same id with "text-to-video" replaced by "image-to-video".
const KEY = () => process.env.KIE_API_KEY;
const BASE = (process.env.KIE_BASE_URL || "https://api.kie.ai") + "/api/v1/jobs";
const headers = () => ({ Authorization: `Bearer ${KEY()}`, "Content-Type": "application/json" });

export const kie: Provider = {
  label: "kie.ai",
  isConfigured: () => !!KEY(),
  async submit(model, offer, job, callbackUrl) {
    const i2v = model.kind === "video" && !!job.imageUrls?.length;
    const input: Record<string, unknown> = { prompt: job.prompt };
    if (job.duration) input.duration = String(job.duration);
    if (job.resolution) input.resolution = job.resolution;
    if (job.aspect) input.aspect_ratio = job.aspect;
    if (job.imageUrls?.length) input.image_urls = job.imageUrls;
    const body = {
      model: i2v ? offer.endpoint.replace("text-to-video", "image-to-video") : offer.endpoint,
      ...(callbackUrl ? { callBackUrl: callbackUrl } : {}),
      input,
    };
    const res = await fetch(`${BASE}/createTask`, { method: "POST", headers: headers(), body: JSON.stringify(body) });
    const d = await res.json();
    if (d.code !== 200) throw new Error(`kie ${d.code}: ${d.msg}`);
    return d.data.taskId as string;
  },
  async poll(taskId) {
    const d = await (await fetch(`${BASE}/recordInfo?taskId=${encodeURIComponent(taskId)}`, { headers: headers() })).json();
    if (d.code !== 200) return { status: "failed", error: `kie ${d.code}: ${d.msg}` };
    const { state, resultJson, failMsg } = d.data;
    if (state === "success") return { status: "done", urls: JSON.parse(resultJson || "{}").resultUrls ?? [] };
    if (state === "fail") return { status: "failed", error: failMsg || "Fehlgeschlagen" };
    return { status: "running" };
  },
};
