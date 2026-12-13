"use client";

import Image from "next/image";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { VISUAL_ASSETS, type VisualAssetId } from "@/lib/visual-assets";
import {
  TelemetryPreview,
  type TelemetryPreviewLabels,
} from "@/features/home/ui/telemetry-preview";
import { cn } from "@/lib/utils";

export type BentoPillarItem = Readonly<{
  index: string;
  eyebrow: string;
  title: string;
  description: string;
  metric: string;
  assetId: Extract<
    VisualAssetId,
    "bentoStrength" | "bentoConditioning" | "bentoBiometrics"
  >;
  alt: string;
}>;

function handleTilePointerMove(event: ReactPointerEvent<HTMLElement>) {
  const target = event.currentTarget;
  const rect = target.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;
  target.style.setProperty("--bento-x", `${x.toFixed(1)}px`);
  target.style.setProperty("--bento-y", `${y.toFixed(1)}px`);
}

export function BentoGrid({
  pillars,
  telemetryLabels,
}: {
  pillars: readonly BentoPillarItem[];
  telemetryLabels: TelemetryPreviewLabels;
}) {
  return (
    <div
      data-slot="home-bento-grid"
      className="grid gap-px overflow-hidden rounded-xl border border-border bg-border md:grid-cols-3"
    >
      {pillars.map((pillar) => {
        const asset = VISUAL_ASSETS[pillar.assetId];
        return (
          <article
            key={pillar.assetId}
            onPointerMove={handleTilePointerMove}
            style={{ "--bento-x": "50%", "--bento-y": "50%" } as CSSProperties}
            className={cn(
              "bento-matte-tile group flex min-h-80 flex-col justify-between overflow-hidden p-6 sm:p-7",
            )}
          >
            <div className="relative z-10 space-y-2">
              <p className="font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
                {pillar.index} / {pillar.eyebrow}
              </p>
              <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
                {pillar.title}
              </h3>
              <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
                {pillar.description}
              </p>
            </div>

            <div className="relative my-5 flex items-center justify-center">
              <Image
                src={asset.src}
                alt={pillar.alt}
                width={asset.width}
                height={asset.height}
                sizes="(max-width: 768px) 80vw, 28vw"
                className="h-44 w-44 object-contain transition-transform duration-(--motion-standard) group-hover:scale-[1.03] motion-reduce:transform-none sm:h-48 sm:w-48"
              />
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-border pt-3.5">
              <span className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {pillar.metric}
              </span>
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-primary/80"
              />
            </div>
          </article>
        );
      })}

      {/* Full-width matte Telemetry Playground tile */}
      <article
        onPointerMove={handleTilePointerMove}
        style={{ "--bento-x": "50%", "--bento-y": "50%" } as CSSProperties}
        className="bento-matte-tile p-6 sm:p-8 md:col-span-3"
      >
        <TelemetryPreview labels={telemetryLabels} />
      </article>
    </div>
  );
}
