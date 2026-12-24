"use client";

import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
} from "react";
import {
  ATLAS_FRAME_HEIGHT,
  ATLAS_FRAME_WIDTH,
  ATLAS_LIFT_PROFILES,
  buildBarPathSvg,
  buildJointAngleArcPath,
  evaluateLiftKinematics,
  formatVelocityReadout,
  type AtlasCalloutRole,
  type AtlasLiftId,
} from "@/features/home/sections/exercise-atlas/atlas-kinematics";

export type AtlasLiftOverlayCopy = Readonly<{
  angleLabel: string;
  callouts: Readonly<Record<AtlasCalloutRole, string>>;
}>;

export type BiomechanicsOverlayHandle = Readonly<{
  sync: (liftId: AtlasLiftId, progress: number) => void;
}>;

export type BiomechanicsOverlayProps = Readonly<{
  liftId: AtlasLiftId;
  initialProgress: number;
  copyByLift: Readonly<Record<AtlasLiftId, AtlasLiftOverlayCopy>>;
}>;

const PATH_NORMALIZED_LENGTH = 100;

/**
 * Nike Lab x Leica Motion Capture SVG telemetry overlay locked 1:1 to the
 * 1280x720 right-anchored studio canvas coordinate space. Imperative `sync`
 * updates DOM nodes directly inside rAF so 60fps scrubbing triggers zero
 * per-frame React re-renders.
 */
export const BiomechanicsOverlay = forwardRef<
  BiomechanicsOverlayHandle,
  BiomechanicsOverlayProps
>(function BiomechanicsOverlay({ liftId, initialProgress, copyByLift }, ref) {
  const activePathRef = useRef<SVGPathElement | null>(null);
  const crosshairGroupRef = useRef<SVGGElement | null>(null);
  const velocityTextRef = useRef<SVGTextElement | null>(null);
  const jointRayARef = useRef<SVGLineElement | null>(null);
  const jointRayBRef = useRef<SVGLineElement | null>(null);
  const jointArcRef = useRef<SVGPathElement | null>(null);
  const jointVertexRef = useRef<SVGCircleElement | null>(null);
  const angleTextRef = useRef<SVGTextElement | null>(null);

  const glowFilterId = useId();
  const copyRef = useRef(copyByLift);
  useEffect(() => {
    copyRef.current = copyByLift;
  }, [copyByLift]);

  useImperativeHandle(
    ref,
    () => ({
      sync(nextLiftId: AtlasLiftId, progress: number) {
        const profile = ATLAS_LIFT_PROFILES[nextLiftId];
        const snapshot = evaluateLiftKinematics(nextLiftId, progress);
        const bx = snapshot.barX * ATLAS_FRAME_WIDTH;
        const by = snapshot.barY * ATLAS_FRAME_HEIGHT;

        if (activePathRef.current) {
          const offset =
            PATH_NORMALIZED_LENGTH * (1 - snapshot.barPathProgress);
          activePathRef.current.style.strokeDashoffset = offset.toFixed(2);
        }

        if (crosshairGroupRef.current) {
          crosshairGroupRef.current.setAttribute(
            "transform",
            `translate(${bx.toFixed(1)}, ${by.toFixed(1)})`,
          );
        }

        if (velocityTextRef.current) {
          velocityTextRef.current.textContent = formatVelocityReadout(
            snapshot.velocityMps,
          );
        }

        const vx = snapshot.jointVertex.x * ATLAS_FRAME_WIDTH;
        const vy = snapshot.jointVertex.y * ATLAS_FRAME_HEIGHT;
        const rax = snapshot.jointRayA.x * ATLAS_FRAME_WIDTH;
        const ray = snapshot.jointRayA.y * ATLAS_FRAME_HEIGHT;
        const rbx = snapshot.jointRayB.x * ATLAS_FRAME_WIDTH;
        const rby = snapshot.jointRayB.y * ATLAS_FRAME_HEIGHT;

        if (jointRayARef.current) {
          jointRayARef.current.setAttribute("x1", vx.toFixed(1));
          jointRayARef.current.setAttribute("y1", vy.toFixed(1));
          jointRayARef.current.setAttribute("x2", rax.toFixed(1));
          jointRayARef.current.setAttribute("y2", ray.toFixed(1));
        }

        if (jointRayBRef.current) {
          jointRayBRef.current.setAttribute("x1", vx.toFixed(1));
          jointRayBRef.current.setAttribute("y1", vy.toFixed(1));
          jointRayBRef.current.setAttribute("x2", rbx.toFixed(1));
          jointRayBRef.current.setAttribute("y2", rby.toFixed(1));
        }

        if (jointVertexRef.current) {
          jointVertexRef.current.setAttribute("cx", vx.toFixed(1));
          jointVertexRef.current.setAttribute("cy", vy.toFixed(1));
        }

        if (jointArcRef.current) {
          jointArcRef.current.setAttribute(
            "d",
            buildJointAngleArcPath(
              snapshot.jointVertex,
              snapshot.jointRayA,
              snapshot.jointRayB,
              profile.joint.arcRadiusPx,
            ),
          );
        }

        if (angleTextRef.current) {
          const angleLabel = copyRef.current[nextLiftId].angleLabel;
          angleTextRef.current.textContent = `${angleLabel} ${snapshot.jointAngleDeg}°`;
        }
      },
    }),
    [],
  );

  const profile = ATLAS_LIFT_PROFILES[liftId];
  const liftCopy = copyByLift[liftId];
  const initialSnapshot = evaluateLiftKinematics(liftId, initialProgress);
  const barPathD = buildBarPathSvg(liftId);

  const startX = profile.startPoint.x * ATLAS_FRAME_WIDTH;
  const startY = profile.startPoint.y * ATLAS_FRAME_HEIGHT;
  const peakX = profile.peakPoint.x * ATLAS_FRAME_WIDTH;
  const peakY = profile.peakPoint.y * ATLAS_FRAME_HEIGHT;

  const barX = initialSnapshot.barX * ATLAS_FRAME_WIDTH;
  const barY = initialSnapshot.barY * ATLAS_FRAME_HEIGHT;
  const initialDashOffset =
    PATH_NORMALIZED_LENGTH * (1 - initialSnapshot.barPathProgress);

  const vx = initialSnapshot.jointVertex.x * ATLAS_FRAME_WIDTH;
  const vy = initialSnapshot.jointVertex.y * ATLAS_FRAME_HEIGHT;
  const rax = initialSnapshot.jointRayA.x * ATLAS_FRAME_WIDTH;
  const ray = initialSnapshot.jointRayA.y * ATLAS_FRAME_HEIGHT;
  const rbx = initialSnapshot.jointRayB.x * ATLAS_FRAME_WIDTH;
  const rby = initialSnapshot.jointRayB.y * ATLAS_FRAME_HEIGHT;
  const initialArcD = buildJointAngleArcPath(
    initialSnapshot.jointVertex,
    initialSnapshot.jointRayA,
    initialSnapshot.jointRayB,
    profile.joint.arcRadiusPx,
  );
  const angleLabelX = profile.joint.labelPosition.x * ATLAS_FRAME_WIDTH;
  const angleLabelY = profile.joint.labelPosition.y * ATLAS_FRAME_HEIGHT;

  return (
    <svg
      aria-hidden="true"
      data-slot="biomechanics-overlay"
      data-lift-id={liftId}
      viewBox={`0 0 ${ATLAS_FRAME_WIDTH} ${ATLAS_FRAME_HEIGHT}`}
      preserveAspectRatio="xMaxYMid slice"
      className="pointer-events-none absolute inset-0 z-10 h-full w-full select-none"
    >
      <defs>
        <filter id={glowFilterId} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Subtle full ghost bar-path trajectory curve */}
      <path
        data-slot="atlas-bar-path-ghost"
        d={barPathD}
        fill="none"
        stroke="color-mix(in srgb, var(--brand) 24%, transparent)"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Glowing active #C8FF00 traveled bar-path trajectory */}
      <path
        ref={activePathRef}
        data-slot="atlas-bar-path-active"
        d={barPathD}
        pathLength={PATH_NORMALIZED_LENGTH}
        fill="none"
        stroke="var(--brand)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={PATH_NORMALIZED_LENGTH}
        style={{ strokeDashoffset: initialDashOffset }}
        filter={`url(#${glowFilterId})`}
      />

      {/* Start and peak path micro-reticles */}
      <g data-slot="atlas-path-anchors">
        <circle
          cx={startX}
          cy={startY}
          r="5"
          fill="none"
          stroke="color-mix(in srgb, var(--brand) 58%, transparent)"
          strokeWidth="1"
        />
        <circle cx={startX} cy={startY} r="2" fill="var(--brand)" />
        <line
          x1={startX - 9}
          y1={startY}
          x2={startX - 5}
          y2={startY}
          stroke="color-mix(in srgb, var(--brand) 50%, transparent)"
          strokeWidth="1"
        />
        <line
          x1={startX + 5}
          y1={startY}
          x2={startX + 9}
          y2={startY}
          stroke="color-mix(in srgb, var(--brand) 50%, transparent)"
          strokeWidth="1"
        />

        <circle
          cx={peakX}
          cy={peakY}
          r="5"
          fill="none"
          stroke="color-mix(in srgb, var(--brand) 42%, transparent)"
          strokeWidth="1"
        />
        <circle
          cx={peakX}
          cy={peakY}
          r="1.8"
          fill="color-mix(in srgb, var(--brand) 70%, transparent)"
        />
      </g>

      {/* Live joint flexion/hinge rays, angle arc, and degree telemetry */}
      <g data-slot="atlas-joint-angle">
        <line
          ref={jointRayARef}
          x1={vx}
          y1={vy}
          x2={rax}
          y2={ray}
          stroke="rgba(243, 244, 239, 0.56)"
          strokeWidth="1"
        />
        <line
          ref={jointRayBRef}
          x1={vx}
          y1={vy}
          x2={rbx}
          y2={rby}
          stroke="rgba(243, 244, 239, 0.56)"
          strokeWidth="1"
        />
        <path
          ref={jointArcRef}
          d={initialArcD}
          fill="none"
          stroke="rgba(243, 244, 239, 0.68)"
          strokeWidth="1"
        />
        <circle
          ref={jointVertexRef}
          cx={vx}
          cy={vy}
          r="2.2"
          fill="rgba(243, 244, 239, 0.85)"
        />
        <text
          ref={angleTextRef}
          data-slot="atlas-angle-readout"
          x={angleLabelX}
          y={angleLabelY}
          textAnchor="middle"
          fill="rgba(243, 244, 239, 0.88)"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "11.5px",
            fontWeight: 500,
            letterSpacing: "0.14em",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {`${liftCopy.angleLabel} ${initialSnapshot.jointAngleDeg}°`}
        </text>
      </g>

      {/* Three razor-thin 1px Swiss leader callouts (desktop clarity, clean negative space) */}
      <g data-slot="atlas-swiss-callouts">
        {profile.callouts.map((leader) => {
          const ax = leader.anchor.x * ATLAS_FRAME_WIDTH;
          const ay = leader.anchor.y * ATLAS_FRAME_HEIGHT;
          const ex = leader.elbow.x * ATLAS_FRAME_WIDTH;
          const ey = leader.elbow.y * ATLAS_FRAME_HEIGHT;
          const tx = leader.end.x * ATLAS_FRAME_WIDTH;
          const ty = leader.end.y * ATLAS_FRAME_HEIGHT;
          const labelX = leader.align === "left" ? tx + 10 : tx - 10;
          const textAnchor = leader.align === "left" ? "start" : "end";

          return (
            <g key={leader.role} data-slot={`atlas-callout-${leader.role}`}>
              <polyline
                points={`${ax.toFixed(1)},${ay.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`}
                fill="none"
                stroke="rgba(243, 244, 239, 0.52)"
                strokeWidth="1"
              />
              <circle
                cx={ax}
                cy={ay}
                r="2.2"
                fill="rgba(243, 244, 239, 0.85)"
              />
              <text
                x={labelX}
                y={ty + 3.5}
                textAnchor={textAnchor}
                fill="rgba(243, 244, 239, 0.88)"
                style={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "11px",
                  fontWeight: 500,
                  letterSpacing: "0.14em",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {liftCopy.callouts[leader.role]}
              </text>
            </g>
          );
        })}
      </g>

      {/* Moving 8px #C8FF00 target crosshair + floating live velocity telemetry */}
      <g
        ref={crosshairGroupRef}
        data-slot="atlas-bar-crosshair"
        transform={`translate(${barX.toFixed(1)}, ${barY.toFixed(1)})`}
      >
        <circle
          cx="0"
          cy="0"
          r="9"
          fill="color-mix(in srgb, var(--brand) 16%, transparent)"
          stroke="var(--brand)"
          strokeWidth="1.25"
        />
        <circle
          cx="0"
          cy="0"
          r="4"
          fill="var(--brand)"
          filter="url(#atlas-lime-glow)"
        />
        <line
          x1="-14"
          y1="0"
          x2="-9"
          y2="0"
          stroke="var(--brand)"
          strokeWidth="1"
        />
        <line
          x1="9"
          y1="0"
          x2="14"
          y2="0"
          stroke="var(--brand)"
          strokeWidth="1"
        />
        <line
          x1="0"
          y1="-14"
          x2="0"
          y2="-9"
          stroke="var(--brand)"
          strokeWidth="1"
        />
        <line
          x1="0"
          y1="9"
          x2="0"
          y2="14"
          stroke="var(--brand)"
          strokeWidth="1"
        />
        <text
          ref={velocityTextRef}
          data-slot="atlas-velocity-readout"
          x="18"
          y="4"
          textAnchor="start"
          fill="var(--foreground)"
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: "12.5px",
            fontWeight: 500,
            letterSpacing: "0.06em",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {formatVelocityReadout(initialSnapshot.velocityMps)}
        </text>
      </g>
    </svg>
  );
});
