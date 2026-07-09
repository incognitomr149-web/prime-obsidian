"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export type GalleryImage = {
  id: string;
  url: string;
  altText?: string | null;
};

export function ProductGallery({
  images,
  name,
}: {
  images: GalleryImage[];
  name: string;
}) {
  // If no images, show a placeholder gradient
  const list = images.length
    ? images
    : [{ id: "placeholder", url: "", altText: name }];
  const [activeIdx, setActiveIdx] = React.useState(0);

  const active = list[activeIdx] ?? list[0];

  return (
    <div className="space-y-3">
      {/* Main image */}
      <div className="glass-frost-light relative aspect-square overflow-hidden rounded-3xl">
        {active.url ? (
          <Image
            key={active.id}
            src={active.url}
            alt={active.altText || name}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover transition-opacity duration-500"
          />
        ) : (
          <div className="grid h-full place-items-center bg-gradient-to-br from-[var(--obs-plum)]/15 to-[var(--obs-blue)]/10">
            <span className="text-[10px] font-medium uppercase tracking-luxe text-muted-foreground">
              Image coming soon
            </span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--obs-deep)]/15 to-transparent" />
      </div>

      {/* Thumbnails (hidden if only one) */}
      {list.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-luxe">
          {list.map((img, i) => (
            <button
              key={img.id}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={cn(
                "relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition",
                i === activeIdx
                  ? "border-primary ring-2 ring-primary/20"
                  : "border-border hover:border-foreground/30",
              )}
              aria-label={`View image ${i + 1}`}
              aria-pressed={i === activeIdx}
            >
              {img.url ? (
                <Image
                  src={img.url}
                  alt={img.altText || `${name} thumbnail ${i + 1}`}
                  fill
                  sizes="80px"
                  className="object-cover"
                />
              ) : (
                <div className="grid h-full place-items-center bg-gradient-to-br from-[var(--obs-plum)]/15 to-[var(--obs-blue)]/10 text-[9px] uppercase tracking-luxe text-muted-foreground">
                  N/A
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
