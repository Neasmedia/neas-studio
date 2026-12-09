import type { Provider } from "./types";

// kie.ai Market API: POST /api/v1/jobs/createTask, GET /api/v1/jobs/recordInfo?taskId=
// Model ids (offer.endpoint) and input fields per docs.kie.ai/market/... (they differ per model family).
const KEY = () => process.env.KIE_API_KEY;
const BASE = (process.env.KIE_BASE_URL || "https://api.kie.ai") + "/api/v1/jobs";
const headers = () => ({ Authorization: `Bearer ${KEY()}`, "Content-Type": "application/json" });

export const kie: Provider = {
  label: "kie.ai",
  isConfigured: () => !!KEY(),
  async submit(model, offer, job, callbackUrl) {
    const imgs = job.imageUrls ?? [];
    const input: Record<string, unknown> = { prompt: job.prompt };
    const ep = offer.endpoint;
    if (ep.startsWith("kling")) {
      // docs.kie.ai/market/kling/kling-3-0
      Object.assign(input, {
        duration: String(job.duration ?? 5), aspect_ratio: job.aspect && ["16:9", "9:16", "1:1"].includes(job.aspect) ? job.aspect : "16:9",
        mode: job.resolution === "1080p" ? "pro" : "std", sound: true, multi_shots: false,
      });
      if (imgs.length) input.image_urls = imgs.slice(0, 2);
    } else if (model.kind === "video") {
      // wan/3-0-video(-prime), bytedance/seedance-2-5
      const res = job.resolution ?? "720p";
      Object.assign(input, { duration: job.duration ?? 5, aspect_ratio: job.aspect ?? "adaptive", resolution: ep.startsWith("wan") ? res.toUpperCase() : res });
      if (job.videoUrls?.length) {
        input.reference_video_urls = job.videoUrls;
        if (imgs.length) input.reference_image_urls = imgs;
      } else if (imgs.length === 1) input.first_frame_url = imgs[0];
      else if (imgs.length) input.reference_image_urls = imgs;
    } else {
      if (job.aspect) input.aspect_ratio = job.aspect;
      if (imgs.length) input.image_urls = imgs;
    }
    const body = { model: ep, ...(callbackUrl ? { callBackUrl: callbackUrl } : {}), input };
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
