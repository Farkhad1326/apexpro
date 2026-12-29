"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Lock } from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  BILLING_CADENCES,
  DEFAULT_BILLING_CADENCE,
  DEFAULT_PRICING_TIER_ID,
  formatUsdAmount,
  PRICING_MODULE_IDS,
  PRICING_MODULE_MAP,
  PRICING_MODULES,
  PRICING_TIER_IDS,
  PRICING_TIERS,
  resolveModuleAccess,
  resolveTierPricing,
  type BillingCadence,
  type PricingModuleId,
  type PricingTierId,
} from "@/features/home/sections/pricing/pricing-data";
import { PricingWebGLCanvas } from "@/features/home/sections/pricing/pricing-webgl-canvas";
import { cn } from "@/lib/utils";

export type PricingTierCopy = Readonly<{
  title: string;
  tag: string;
  priceLabel: string;
  cta: string;
}>;

export type PricingModuleCopy = Readonly<{
  shortLabel: string;
  fullName: string;
  spec: string;
}>;

export type PricingStageLabels = Readonly<{
  chapterIndex: string;
  heading: string;
  billingGroupLabel: string;
  billing: Readonly<{
    monthly: string;
    annual: string;
    annualBadge: string;
  }>;
  tiersTablistLabel: string;
  modulesGroupLabel: string;
  canvasAriaLabel: string;
  perMonthSuffix: string;
  perYearSuffix: string;
  microNote: string;
  depthLabels: Readonly<{
    w04: string;
    w16: string;
    w52: string;
  }>;
  statusBadges: Readonly<{
    active: string;
    baseline: string;
    unlocksInAthlete: string;
    nextPhaseCoach: string;
    pinnedHint: string;
  }>;
  tiers: Readonly<Record<PricingTierId, PricingTierCopy>>;
  modules: Readonly<Record<PricingModuleId, PricingModuleCopy>>;
}>;

export type PricingStageClientProps = Readonly<{
  labels: PricingStageLabels;
  ctaSlots: Readonly<Record<PricingTierId, ReactNode>>;
  defaultTierId?: PricingTierId;
  defaultCadence?: BillingCadence;
}>;

const HOVER_RETURN_GRACE_MS = 260;

/**
 * Top-to-Bottom Swiss Command Rail + Full-Width Borderless 3D GPU Particle
 * Morph Stage for Section 07 ("System Access / Pricing").
 *
 * Breaks the left-right split rhythm of Sections 03–06 with 4 razor-aligned
 * vertical bands on pure `#090A0C`:
 * - Row 1: Open-Void Header (`07` + `SYSTEM ACCESS.`) & Leica cadence toggle
 * - Row 2: Horizontal Tier Command Rail + live tabular price + single `#C8FF00` CTA
 * - Row 3: Interactive 5-Module Calibration Strip (hover/focus/pin 3D morphs)
 * - Row 4: Full-Width Borderless WebGL2 3D Particle & Morph Stage
 */
export function PricingStageClient({
  labels,
  ctaSlots,
  defaultTierId = DEFAULT_PRICING_TIER_ID,
  defaultCadence = DEFAULT_BILLING_CADENCE,
}: PricingStageClientProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());

  const [tierId, setTierId] = useState<PricingTierId>(defaultTierId);
  const [cadence, setCadence] = useState<BillingCadence>(defaultCadence);
  const [hoveredModuleId, setHoveredModuleId] =
    useState<PricingModuleId | null>(null);
  const [pinnedModuleId, setPinnedModuleId] = useState<PricingModuleId | null>(
    null,
  );
  const [shockwaveNonce, setShockwaveNonce] = useState(0);

  const graceTimerRef = useRef<number | null>(null);
  const cadenceRefs = useRef<
    Partial<Record<BillingCadence, HTMLButtonElement | null>>
  >({});
  const tierRefs = useRef<
    Partial<Record<PricingTierId, HTMLButtonElement | null>>
  >({});
  const moduleRefs = useRef<
    Partial<Record<PricingModuleId, HTMLButtonElement | null>>
  >({});

  const clearGraceTimer = useCallback(() => {
    if (graceTimerRef.current !== null) {
      window.clearTimeout(graceTimerRef.current);
      graceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearGraceTimer();
    };
  }, [clearGraceTimer]);

  // Escape key returns immediately to the resting 5-Peak Capacity Field
  useEffect(() => {
    const handleGlobalKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        clearGraceTimer();
        setPinnedModuleId(null);
        setHoveredModuleId(null);
      }
    };
    window.addEventListener("keydown", handleGlobalKey);
    return () => window.removeEventListener("keydown", handleGlobalKey);
  }, [clearGraceTimer]);

  const activeModuleId = hoveredModuleId ?? pinnedModuleId;
  const activeModuleSpec = activeModuleId
    ? PRICING_MODULE_MAP[activeModuleId]
    : null;
  const activeModuleAccess = activeModuleId
    ? resolveModuleAccess(tierId, activeModuleId)
    : null;
  const resolvedPrice = resolveTierPricing(tierId, cadence);

  const handleSelectCadence = useCallback(
    (next: BillingCadence) => {
      if (next === cadence) return;
      setCadence(next);
      setShockwaveNonce((prev) => prev + 1);
    },
    [cadence],
  );

  const handleCadenceKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
      if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        const nextIdx =
          (currentIdx + (event.key === "ArrowRight" ? 1 : -1) + 2) % 2;
        const nextCadence = BILLING_CADENCES[nextIdx];
        if (nextCadence) {
          handleSelectCadence(nextCadence);
          cadenceRefs.current[nextCadence]?.focus();
        }
      }
    },
    [handleSelectCadence],
  );

  const handleTierKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
      let nextIdx: number | null = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") {
        nextIdx = (currentIdx + 1) % PRICING_TIER_IDS.length;
      } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
        nextIdx =
          (currentIdx - 1 + PRICING_TIER_IDS.length) % PRICING_TIER_IDS.length;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = PRICING_TIER_IDS.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        const nextTier = PRICING_TIER_IDS[nextIdx];
        if (nextTier) {
          setTierId(nextTier);
          tierRefs.current[nextTier]?.focus();
        }
      }
    },
    [],
  );

  const handleModulePointerEnter = useCallback(
    (moduleId: PricingModuleId, pointerType: string) => {
      if (pointerType === "touch") return;
      clearGraceTimer();
      setHoveredModuleId(moduleId);
    },
    [clearGraceTimer],
  );

  const handleStripPointerLeave = useCallback(
    (pointerType: string) => {
      if (pointerType === "touch") return;
      clearGraceTimer();
      graceTimerRef.current = window.setTimeout(() => {
        setHoveredModuleId(null);
        graceTimerRef.current = null;
      }, HOVER_RETURN_GRACE_MS);
    },
    [clearGraceTimer],
  );

  const handleModuleFocus = useCallback(
    (moduleId: PricingModuleId) => {
      clearGraceTimer();
      setHoveredModuleId(moduleId);
    },
    [clearGraceTimer],
  );

  const handleStripBlur = useCallback(
    (event: React.FocusEvent<HTMLDivElement>) => {
      const nextTarget = event.relatedTarget as Node | null;
      if (!event.currentTarget.contains(nextTarget)) {
        clearGraceTimer();
        setHoveredModuleId(null);
      }
    },
    [clearGraceTimer],
  );

  const handleModuleClick = useCallback(
    (moduleId: PricingModuleId) => {
      clearGraceTimer();
      setPinnedModuleId((prev) => {
        if (prev === moduleId) {
          setHoveredModuleId(null);
          return null;
        }
        return moduleId;
      });
    },
    [clearGraceTimer],
  );

  const handleModuleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>, currentIdx: number) => {
      let nextIdx: number | null = null;
      if (event.key === "ArrowRight") {
        nextIdx = (currentIdx + 1) % PRICING_MODULE_IDS.length;
      } else if (event.key === "ArrowLeft") {
        nextIdx =
          (currentIdx - 1 + PRICING_MODULE_IDS.length) %
          PRICING_MODULE_IDS.length;
      } else if (event.key === "Home") {
        nextIdx = 0;
      } else if (event.key === "End") {
        nextIdx = PRICING_MODULE_IDS.length - 1;
      }

      if (nextIdx !== null) {
        event.preventDefault();
        const nextModule = PRICING_MODULE_IDS[nextIdx];
        if (nextModule) {
          moduleRefs.current[nextModule]?.focus();
        }
      }
    },
    [],
  );

  const resolveStatusBadgeText = (): string => {
    if (!activeModuleSpec || !activeModuleAccess) return "";
    if (activeModuleAccess === "full") {
      return `${labels.statusBadges.active} · ${labels.modules[activeModuleSpec.id].fullName}`;
    }
    if (activeModuleAccess === "baseline") {
      return `${labels.statusBadges.baseline} · ${labels.modules[activeModuleSpec.id].fullName}`;
    }
    return activeModuleSpec.requiredTierId === "coach"
      ? labels.statusBadges.nextPhaseCoach
      : labels.statusBadges.unlocksInAthlete;
  };

  const priceKey = `${tierId}-${cadence}`;

  return (
    <div
      data-slot="pricing-command-stage"
      data-active-tier={tierId}
      data-billing-cadence={cadence}
      data-active-module={activeModuleId ?? "resting"}
      className="relative mx-auto flex w-full max-w-[1380px] flex-col px-6 pt-14 pb-8 lg:min-h-[clamp(760px,100svh,940px)] lg:px-10 lg:pt-14 lg:pb-6"
    >
      {/* ROW 1 — Open-Void Header + Leica Horizontal Mechanical Cadence Toggle */}
      <div className="flex flex-col gap-5 border-b border-foreground/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col items-start gap-2.5">
          <span
            data-slot="pricing-chapter"
            className="font-mono text-xs font-medium tracking-[0.14em] text-muted-foreground tabular-nums"
          >
            {labels.chapterIndex}
          </span>
          <h2
            id="pricing-heading"
            className="font-display text-[clamp(2.3rem,4.1vw,3.8rem)] leading-[0.95] font-bold tracking-[-0.04em] text-foreground uppercase"
          >
            {labels.heading}
          </h2>
        </div>

        {/* Leica Horizontal Mechanical Cadence Toggle (Monthly <-> Annual -25%) */}
        <div
          role="radiogroup"
          aria-label={labels.billingGroupLabel}
          data-slot="pricing-billing-toggle"
          className="inline-flex items-center gap-6 self-start sm:self-end"
        >
          {BILLING_CADENCES.map((option, idx) => {
            const isSelected = cadence === option;
            const isAnnualOption = option === "annual";
            return (
              <button
                key={option}
                ref={(node) => {
                  cadenceRefs.current[option] = node;
                }}
                type="button"
                role="radio"
                aria-checked={isSelected}
                tabIndex={isSelected ? 0 : -1}
                data-cadence-option={option}
                onClick={() => handleSelectCadence(option)}
                onKeyDown={(event) => handleCadenceKeyDown(event, idx)}
                className={cn(
                  "relative inline-flex min-h-11 cursor-pointer items-center gap-2 font-mono text-xs tracking-[0.14em] uppercase transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none",
                  isSelected
                    ? "font-semibold text-foreground"
                    : "text-foreground/48 hover:text-foreground/82",
                )}
              >
                {isAnnualOption ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full transition-colors duration-(--motion-fast) motion-reduce:transition-none",
                      isSelected ? "bg-brand" : "bg-foreground/25",
                    )}
                  />
                ) : null}
                <span>
                  {isAnnualOption
                    ? labels.billing.annual
                    : labels.billing.monthly}
                </span>
                {isAnnualOption ? (
                  <span
                    className={cn(
                      "tabular-nums",
                      isSelected ? "text-brand" : "text-foreground/45",
                    )}
                  >
                    · {labels.billing.annualBadge}
                  </span>
                ) : null}
                {isSelected ? (
                  prefersReducedMotion ? (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 -bottom-[1px] left-0 h-[2px] bg-brand"
                    />
                  ) : (
                    <motion.span
                      layoutId="pricing-cadence-indicator"
                      aria-hidden="true"
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 34,
                      }}
                      className="absolute right-0 -bottom-[1px] left-0 h-[2px] bg-brand"
                    />
                  )
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* ROW 2 — Horizontal Tier & Price Command Rail */}
      <div className="flex flex-col gap-6 border-b border-foreground/10 py-5 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
        {/* Left: 3 Borderless Horizontal Tier Triggers with 1px vertical dividers */}
        <div
          role="tablist"
          aria-label={labels.tiersTablistLabel}
          data-slot="pricing-tier-tabs"
          className="grid grid-cols-3 divide-x divide-foreground/10 sm:inline-flex sm:flex-wrap sm:items-stretch sm:gap-0"
        >
          {PRICING_TIERS.map((tier, idx) => {
            const isActive = tier.id === tierId;
            const copy = labels.tiers[tier.id];
            return (
              <button
                key={tier.id}
                ref={(node) => {
                  tierRefs.current[tier.id] = node;
                }}
                type="button"
                role="tab"
                id={`pricing-tier-tab-${tier.id}`}
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                data-tier-id={tier.id}
                data-slot={`pricing-tier-tab-${tier.index}`}
                onClick={() => setTierId(tier.id)}
                onKeyDown={(event) => handleTierKeyDown(event, idx)}
                className={cn(
                  "group relative flex min-h-12 cursor-pointer flex-col items-start justify-center px-3 py-1.5 text-left transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.99] motion-reduce:transition-none sm:px-5 first:sm:pl-3",
                  isActive
                    ? "text-foreground"
                    : "text-foreground/48 hover:text-foreground/85",
                )}
              >
                {/* 2px #C8FF00 Left Laser Hairline on Active Tier */}
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-1.5 bottom-1.5 left-0 w-[2px] transition-opacity duration-(--motion-fast) motion-reduce:transition-none",
                    isActive ? "bg-brand opacity-100" : "opacity-0",
                  )}
                />
                <span className="flex items-baseline gap-1.5 font-mono text-[10.5px] tracking-[0.14em] uppercase tabular-nums sm:text-[11px]">
                  <span
                    className={cn(
                      isActive
                        ? "font-semibold text-brand"
                        : "text-muted-foreground",
                    )}
                  >
                    {tier.index}
                  </span>
                  <span className="font-semibold tracking-[0.08em]">
                    {copy.title}
                  </span>
                </span>
                <span
                  className={cn(
                    "mt-0.5 font-mono text-[10px] tracking-[0.12em] uppercase tabular-nums sm:text-[11px]",
                    isActive
                      ? tier.id === "athlete"
                        ? "text-brand"
                        : "text-foreground/78"
                      : "text-muted-foreground/80",
                  )}
                >
                  {copy.tag}
                </span>
              </button>
            );
          })}
        </div>

        {/* Right: Monumental Tabular Price Readout + Single Dominant Solid #C8FF00 CTA */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between lg:justify-end lg:gap-7">
          {/* Live Tabular Price Readout */}
          <div
            data-slot="pricing-price-readout"
            className="flex flex-col items-start sm:items-end"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={priceKey}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                {...(prefersReducedMotion
                  ? {}
                  : { exit: { opacity: 0, y: -6 } })}
                transition={{
                  type: "spring",
                  stiffness: 420,
                  damping: 36,
                  mass: 0.7,
                }}
                className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 font-mono tabular-nums"
              >
                {resolvedPrice.kind === "paid" &&
                resolvedPrice.displayedMonthlyUsd !== null ? (
                  <>
                    {resolvedPrice.isDiscounted &&
                    resolvedPrice.regularMonthlyUsd !== null ? (
                      <span
                        data-slot="pricing-strikethrough"
                        className="text-base font-normal text-foreground/38 line-through sm:text-lg"
                      >
                        {formatUsdAmount(resolvedPrice.regularMonthlyUsd)}
                      </span>
                    ) : null}
                    <span className="text-[clamp(1.75rem,3vw,2.5rem)] leading-none font-bold tracking-[-0.03em] text-foreground">
                      {formatUsdAmount(resolvedPrice.displayedMonthlyUsd)}
                    </span>
                    <span className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
                      {labels.perMonthSuffix}
                    </span>
                  </>
                ) : resolvedPrice.kind === "free" ? (
                  <>
                    <span className="text-[clamp(1.75rem,3vw,2.5rem)] leading-none font-bold tracking-[-0.03em] text-foreground">
                      {formatUsdAmount(0)}
                    </span>
                    <span className="text-xs font-medium tracking-[0.12em] text-muted-foreground uppercase">
                      {labels.tiers.base.priceLabel}
                    </span>
                  </>
                ) : (
                  <span className="text-[clamp(1.25rem,2.1vw,1.75rem)] leading-none font-bold tracking-[0.04em] text-foreground uppercase">
                    {labels.tiers.coach.priceLabel}
                  </span>
                )}
              </motion.div>
            </AnimatePresence>

            {resolvedPrice.kind === "paid" &&
            resolvedPrice.isDiscounted &&
            resolvedPrice.annualTotalUsd !== null ? (
              <span className="mt-1 font-mono text-[11px] tracking-[0.1em] text-brand/90 uppercase tabular-nums">
                {formatUsdAmount(resolvedPrice.annualTotalUsd)}{" "}
                {labels.perYearSuffix} · {labels.billing.annualBadge}
              </span>
            ) : null}
          </div>

          {/* Dominant CTA + Honest Mono Cancel Note */}
          <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
            {ctaSlots[tierId]}
            <p
              data-slot="pricing-micro-note"
              className="font-mono text-[10.5px] tracking-[0.06em] text-muted-foreground/85 sm:text-right"
            >
              {labels.microNote}
            </p>
          </div>
        </div>
      </div>

      {/* ROW 3 — Interactive 5-Module Calibration Strip */}
      <div
        role="group"
        aria-label={labels.modulesGroupLabel}
        data-slot="pricing-module-strip"
        onPointerLeave={(event) => handleStripPointerLeave(event.pointerType)}
        onBlur={handleStripBlur}
        className="grid grid-cols-2 gap-x-2 gap-y-1 border-b border-foreground/10 py-2 sm:grid-cols-3 lg:grid-cols-5 lg:gap-0 lg:py-0"
      >
        {PRICING_MODULES.map((mod, idx) => {
          const access = resolveModuleAccess(tierId, mod.id);
          const isLocked = access === "locked";
          const isBaseline = access === "baseline";
          const isInspected = activeModuleId === mod.id;
          const isPinned = pinnedModuleId === mod.id;
          const copy = labels.modules[mod.id];

          return (
            <button
              key={mod.id}
              ref={(node) => {
                moduleRefs.current[mod.id] = node;
              }}
              type="button"
              aria-pressed={isPinned}
              data-module-id={mod.id}
              data-module-access={access}
              data-slot={`pricing-module-trigger-${mod.index}`}
              onPointerEnter={(event) =>
                handleModulePointerEnter(mod.id, event.pointerType)
              }
              onFocus={() => handleModuleFocus(mod.id)}
              onClick={() => handleModuleClick(mod.id)}
              onKeyDown={(event) => handleModuleKeyDown(event, idx)}
              className={cn(
                "group relative flex min-h-11 cursor-pointer items-center justify-start gap-2 px-2 py-2.5 text-left font-mono text-[11px] tracking-[0.11em] uppercase transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.98] motion-reduce:transition-none lg:justify-center lg:px-3 lg:py-3.5",
                isInspected
                  ? isLocked
                    ? "text-foreground/75"
                    : isBaseline
                      ? "text-foreground"
                      : "text-brand"
                  : isLocked
                    ? "text-foreground/35 hover:text-foreground/65"
                    : isBaseline
                      ? "text-foreground/72 hover:text-foreground"
                      : "text-foreground/92 hover:text-brand",
              )}
            >
              <span
                className={cn(
                  "tabular-nums transition-colors duration-(--motion-fast) motion-reduce:transition-none",
                  isInspected && !isLocked && !isBaseline
                    ? "font-semibold text-brand"
                    : isLocked
                      ? "text-foreground/30"
                      : "text-muted-foreground",
                )}
              >
                {mod.index}
              </span>
              <span className="truncate font-medium">{copy.shortLabel}</span>
              {isLocked ? (
                <Lock
                  aria-hidden="true"
                  className="size-3 shrink-0 text-foreground/35"
                  strokeWidth={1.75}
                />
              ) : null}

              {/* Crisp bottom laser indicator when hovered/focused/pinned */}
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute right-2 bottom-0 left-2 h-[1.5px] transition-opacity duration-(--motion-fast) motion-reduce:transition-none lg:right-4 lg:left-4",
                  isInspected
                    ? isLocked
                      ? "bg-foreground/35 opacity-100"
                      : isBaseline
                        ? "bg-foreground/70 opacity-100"
                        : "bg-brand opacity-100"
                    : "opacity-0",
                )}
              />
            </button>
          );
        })}
      </div>

      {/* Mobile concise 1-line module callout above stage when a chip is pinned */}
      {activeModuleSpec && activeModuleAccess ? (
        <div
          data-slot="pricing-mobile-callout"
          className="mt-3 flex items-baseline justify-between gap-3 border-l-2 pl-3 font-mono text-[11px] lg:hidden"
          style={{
            borderColor:
              activeModuleAccess === "full"
                ? "var(--brand)"
                : activeModuleAccess === "baseline"
                  ? "rgba(243,244,239,0.55)"
                  : "rgba(243,244,239,0.25)",
          }}
        >
          <div className="flex flex-col gap-0.5">
            <span
              className={cn(
                "font-semibold tracking-[0.12em] uppercase",
                activeModuleAccess === "full"
                  ? "text-brand"
                  : activeModuleAccess === "baseline"
                    ? "text-foreground/85"
                    : "text-foreground/55",
              )}
            >
              {resolveStatusBadgeText()}
            </span>
            <span className="font-sans text-xs text-muted-foreground">
              {labels.modules[activeModuleSpec.id].spec}
            </span>
          </div>
        </div>
      ) : null}

      {/* ROW 4 — Full-Width Borderless WebGL2 3D Particle & Morph Stage */}
      <div className="relative mt-2 aspect-[4/3] w-full flex-1 lg:mt-0 lg:aspect-auto lg:min-h-[430px]">
        {/* Receding Left-Edge Depth Markers (W04 · W16 · W52) in Resting Mode */}
        <div
          aria-hidden="true"
          data-slot="pricing-depth-markers"
          className={cn(
            "pointer-events-none absolute top-1/2 left-0 z-10 hidden -translate-y-1/2 flex-col gap-7 font-mono text-[10px] tracking-[0.16em] uppercase tabular-nums transition-opacity duration-(--motion-standard) motion-reduce:transition-none lg:flex",
            activeModuleId ? "opacity-15" : "opacity-100",
          )}
        >
          <span
            className={cn(
              "transition-colors duration-(--motion-fast)",
              cadence === "annual" ? "text-brand/75" : "text-foreground/20",
            )}
          >
            {labels.depthLabels.w52}
          </span>
          <span
            className={cn(
              "transition-colors duration-(--motion-fast)",
              cadence === "annual"
                ? "text-foreground/55"
                : "text-foreground/24",
            )}
          >
            {labels.depthLabels.w16}
          </span>
          <span className="text-foreground/75">{labels.depthLabels.w04}</span>
        </div>

        {/* Desktop 1px Vertical Telemetry Laser Line + Floating Open-Void Mono Callout */}
        {activeModuleSpec && activeModuleAccess ? (
          <div
            aria-live="polite"
            data-slot="pricing-telemetry-callout"
            className="pointer-events-none absolute inset-0 z-10 hidden lg:block"
          >
            <span
              aria-hidden="true"
              className="absolute top-0 w-px -translate-x-1/2"
              style={{
                left: `${activeModuleSpec.columnAnchorPercent}%`,
                height: "44%",
                background:
                  activeModuleAccess === "full"
                    ? "linear-gradient(180deg, rgba(200,255,0,0.85) 0%, rgba(200,255,0,0.22) 68%, transparent 100%)"
                    : activeModuleAccess === "baseline"
                      ? "linear-gradient(180deg, rgba(243,244,239,0.55) 0%, rgba(243,244,239,0.14) 68%, transparent 100%)"
                      : "linear-gradient(180deg, rgba(243,244,239,0.28) 0%, rgba(243,244,239,0.08) 68%, transparent 100%)",
              }}
            />
            <div
              className="absolute top-5 flex max-w-[290px] flex-col gap-1 border-l pl-3"
              style={{
                left:
                  activeModuleSpec.columnAnchorPercent > 65
                    ? `calc(${activeModuleSpec.columnAnchorPercent}% - 296px)`
                    : `calc(${activeModuleSpec.columnAnchorPercent}% + 10px)`,
                borderColor:
                  activeModuleAccess === "full"
                    ? "rgba(200,255,0,0.65)"
                    : activeModuleAccess === "baseline"
                      ? "rgba(243,244,239,0.45)"
                      : "rgba(243,244,239,0.22)",
              }}
            >
              <span
                className={cn(
                  "font-mono text-[10.5px] font-semibold tracking-[0.14em] uppercase",
                  activeModuleAccess === "full"
                    ? "text-brand"
                    : activeModuleAccess === "baseline"
                      ? "text-foreground/85"
                      : "text-foreground/50",
                )}
              >
                {resolveStatusBadgeText()}
              </span>
              <span className="font-sans text-xs leading-snug text-muted-foreground">
                {labels.modules[activeModuleSpec.id].spec}
              </span>
              {pinnedModuleId === activeModuleSpec.id ? (
                <span className="font-mono text-[9.5px] tracking-[0.12em] text-muted-foreground/70 uppercase">
                  {labels.statusBadges.pinnedHint}
                </span>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Full-Width Borderless WebGL2 Particle Morph Engine */}
        <PricingWebGLCanvas
          tierId={tierId}
          cadence={cadence}
          activeModuleId={activeModuleId}
          shockwaveNonce={shockwaveNonce}
          prefersReducedMotion={prefersReducedMotion}
          ariaLabel={labels.canvasAriaLabel}
        />
      </div>
    </div>
  );
}
