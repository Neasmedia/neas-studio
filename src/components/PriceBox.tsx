"use client";
import { useEffect, useState } from "react";
import { Catalog, Ranked, api, usd } from "./lib";
import type { Job } from "@/lib/catalog";

/** Live quote: all providers for this job, cheapest first. Reports the price that will be charged. */
export function useQuote(job: Partial<Job> | null) {
  const [offers, setOffers] = useState<Ranked[]>([]);
  const key = JSON.stringify(job);
  useEffect(() => {
    if (!job?.modelId) return;
    api<{ offers: Ranked[] }>("/api/quote", { method: "POST", json: job }).then((d) => setOffers(d.offers)).catch(() => setOffers([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const best = offers.find((o) => o.available);
  return { offers, best };
}

export default function PriceBox({ offers, catalog }: { offers: Ranked[]; catalog: Catalog }) {
  const best = offers.find((o) => o.available);
  if (!offers.length) return null;
  return (
    <div className="text-xs space-y-1">
      <p className="text-neutral-500">Anbieter-Routing (günstigster zuerst)</p>
      {offers.map((o) => (
        <div key={o.offer.provider} className={`flex justify-between rounded-md px-2 py-1 ${o === best ? "bg-accent/15 text-white" : o.available ? "text-neutral-300" : "text-neutral-600"}`}>
          <span>{o === best && "→ "}{catalog.providers[o.offer.provider]?.label ?? o.offer.provider}{!o.available && " · kein Key"}</span>
          <span>{usd(o.cost)}</span>
        </div>
      ))}
    </div>
  );
}
