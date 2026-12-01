"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Gallery({
  images,
  alt,
  demoLabel,
}: {
  images: string[];
  alt: string;
  demoLabel?: string;
}) {
  const [active, setActive] = useState(0);
  if (!images.length) {
    return <div className="aspect-[4/3] w-full rounded-2xl bg-canvas" aria-hidden="true" />;
  }
  const current = images[Math.min(active, images.length - 1)];

  return (
    <div>
      <div className="group relative overflow-hidden rounded-2xl border border-line bg-canvas">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/api/images/${current}`}
          alt={`${alt} — ${active + 1}`}
          className="aspect-[4/3] w-full object-cover"
          loading="eager"
        />
        {demoLabel ? (
          <span className="absolute left-3 top-3 rounded-full bg-ink/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur">
            {demoLabel}
          </span>
        ) : null}
        {images.length > 1 ? (
          <>
            <button
              type="button"
              onClick={() => setActive((active - 1 + images.length) % images.length)}
              className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-sm backdrop-blur transition hover:bg-surface"
              aria-label="Previous photo"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActive((active + 1) % images.length)}
              className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-sm backdrop-blur transition hover:bg-surface"
              aria-label="Next photo"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className="mt-2.5 grid grid-cols-5 gap-2">
          {images.map((image, index) => (
            <button
              key={image}
              type="button"
              onClick={() => setActive(index)}
              className={cn(
                "overflow-hidden rounded-lg border-2 transition",
                index === active ? "border-brand" : "border-transparent opacity-80 hover:opacity-100",
              )}
              aria-label={`Photo ${index + 1}`}
              aria-pressed={index === active}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/images/${image}`} alt="" loading="lazy" className="aspect-square w-full object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
