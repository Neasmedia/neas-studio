import type { Provider, PollResult } from "./types";

// reAPI (reapi.ai): POST /v1/videos/generations | /v1/images/generations, GET /v1/tasks/{id}
// Docs: https://reapi.ai/docs/api/tasks , /docs/wan-3-0 , /docs/seedance-2-5 , /docs/seedream-5-5
const KEY = () => process.env.REAPI_API_KEY;
const BASE = () => (process.env.REAPI_BASE_URL || "https://api.reapi.ai/v1").replace(/\/$/, "");
const headers = () => ({ Authorization: `Bearer ${KEY()}`, "Content-Type": "application/json" });

// Seedream takes exact pixels instead of an aspect ratio (2K tier).
const IMAGE_SIZE: Record<string, string> = {
  "1:1": "2048x2048", "16:9": "2560x1440", "9:16": "1440x2560", "4:3": "2304x1728", "3:4": "1728x2304",
};

async function post(path: string, body: unknown) {
  const res = await fetch(`${BASE()}${path}`, { method: "POST", headers: headers(), body: JSON.stringify(body) });
  const d = await res.json().catch(() => ({}));
  if (!res.ok || !d.id) throw new Error(`reapi ${res.status}: ${d.error?.message ?? JSON.stringify(d).slice(0, 300)}`);
  return d.id as string;
}

export const reapi: Provider = {
  label: "reAPI",
  isConfigured: () => !!KEY(),
  async submit(model, offer, job) {
    if (model.kind === "video") {
      const body: Record<string, unknown> = {
        model: offer.endpoint,
        prompt: job.prompt,
        duration: job.duration ?? 5,
        resolution: job.resolution ?? "720p",
        size: job.aspect ?? "adaptive",
      };
      if (job.videoUrls?.length) {
        body.video_urls = job.videoUrls;
        // Seedance: a source video means "edit this clip" (person/object swap that keeps the rest of the shot).
        // reAPI requires duration -1 and size "adaptive" for edits.
        if (offer.endpoint.includes("seedance")) {
          body.omni_reference_task_type = "edit";
          body.duration = -1;
          body.size = "adaptive";
        }
        if (job.imageUrls?.length) body.image_with_roles = job.imageUrls.map((url) => ({ url, role: "reference_image" }));
      } else if (job.imageUrls?.length === 1) body.image_with_roles = [{ url: job.imageUrls[0], role: "first_frame" }];
      else if (job.imageUrls?.length) body.image_with_roles = job.imageUrls.map((url) => ({ url, role: "reference_image" }));
      return post("/videos/generations", body);
    }
    // Images: one image per request, so fire `count` requests and remember all ids.
    const body: Record<string, unknown> = { model: offer.endpoint, prompt: job.prompt, size: IMAGE_SIZE[job.aspect ?? "1:1"] ?? "2K" };
    if (job.imageUrls?.length) body.image = job.imageUrls;
    const ids = await Promise.all(Array.from({ length: job.count ?? 1 }, () => post("/images/generations", body)));
    return ids.join(",");
  },
  async poll(taskId): Promise<PollResult> {
    const urls: string[] = [];
    for (const id of taskId.split(",")) {
      const t = await (await fetch(`${BASE()}/tasks/${id}`, { headers: headers() })).json();
      if (t.status === "failed") return { status: "failed", error: t.error?.message ?? "Fehlgeschlagen" };
      if (t.status !== "completed") return { status: "running" };
      urls.push(...(t.output?.video_urls ?? t.output?.image_urls ?? []));
    }
    return urls.length ? { status: "done", urls } : { status: "failed", error: "Kein Ergebnis" };
  },
};
