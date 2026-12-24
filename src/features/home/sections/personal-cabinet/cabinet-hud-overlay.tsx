"use client";

import { motion } from "framer-motion";
import {
  buildApertureArcSvgPath,
  CABINET_BOWL_CENTER,
  CABINET_HOTSPOTS,
  computeApertureArcs,
  computeCabinetCoverTransform,
  computeMagneticNodePositions,
  evaluatePrCurveHeight,
  formatKg,
  LOAD_TIER_PROFILES,
  mapImageToStage,
  PR_VAULT_COMPACT_BOUNDS,
  PR_VAULT_STAGE_BOUNDS,
  PR_WEEK_SERIES,
  type CabinetHotspotId,
  type CabinetModeId,
  type LoadTierId,
} from "@/features/home/sections/personal-cabinet/cabinet-data";
import type { CabinetStageDimensions } from "@/features/home/sections/personal-cabinet/cabinet-webgl-canvas";

export type CabinetHudCopy = Readonly<{
  hotspots: Readonly<
    Record<
      CabinetHotspotId,
      Readonly<{
        label: string;
        metricPrefix: string;
        creatineTag: string;
      }>
    >
  >;
  prVault: Readonly<{
    squatLabel: string;
    rdlLabel: string;
    consistencyLabel: string;
    progressionDeltaLabel: string;
  }>;
  coachSync: Readonly<{
    athleteNodeLabel: string;
    coachNodeLabel: string;
    lockStatusLabel: string;
  }>;
}>;

export type CabinetHudOverlayProps = Readonly<{
  activeMode: CabinetModeId;
  loadTier: LoadTierId;
  activeHotspotId: CabinetHotspotId | null;
  activePrWeekIndex: number;
  magneticLock: number;
  stageSize: CabinetStageDimensions;
  prefersReducedMotion: boolean;
  compact?: boolean;
  copy: CabinetHudCopy;
}>;

const APERTURE_TICK_COUNT = 60;
const APERTURE_TICKS = Array.from({ length: APERTURE_TICK_COUNT }, (_, i) => i);

const APPLE_SPRING = {
  type: "spring" as const,
  stiffness: 220,
  damping: 28,
  mass: 0.9,
};

function formatHotspotValue(
  hotspotId: CabinetHotspotId,
  loadTier: LoadTierId,
  copy: CabinetHudCopy["hotspots"][CabinetHotspotId],
): string {
  const plate = LOAD_TIER_PROFILES[loadTier].plateValues;
  if (hotspotId === "steak") {
    return `${copy.metricPrefix} · ${plate.steakProteinG}G`;
  }
  if (hotspotId === "broccolini") {
    return `${copy.metricPrefix} · ${plate.broccoliniCarbsG}G`;
  }
  if (hotspotId === "avocado") {
    return `${copy.metricPrefix} · ${plate.avocadoFatsG}G`;
  }
  return `${copy.metricPrefix} · ${plate.carafeLiters} · ${copy.creatineTag} ${plate.creatineG}G`;
}

/**
 * Calibrated pointer-events-none SVG optical HUD aligned 1:1 with the WebGL
 * coordinate space:
 *  - Mode 01: Load-synced Leica segmented aperture ring (Protein / Carbs / Fats)
 *    with millimeter calibration ticks & magnetic 1px Swiss hairline ingredient
 *    callouts.
 *  - Mode 02: 8-week vertical hairlines, active week PR telemetry crosshair,
 *    and 7-day consistency tick strip.
 *  - Mode 03: Dual-node Athlete <-> Coach hairline indicators and central lock
 *    telemetry.
 */
export function CabinetHudOverlay({
  activeMode,
  loadTier,
  activeHotspotId,
  activePrWeekIndex,
  magneticLock,
  stageSize,
  prefersReducedMotion,
  compact = false,
  copy,
}: CabinetHudOverlayProps) {
  const width = Math.max(320, stageSize.width);
  const height = Math.max(200, stageSize.height);
  const cover = computeCabinetCoverTransform(width, height, compact);

  // Mode 01 geometry
  const bowlStage = mapImageToStage(
    CABINET_BOWL_CENTER.x,
    CABINET_BOWL_CENTER.y,
    cover,
  );
  const bowlCx = bowlStage.x * width;
  const bowlCy = bowlStage.y * height;
  const apertureRadius = height * (compact ? 0.37 : 0.388);
  const aperture = computeApertureArcs(loadTier);

  // Mode 02 geometry
  const prBounds = compact ? PR_VAULT_COMPACT_BOUNDS : PR_VAULT_STAGE_BOUNDS;
  const chartLeft = prBounds.leftX * width;
  const chartRight = prBounds.rightX * width;
  const chartBottom = prBounds.bottomY * height;
  const chartTop = prBounds.topY * height;
  const safeWeekIdx = Math.min(
    PR_WEEK_SERIES.length - 1,
    Math.max(0, activePrWeekIndex),
  );
  const activeWeek = PR_WEEK_SERIES[safeWeekIdx]!;
  const activeWeekX =
    chartLeft + activeWeek.normalizedX * (chartRight - chartLeft);
  const activeWeekY =
    chartBottom -
    evaluatePrCurveHeight(activeWeek.normalizedX) * (chartBottom - chartTop);

  const staticPrPath = PR_WEEK_SERIES.map((week, idx) => {
    const x = chartLeft + week.normalizedX * (chartRight - chartLeft);
    const y =
      chartBottom -
      evaluatePrCurveHeight(week.normalizedX) * (chartBottom - chartTop);
    return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");

  // Mode 03 geometry
  const safeLock = Math.min(1, Math.max(0, magneticLock));
  const nodes = computeMagneticNodePositions(safeLock, compact);
  const athletePx = { x: nodes.athlete.x * width, y: nodes.athlete.y * height };
  const coachPx = { x: nodes.coach.x * width, y: nodes.coach.y * height };
  const midPx = { x: nodes.midpoint.x * width, y: nodes.midpoint.y * height };
  const lockPercent = Math.round(safeLock * 100);
  const nodeRingRadius = height * (compact ? 0.185 : 0.145);

  return (
    <svg
      data-slot="cabinet-hud-overlay"
      data-hud-mode={activeMode}
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible"
    >
      {/* MODE 01 — Load-Synced Leica Aperture Ring & Magnetic Ingredient Callouts */}
      {activeMode === "nutrition" ? (
        <g data-slot="cabinet-hud-nutrition">
          {/* Outer millimeter calibration ring */}
          <g data-slot="cabinet-leica-aperture">
            <circle
              cx={bowlCx}
              cy={bowlCy}
              r={apertureRadius + 10}
              fill="none"
              stroke="#F3F4EF"
              strokeOpacity={0.1}
              strokeWidth={1}
            />
            {APERTURE_TICKS.map((tick) => {
              const deg = (tick / APERTURE_TICK_COUNT) * 360;
              const rad = (deg * Math.PI) / 180;
              const isMajor = tick % 5 === 0;
              const rInner = apertureRadius + (isMajor ? 6 : 8);
              const rOuter = apertureRadius + (isMajor ? 14 : 11.5);
              return (
                <line
                  key={tick}
                  x1={(bowlCx + rInner * Math.cos(rad)).toFixed(2)}
                  y1={(bowlCy + rInner * Math.sin(rad)).toFixed(2)}
                  x2={(bowlCx + rOuter * Math.cos(rad)).toFixed(2)}
                  y2={(bowlCy + rOuter * Math.sin(rad)).toFixed(2)}
                  stroke="#F3F4EF"
                  strokeOpacity={isMajor ? 0.34 : 0.14}
                  strokeWidth={1}
                />
              );
            })}

            {/* 3 proportional Leica macro aperture blades rotating smoothly on load tier change */}
            <g
              transform={`translate(${bowlCx.toFixed(2)}, ${bowlCy.toFixed(2)})`}
            >
              <motion.g
                initial={false}
                animate={{
                  rotate: prefersReducedMotion ? 0 : aperture.rotationDeg,
                }}
                transition={
                  prefersReducedMotion ? { duration: 0 } : APPLE_SPRING
                }
                style={{
                  transformOrigin: "0px 0px",
                }}
              >
                {aperture.segments.map((segment) => {
                  // Subtract aperture.rotationDeg because the parent <motion.g> carries physical rotation
                  const localStart = segment.startDeg - aperture.rotationDeg;
                  const localEnd = segment.endDeg - aperture.rotationDeg;
                  const d = buildApertureArcSvgPath(
                    0,
                    0,
                    apertureRadius,
                    localStart,
                    localEnd,
                  );
                  return (
                    <path
                      key={segment.key}
                      data-slot={`aperture-arc-${segment.key}`}
                      d={d}
                      fill="none"
                      stroke={segment.stroke}
                      strokeWidth={segment.key === "protein" ? 2.25 : 1.5}
                      strokeOpacity={
                        segment.key === "protein"
                          ? 0.94
                          : segment.key === "carbs"
                            ? 0.72
                            : 0.56
                      }
                      strokeLinecap="butt"
                    />
                  );
                })}
              </motion.g>
            </g>
          </g>

          {/* Calibrated 1px Swiss hairline ingredient leader callouts */}
          {!compact
            ? CABINET_HOTSPOTS.map((hotspot) => {
                const isActive = activeHotspotId === hotspot.id;
                const isVisible = isActive || hotspot.quietAnchor;
                if (!isVisible) return null;

                const anchor = mapImageToStage(hotspot.x, hotspot.y, cover);
                const ax = anchor.x * width;
                const ay = anchor.y * height;
                const ex = Math.min(
                  width - 28,
                  Math.max(width * 0.4, ax + hotspot.calloutDx * width),
                );
                const ey = Math.min(
                  height - 56,
                  Math.max(44, ay + hotspot.calloutDy * height),
                );
                const elbowX =
                  hotspot.align === "end"
                    ? ex + 26
                    : Math.max(ax + 12, ex - 26);

                const itemCopy = copy.hotspots[hotspot.id];
                const metricLine = formatHotspotValue(
                  hotspot.id,
                  loadTier,
                  itemCopy,
                );

                return (
                  <g
                    key={hotspot.id}
                    data-slot={`cabinet-callout-${hotspot.id}`}
                    data-active={isActive ? "true" : "false"}
                    opacity={isActive ? 1 : 0.52}
                  >
                    {/* Anchor optical crosshair */}
                    <circle
                      cx={ax}
                      cy={ay}
                      r={isActive ? 5.5 : 3}
                      fill="none"
                      stroke={isActive ? "#C8FF00" : "#F3F4EF"}
                      strokeWidth={1}
                      strokeOpacity={isActive ? 0.95 : 0.65}
                    />
                    <circle
                      cx={ax}
                      cy={ay}
                      r={isActive ? 2 : 1.5}
                      fill={isActive ? "#C8FF00" : "#F3F4EF"}
                    />
                    {/* 1px Swiss hairline elbow */}
                    <polyline
                      points={`${ax.toFixed(1)},${ay.toFixed(1)} ${elbowX.toFixed(1)},${ey.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`}
                      fill="none"
                      stroke={isActive ? "#C8FF00" : "#F3F4EF"}
                      strokeWidth={1}
                      strokeOpacity={isActive ? 0.85 : 0.34}
                    />
                    {/* Ingredient label + live load-scaled macro readout */}
                    <text
                      x={hotspot.align === "end" ? ex - 8 : ex + 8}
                      y={ey - 5}
                      textAnchor={hotspot.align}
                      fill={isActive ? "#C8FF00" : "#F3F4EF"}
                      fontSize="10"
                      fontWeight={600}
                      letterSpacing="0.14em"
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {itemCopy.label}
                    </text>
                    <text
                      x={hotspot.align === "end" ? ex - 8 : ex + 8}
                      y={ey + 10}
                      textAnchor={hotspot.align}
                      fill="#F3F4EF"
                      fillOpacity={isActive ? 0.96 : 0.72}
                      fontSize="11"
                      fontWeight={500}
                      letterSpacing="0.06em"
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {metricLine}
                    </text>
                  </g>
                );
              })
            : null}
        </g>
      ) : null}

      {/* MODE 02 — PR & Session Vault 8-Week Telemetry Crosshair */}
      {activeMode === "prVault" ? (
        <g data-slot="cabinet-hud-pr-vault">
          {/* Baseline hairline */}
          <line
            x1={chartLeft}
            y1={chartBottom}
            x2={chartRight}
            y2={chartBottom}
            stroke="#F3F4EF"
            strokeOpacity={0.14}
            strokeWidth={1}
          />

          {/* Reduced-motion crisp SVG progression path */}
          {prefersReducedMotion ? (
            <path
              d={staticPrPath}
              fill="none"
              stroke="#C8FF00"
              strokeWidth={2}
              strokeOpacity={0.9}
            />
          ) : null}

          {/* 8 week vertical hairlines & labels */}
          {PR_WEEK_SERIES.map((week) => {
            const wx = chartLeft + week.normalizedX * (chartRight - chartLeft);
            const isCurrent = week.weekIndex === activeWeek.weekIndex;
            return (
              <g key={week.weekCode}>
                <line
                  x1={wx}
                  y1={chartTop - 10}
                  x2={wx}
                  y2={chartBottom + 8}
                  stroke={isCurrent ? "#C8FF00" : "#F3F4EF"}
                  strokeOpacity={isCurrent ? 0.55 : 0.1}
                  strokeWidth={1}
                  strokeDasharray={isCurrent ? undefined : "2 5"}
                />
                {!compact || week.weekIndex % 2 === 0 || isCurrent ? (
                  <text
                    x={wx}
                    y={chartBottom + 24}
                    textAnchor="middle"
                    fill={isCurrent ? "#C8FF00" : "#8A909B"}
                    fontSize={compact ? "9" : "10"}
                    fontWeight={isCurrent ? 600 : 500}
                    letterSpacing="0.1em"
                    style={{
                      fontFamily: "var(--font-mono)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {week.weekCode}
                  </text>
                ) : null}
              </g>
            );
          })}

          {/* Active week optical crosshair & telemetry readout */}
          <circle
            cx={activeWeekX}
            cy={activeWeekY}
            r={6}
            fill="none"
            stroke="#C8FF00"
            strokeWidth={1.5}
          />
          <circle cx={activeWeekX} cy={activeWeekY} r={2.2} fill="#C8FF00" />

          <g data-slot="cabinet-pr-readout">
            <text
              x={chartLeft}
              y={chartTop - 36}
              fill="#C8FF00"
              fontSize={compact ? "10" : "11"}
              fontWeight={600}
              letterSpacing="0.12em"
              style={{
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {`${activeWeek.weekCode} · ${copy.prVault.squatLabel} ${formatKg(activeWeek.squatKg)} KG`}
            </text>
            <text
              x={chartLeft}
              y={chartTop - 18}
              fill="#F3F4EF"
              fillOpacity={0.82}
              fontSize={compact ? "10" : "11"}
              fontWeight={500}
              letterSpacing="0.08em"
              style={{
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {`${copy.prVault.rdlLabel} ${formatKg(activeWeek.rdlKg)} KG · +${formatKg(activeWeek.deltaKg)} KG`}
            </text>

            {/* Weekly consistency tick strip (5 / 7) */}
            <g
              transform={`translate(${chartRight - 132}, ${chartTop - 34})`}
              data-slot="cabinet-pr-consistency"
            >
              <text
                x={132}
                y={0}
                textAnchor="end"
                fill="#8A909B"
                fontSize="9.5"
                letterSpacing="0.12em"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {`${copy.prVault.consistencyLabel} ${activeWeek.consistencyDone}/${activeWeek.consistencyTotal}`}
              </text>
              {Array.from({ length: activeWeek.consistencyTotal }, (_, day) => {
                const filled = day < activeWeek.consistencyDone;
                return (
                  <rect
                    key={day}
                    x={48 + day * 12}
                    y={8}
                    width={7}
                    height={3}
                    fill={filled ? "#C8FF00" : "#2A303C"}
                    fillOpacity={filled ? 0.92 : 0.8}
                  />
                );
              })}
            </g>
          </g>
        </g>
      ) : null}

      {/* MODE 03 — Coach & Student Dual-Node Magnetic Sync Telemetry */}
      {activeMode === "coachSync" ? (
        <g data-slot="cabinet-hud-coach-sync">
          {/* Reduced-motion crisp geometric rings & coupling beam */}
          {prefersReducedMotion ? (
            <g>
              <line
                x1={athletePx.x}
                y1={athletePx.y}
                x2={coachPx.x}
                y2={coachPx.y}
                stroke="#C8FF00"
                strokeOpacity={0.68}
                strokeWidth={1.5}
              />
              <circle
                cx={athletePx.x}
                cy={athletePx.y}
                r={nodeRingRadius}
                fill="none"
                stroke="#C8FF00"
                strokeOpacity={0.55}
                strokeWidth={1.2}
              />
              <circle
                cx={athletePx.x}
                cy={athletePx.y}
                r={nodeRingRadius * 0.64}
                fill="none"
                stroke="#F3F4EF"
                strokeOpacity={0.28}
                strokeWidth={1}
              />
              <circle
                cx={coachPx.x}
                cy={coachPx.y}
                r={nodeRingRadius}
                fill="none"
                stroke="#F3F4EF"
                strokeOpacity={0.55}
                strokeWidth={1.2}
              />
              <circle
                cx={coachPx.x}
                cy={coachPx.y}
                r={nodeRingRadius * 0.64}
                fill="none"
                stroke="#F3F4EF"
                strokeOpacity={0.24}
                strokeWidth={1}
              />
            </g>
          ) : null}

          {/* Athlete Node label */}
          <g data-slot="cabinet-node-athlete">
            <line
              x1={athletePx.x}
              y1={athletePx.y - nodeRingRadius - 6}
              x2={athletePx.x}
              y2={athletePx.y - nodeRingRadius - 24}
              stroke="#C8FF00"
              strokeOpacity={0.75}
              strokeWidth={1}
            />
            <text
              x={athletePx.x}
              y={athletePx.y - nodeRingRadius - 32}
              textAnchor="middle"
              fill="#C8FF00"
              fontSize={compact ? "9" : "10.5"}
              fontWeight={600}
              letterSpacing="0.14em"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {copy.coachSync.athleteNodeLabel}
            </text>
          </g>

          {/* Coach Node label */}
          <g data-slot="cabinet-node-coach">
            <line
              x1={coachPx.x}
              y1={coachPx.y + nodeRingRadius + 6}
              x2={coachPx.x}
              y2={coachPx.y + nodeRingRadius + 24}
              stroke="#F3F4EF"
              strokeOpacity={0.55}
              strokeWidth={1}
            />
            <text
              x={coachPx.x}
              y={coachPx.y + nodeRingRadius + 38}
              textAnchor="middle"
              fill="#F3F4EF"
              fillOpacity={0.88}
              fontSize={compact ? "9" : "10.5"}
              fontWeight={500}
              letterSpacing="0.14em"
              style={{ fontFamily: "var(--font-mono)" }}
            >
              {copy.coachSync.coachNodeLabel}
            </text>
          </g>

          {/* Central magnetic lock readout */}
          <g data-slot="cabinet-magnetic-lock-label">
            <circle
              cx={midPx.x}
              cy={midPx.y}
              r={4}
              fill="#C8FF00"
              fillOpacity={0.45 + safeLock * 0.55}
            />
            <text
              x={midPx.x + (compact ? 14 : 26)}
              y={midPx.y - 6}
              fill="#C8FF00"
              fontSize={compact ? "9" : "10"}
              fontWeight={600}
              letterSpacing="0.14em"
              style={{
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {copy.coachSync.lockStatusLabel}
            </text>
            <text
              x={midPx.x + (compact ? 14 : 26)}
              y={midPx.y + 10}
              fill="#F3F4EF"
              fillOpacity={0.78}
              fontSize={compact ? "9.5" : "10.5"}
              fontWeight={500}
              letterSpacing="0.1em"
              style={{
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {`${lockPercent}%`}
            </text>
          </g>
        </g>
      ) : null}
    </svg>
  );
}
