"use client";
import { useEffect, useRef, useState } from "react";
import { Catalog, Model, fromPrice } from "./lib";

export default function ModelPicker({ catalog, kind, value, onChange, up }: {
  catalog: Catalog; kind: "video" | "image"; value?: Model; onChange: (m: Model) => void; up?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const list = catalog.models.filter((m) => m.kind === kind);
  const ready = (m: Model) => m.offers.some((o) => catalog.providers[o.provider]?.configured);
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="input w-full text-left flex items-center justify-between gap-2">
        <span>
          <span className="block text-[11px] text-neutral-500">Modell</span>
          {value?.name ?? "Wählen…"}
        </span>
        <span className="text-xs text-neutral-500">{value && fromPrice(value)}</span>
      </button>
      {open && (
        <div className={`absolute z-30 left-0 w-full min-w-72 panel p-1 shadow-2xl max-h-96 overflow-y-auto ${up ? "bottom-full mb-2" : "top-full mt-2"}`}>
          {list.map((m) => (
            <button key={m.id} onClick={() => { onChange(m); setOpen(false); }}
              className={`w-full text-left rounded-lg px-3 py-2 text-sm hover:bg-[#1f1f2b] ${m.id === value?.id ? "bg-[#1f1f2b]" : ""}`}>
              <div className="flex items-center justify-between gap-2">
                <span className={ready(m) ? "" : "text-neutral-500"}>{m.name}</span>
                <span className="text-xs text-neutral-400">{fromPrice(m)}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-1">
                {m.offers.map((o) => (
                  <span key={o.provider} className={`chip ${catalog.providers[o.provider]?.configured ? "!text-emerald-300" : "opacity-50"}`}>
                    {catalog.providers[o.provider]?.label ?? o.provider}
                  </span>
                ))}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
