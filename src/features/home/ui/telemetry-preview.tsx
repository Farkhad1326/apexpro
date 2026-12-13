"use client";

import { CheckCircle2, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const TELEMETRY_LIMITS = {
  minLoadKg: 0,
  maxLoadKg: 500,
  loadStepKg: 2.5,
  minReps: 1,
  maxReps: 20,
  defaultLoadKg: 100,
  defaultReps: 8,
} as const;

export type SetTelemetry = Readonly<{
  loadKg: number;
  reps: number;
  volumeKg: number;
  estimatedOneRmKg: number;
}>;

/**
 * Pure Epley 1RM & set volume calculation with deterministic clamping.
 * Epley formula: 1RM = load * (1 + reps / 30), exact load for 1 rep.
 */
export function calculateSetTelemetry(
  rawLoadKg: number,
  rawReps: number,
): SetTelemetry {
  const safeLoad = Number.isFinite(rawLoadKg)
    ? Math.min(
        TELEMETRY_LIMITS.maxLoadKg,
        Math.max(TELEMETRY_LIMITS.minLoadKg, rawLoadKg),
      )
    : TELEMETRY_LIMITS.defaultLoadKg;
  const loadKg = Math.round(safeLoad * 2) / 2;

  const safeReps = Number.isFinite(rawReps)
    ? Math.min(
        TELEMETRY_LIMITS.maxReps,
        Math.max(TELEMETRY_LIMITS.minReps, Math.round(rawReps)),
      )
    : TELEMETRY_LIMITS.defaultReps;

  const volumeKg = Math.round(loadKg * safeReps * 10) / 10;
  const estimatedOneRmKg =
    safeReps === 1
      ? loadKg
      : Math.round(loadKg * (1 + safeReps / 30) * 10) / 10;

  return {
    loadKg,
    reps: safeReps,
    volumeKg,
    estimatedOneRmKg,
  };
}

export type TelemetryPreviewLabels = Readonly<{
  index: string;
  eyebrow: string;
  title: string;
  description: string;
  ephemeralBadge: string;
  loadLabel: string;
  repsLabel: string;
  unitKg: string;
  unitReps: string;
  decreaseLoad: string;
  increaseLoad: string;
  decreaseReps: string;
  increaseReps: string;
  volumeLabel: string;
  oneRmLabel: string;
  epleyHint: string;
  simulateAction: string;
  loggedAction: string;
  loggedStatus: string;
  readyStatus: string;
}>;

function formatTelemetryNumber(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export function TelemetryPreview({
  labels,
}: {
  labels: TelemetryPreviewLabels;
}) {
  const [loadKg, setLoadKg] = useState<number>(TELEMETRY_LIMITS.defaultLoadKg);
  const [reps, setReps] = useState<number>(TELEMETRY_LIMITS.defaultReps);
  const [logged, setLogged] = useState(false);

  const telemetry = calculateSetTelemetry(loadKg, reps);

  const stepLoad = (delta: number) => {
    setLoadKg((current) => {
      const next = current + delta;
      return Math.min(
        TELEMETRY_LIMITS.maxLoadKg,
        Math.max(TELEMETRY_LIMITS.minLoadKg, Math.round(next * 2) / 2),
      );
    });
    setLogged(false);
  };

  const stepReps = (delta: number) => {
    setReps((current) =>
      Math.min(
        TELEMETRY_LIMITS.maxReps,
        Math.max(TELEMETRY_LIMITS.minReps, current + delta),
      ),
    );
    setLogged(false);
  };

  return (
    <div
      data-slot="telemetry-preview"
      className="flex h-full flex-col justify-between gap-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="font-mono text-[0.6875rem] font-medium tracking-[0.12em] text-muted-foreground uppercase">
            {labels.index} / {labels.eyebrow}
          </p>
          <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
            {labels.title}
          </h3>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            {labels.description}
          </p>
        </div>
        <Badge variant={logged ? "success" : "mono-meta"}>
          {labels.ephemeralBadge}
        </Badge>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Load stepper control */}
        <div className="rounded-lg border border-border bg-surface-raised p-4 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
              {labels.loadLabel}
            </span>
            <span className="font-mono text-[0.6875rem] tracking-[0.08em] text-muted-foreground">
              ±{TELEMETRY_LIMITS.loadStepKg} {labels.unitKg}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={labels.decreaseLoad}
              disabled={telemetry.loadKg <= TELEMETRY_LIMITS.minLoadKg}
              onClick={() => stepLoad(-TELEMETRY_LIMITS.loadStepKg)}
              className="min-h-11 min-w-11 shrink-0"
            >
              <Minus className="size-4" aria-hidden="true" />
            </Button>
            <div className="min-w-0 flex-1 text-center">
              <span
                data-telemetry-load
                className="font-mono text-2xl font-semibold tracking-[-0.02em] text-foreground tabular-nums"
              >
                {formatTelemetryNumber(telemetry.loadKg)}
              </span>
              <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                {labels.unitKg}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={labels.increaseLoad}
              disabled={telemetry.loadKg >= TELEMETRY_LIMITS.maxLoadKg}
              onClick={() => stepLoad(TELEMETRY_LIMITS.loadStepKg)}
              className="min-h-11 min-w-11 shrink-0"
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Reps stepper control */}
        <div className="rounded-lg border border-border bg-surface-raised p-4 lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
              {labels.repsLabel}
            </span>
            <span className="font-mono text-[0.6875rem] tracking-[0.08em] text-muted-foreground tabular-nums">
              {TELEMETRY_LIMITS.minReps}–{TELEMETRY_LIMITS.maxReps}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={labels.decreaseReps}
              disabled={telemetry.reps <= TELEMETRY_LIMITS.minReps}
              onClick={() => stepReps(-1)}
              className="min-h-11 min-w-11 shrink-0"
            >
              <Minus className="size-4" aria-hidden="true" />
            </Button>
            <div className="min-w-0 flex-1 text-center">
              <span
                data-telemetry-reps
                className="font-mono text-2xl font-semibold tracking-[-0.02em] text-foreground tabular-nums"
              >
                {telemetry.reps}
              </span>
              <span className="ml-1.5 font-mono text-xs text-muted-foreground">
                {labels.unitReps}
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={labels.increaseReps}
              disabled={telemetry.reps >= TELEMETRY_LIMITS.maxReps}
              onClick={() => stepReps(1)}
              className="min-h-11 min-w-11 shrink-0"
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {/* Live mono telemetry readouts */}
        <div
          className={cn(
            "grid grid-cols-2 gap-3 rounded-lg border p-4 transition-colors duration-(--motion-fast) lg:col-span-5",
            logged
              ? "border-success/55 bg-success/10"
              : "border-border bg-background",
          )}
        >
          <div className="flex flex-col justify-between gap-1 border-r border-border pr-3">
            <span className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
              {labels.volumeLabel}
            </span>
            <p className="font-mono text-2xl font-semibold tracking-[-0.02em] text-foreground tabular-nums">
              <span data-telemetry-volume>
                {formatTelemetryNumber(telemetry.volumeKg)}
              </span>
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                {labels.unitKg}
              </span>
            </p>
          </div>
          <div className="flex flex-col justify-between gap-1 pl-1">
            <span className="font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
              {labels.oneRmLabel}
            </span>
            <p
              className={cn(
                "font-mono text-2xl font-semibold tracking-[-0.02em] tabular-nums transition-colors duration-(--motion-fast)",
                logged ? "text-success" : "text-primary",
              )}
            >
              <span data-telemetry-onerm>
                {formatTelemetryNumber(telemetry.estimatedOneRmKg)}
              </span>
              <span className="ml-1 text-xs font-normal text-muted-foreground">
                {labels.unitKg}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4">
        <div className="space-y-0.5">
          <p className="font-mono text-xs text-muted-foreground">
            {labels.epleyHint}
          </p>
          <p
            role="status"
            aria-live="polite"
            className={cn(
              "text-xs font-medium",
              logged ? "text-success" : "text-muted-foreground",
            )}
          >
            {logged ? labels.loggedStatus : labels.readyStatus}
          </p>
        </div>

        <Button
          type="button"
          variant={logged ? "secondary" : "primary"}
          size="default"
          aria-pressed={logged}
          onClick={() => setLogged((current) => !current)}
          className={cn(
            "min-h-11 px-5",
            logged &&
              "border-success/60 bg-success/15 font-semibold text-success hover:bg-success/20",
          )}
        >
          {logged && <CheckCircle2 className="size-4" aria-hidden="true" />}
          <span>{logged ? labels.loggedAction : labels.simulateAction}</span>
        </Button>
      </div>
    </div>
  );
}
