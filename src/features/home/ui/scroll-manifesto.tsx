"use client";

import {
  motion,
  MotionConfig,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { useRef } from "react";
import { cn } from "@/lib/utils";

export type ManifestoToken = Readonly<{
  text: string;
  accent?: boolean;
}>;

export type ManifestoStatement = Readonly<{
  id: string;
  tokens: readonly ManifestoToken[];
}>;

function ManifestoWord({
  token,
  progress,
  rangeStart,
  rangeEnd,
  reducedMotion,
}: {
  token: ManifestoToken;
  progress: MotionValue<number>;
  rangeStart: number;
  rangeEnd: number;
  reducedMotion: boolean;
}) {
  const opacity = useTransform(progress, [rangeStart, rangeEnd], [0.24, 1]);

  if (reducedMotion) {
    return (
      <span
        className={cn(
          "mr-[0.26em] inline-block",
          token.accent ? "text-primary" : "text-foreground",
        )}
      >
        {token.text}
      </span>
    );
  }

  return (
    <span className="relative mr-[0.26em] inline-block">
      <span aria-hidden="true" className="text-[#2E3440]">
        {token.text}
      </span>
      <motion.span
        style={{ opacity }}
        className={cn(
          "absolute inset-0",
          token.accent ? "text-primary" : "text-foreground",
        )}
      >
        {token.text}
      </motion.span>
    </span>
  );
}

export function ScrollManifesto({
  statements,
  tickerItems,
  ariaLabel,
}: {
  statements: readonly ManifestoStatement[];
  tickerItems: readonly string[];
  ariaLabel: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const prefersReducedMotion = Boolean(useReducedMotion());

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.84", "end 0.45"],
  });

  const totalWords = statements.reduce(
    (sum, item) => sum + item.tokens.length,
    0,
  );
  const statementOffsets: number[] = [];
  let runningOffset = 0;
  for (const statement of statements) {
    statementOffsets.push(runningOffset);
    runningOffset += statement.tokens.length;
  }

  return (
    <MotionConfig reducedMotion="user">
      <section
        aria-label={ariaLabel}
        data-slot="scroll-manifesto"
        className="border-t border-border bg-background"
      >
        <div
          ref={containerRef}
          className="mx-auto w-full max-w-7xl px-5 py-28 sm:px-8 sm:py-36 md:py-40"
        >
          <div className="max-w-5xl space-y-8 sm:space-y-10">
            {statements.map((statement, statementIdx) => {
              const baseOffset = statementOffsets[statementIdx] ?? 0;
              return (
                <p
                  key={statement.id}
                  className="font-display text-[clamp(1.75rem,4.2vw,3.5rem)] leading-[1.12] font-bold tracking-[-0.032em]"
                >
                  {statement.tokens.map((token, tokenIndex) => {
                    const globalIndex = baseOffset + tokenIndex;
                    const rangeStart = globalIndex / Math.max(totalWords, 1);
                    const rangeEnd = Math.min(
                      1,
                      (globalIndex + 1.4) / Math.max(totalWords, 1),
                    );
                    return (
                      <ManifestoWord
                        key={`${statement.id}-${tokenIndex}`}
                        token={token}
                        progress={scrollYProgress}
                        rangeStart={rangeStart}
                        rangeEnd={rangeEnd}
                        reducedMotion={prefersReducedMotion}
                      />
                    );
                  })}
                </p>
              );
            })}
          </div>
        </div>

        {/* Single hairline-bordered architectural ticker (pauses cleanly under reduced motion) */}
        <div
          data-slot="kinetic-ticker"
          className="overflow-hidden border-y border-border bg-surface/50 py-4"
        >
          {prefersReducedMotion ? (
            <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-5 font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
              {tickerItems.map((item) => (
                <span key={item} className="inline-flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-primary"
                  />
                  <span>{item}</span>
                </span>
              ))}
            </div>
          ) : (
            <div className="kinetic-ticker-track font-mono text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
              {[0, 1].map((pass) => (
                <div
                  key={pass}
                  aria-hidden={pass === 1 ? "true" : undefined}
                  className="flex shrink-0 items-center"
                >
                  {tickerItems.map((item) => (
                    <span
                      key={`${pass}-${item}`}
                      className="inline-flex items-center gap-6 pr-6 whitespace-nowrap"
                    >
                      <span>{item}</span>
                      <span
                        aria-hidden="true"
                        className="size-1.5 shrink-0 rounded-full bg-primary"
                      />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </MotionConfig>
  );
}
