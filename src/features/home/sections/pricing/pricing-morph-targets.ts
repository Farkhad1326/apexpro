import {
  PRICING_TIER_MAP,
  type BillingCadence,
  type PricingModuleId,
  type PricingTierId,
} from "@/features/home/sections/pricing/pricing-data";

/** Interleaved floats per particle in each morph-target VBO: `[x, y, z, accentWeight]`. */
export const TARGET_STRIDE_FLOATS = 4;

/** Interleaved floats per particle in the static metadata VBO: `[seed, sizeBias, columnIndex]`. */
export const META_STRIDE_FLOATS = 3;

/**
 * Normalized X centers of the 5 architectural capacity peaks, mapping 1:1 to
 * the 5 evenly spaced module columns (`10%, 30%, 50%, 70%, 90%`).
 */
export const CAPACITY_PEAK_CENTERS_X: readonly [
  number,
  number,
  number,
  number,
  number,
] = [-1.6, -0.8, 0.0, 0.8, 1.6] as const;

export type MorphTargetKey =
  `field:${PricingTierId}:${BillingCadence}` | `module:${PricingModuleId}`;

export function resolveMorphTargetKey(
  tierId: PricingTierId,
  cadence: BillingCadence,
  activeModuleId: PricingModuleId | null,
): MorphTargetKey {
  if (activeModuleId) {
    return `module:${activeModuleId}`;
  }
  return `field:${tierId}:${cadence}`;
}

/** Fast deterministic PRNG (Mulberry32) so particle buffers are 100% reproducible. */
function createPrng(initialSeed: number): () => number {
  let seed = initialSeed | 0;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writePoint(
  out: Float32Array,
  index: number,
  x: number,
  y: number,
  z: number,
  accentWeight: number,
): void {
  const base = index * TARGET_STRIDE_FLOATS;
  out[base] = x;
  out[base + 1] = y;
  out[base + 2] = z;
  out[base + 3] = Math.min(1, Math.max(0, accentWeight));
}

function sampleSegmentPoint(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  t: number,
  jitter: number,
  rand: () => number,
): readonly [number, number, number] {
  return [
    ax + (bx - ax) * t + (rand() - 0.5) * jitter,
    ay + (by - ay) * t + (rand() - 0.5) * jitter,
    az + (bz - az) * t + (rand() - 0.5) * jitter,
  ];
}

/**
 * Generates static per-particle metadata `[seed, sizeBias, columnIndex]` used
 * across all morph targets for deterministic curl-noise vortices, optical bokeh
 * size variation, and resting column alignment.
 */
export function buildParticleMetaBuffer(
  count: number,
  seed = 0x51a7c29f,
): Float32Array {
  if (!Number.isFinite(count) || count <= 0) {
    return new Float32Array(0);
  }
  const safeCount = Math.floor(count);
  const out = new Float32Array(safeCount * META_STRIDE_FLOATS);
  const rand = createPrng(seed);

  for (let i = 0; i < safeCount; i += 1) {
    const base = i * META_STRIDE_FLOATS;
    out[base] = rand();
    out[base + 1] = 0.72 + rand() * 0.62;
    out[base + 2] = i % 5;
  }
  return out;
}

/**
 * Evaluates the resting 5-Peak System Capacity topographic height and ridge
 * energy at `(x, z)` for a given tier and billing cadence.
 */
function evaluateCapacitySurface(
  x: number,
  z: number,
  tierId: PricingTierId,
  cadence: BillingCadence,
): Readonly<{ y: number; ridgeEnergy: number; dominantPeakAmp: number }> {
  const tier = PRICING_TIER_MAP[tierId];
  const isAnnual = cadence === "annual";
  const zSpan = isAnnual ? 1.05 : 0.48;
  const zEnvelope = Math.exp(-Math.pow((z + 0.08) / (zSpan * 1.05), 2));

  let totalElevation = 0;
  let dominantPeakAmp = 0;
  let maxLocalPeak = 0;

  for (let k = 0; k < 5; k += 1) {
    const center = CAPACITY_PEAK_CENTERS_X[k] ?? 0;
    const amp = tier.peakAmplitudes[k] ?? 0.04;
    const dx = x - center;

    // Sharp Porsche wind-tunnel primary crest + softer sculpted shoulder
    const primaryBell = Math.exp(-(dx * dx) / 0.072);
    const shoulderBell = Math.exp(-(dx * dx) / 0.19) * 0.22;

    // Annual mode stretches progressive longitudinal periodization undulations along Z
    const waveMod = isAnnual
      ? 0.86 + 0.16 * Math.cos(z * 3.8 - k * 0.75)
      : 0.94 + 0.06 * Math.cos(z * 4.5 + k * 0.6);

    const contribution =
      amp * (primaryBell + shoulderBell) * zEnvelope * waveMod;
    totalElevation += contribution;

    if (primaryBell > 0.25 && amp > dominantPeakAmp) {
      dominantPeakAmp = amp;
    }
    if (contribution > maxLocalPeak) {
      maxLocalPeak = contribution;
    }
  }

  // Subtle floor ripple keeps dormant graphite zones tactile and architectural
  const floorRipple =
    Math.sin(x * 4.2 + z * 2.4) * 0.014 + Math.cos(z * 6.0) * 0.01;
  const y = -0.46 + totalElevation * 0.82 + floorRipple;
  const ridgeEnergy = Math.min(1, maxLocalPeak * 1.18);

  return { y, ridgeEnergy, dominantPeakAmp };
}

/**
 * State A — Resting Mode: 5-Peak System Capacity Field.
 * - `base`: zone 01 + low baseline zone 04 rise gently in cold titanium-silver;
 *   locked zones 02, 03, 05 flatten into a calm dormant dark-graphite contour grid.
 * - `athlete`: zones 01–04 surge into dramatic titanium + `#C8FF00` kinetic ridges
 *   with rising micro-sparks; zone 05 stays dormant.
 * - `coach`: all 5 zones ignite AND an elevated parallel upper sync-plane emerges
 *   with vertical `#C8FF00` telemetry particle pillars linking Coach ↔ Athlete.
 * - `annual` stretches Z-axis macrocycle depth (`W04 → W52`) vs compact `monthly` (`W04`).
 */
export function buildCapacityFieldTarget(
  count: number,
  tierId: PricingTierId,
  cadence: BillingCadence,
  seed = 0x1b4f89a3,
): Float32Array {
  if (!Number.isFinite(count) || count <= 0) {
    return new Float32Array(0);
  }
  const safeCount = Math.floor(count);
  const out = new Float32Array(safeCount * TARGET_STRIDE_FLOATS);
  const rand = createPrng(seed);
  const tier = PRICING_TIER_MAP[tierId];
  const isAnnual = cadence === "annual";
  const zMin = isAnnual ? -1.16 : -0.48;
  const zMax = isAnnual ? 0.88 : 0.44;
  const zRange = zMax - zMin;

  const contourCount = Math.floor(safeCount * 0.72);
  const meridianCount = Math.floor(safeCount * 0.16);
  const upperCount = safeCount - contourCount - meridianCount;

  // 1) Primary Iso-Topographic Contour Lattice (72%)
  const numRows = isAnnual ? 62 : 42;
  const colsPerRow = Math.max(1, Math.ceil(contourCount / numRows));

  for (let i = 0; i < contourCount; i += 1) {
    const row = Math.floor(i / colsPerRow);
    const col = i % colsPerRow;
    const u = colsPerRow > 1 ? col / (colsPerRow - 1) : 0.5;
    const v = numRows > 1 ? row / (numRows - 1) : 0.5;

    const x = -2.0 + u * 4.0 + (rand() - 0.5) * 0.012;
    const z = zMin + v * zRange + (rand() - 0.5) * 0.012;
    const sample = evaluateCapacitySurface(x, z, tierId, cadence);

    let accent = 0.04;
    if (sample.dominantPeakAmp >= 0.12) {
      if (tierId === "base") {
        // Cold titanium-silver calibration on Base tier (zero overstated lime)
        accent = 0.2 + sample.ridgeEnergy * 0.3;
      } else {
        // Sculpted titanium flanks rising into crisp #C8FF00 kinetic crests
        accent =
          sample.ridgeEnergy > 0.54
            ? 0.64 + (sample.ridgeEnergy - 0.54) * 0.76
            : 0.24 + sample.ridgeEnergy * 0.52;
      }
    } else {
      // Dormant locked graphite contour line
      accent = 0.04 + (row % 4 === 0 ? 0.05 : 0.01);
    }

    writePoint(out, i, x, sample.y, z, accent);
  }

  // 2) Longitudinal Architectural Meridians aligned directly to the 5 module columns (16%)
  for (let j = 0; j < meridianCount; j += 1) {
    const idx = contourCount + j;
    const colIdx = j % 5;
    const peakX = CAPACITY_PEAK_CENTERS_X[colIdx] ?? 0;
    const amp = tier.peakAmplitudes[colIdx] ?? 0.04;

    // 3 fine spine lines per column: center spine + ±0.16 shoulder lines
    const subLane = ((j / 5) | 0) % 3;
    const laneOffset = (subLane - 1) * 0.15;
    const x = peakX + laneOffset + (rand() - 0.5) * 0.008;
    const z = zMin + rand() * zRange;
    const sample = evaluateCapacitySurface(x, z, tierId, cadence);

    let accent = 0.06;
    if (amp >= 0.12) {
      accent =
        tierId === "base"
          ? 0.26 + sample.ridgeEnergy * 0.24
          : subLane === 1 && sample.ridgeEnergy > 0.45
            ? 0.78 + sample.ridgeEnergy * 0.2
            : 0.34 + sample.ridgeEnergy * 0.34;
    }

    writePoint(out, idx, x, sample.y + 0.008, z, accent);
  }

  // 3) Tier-Specific Upper Kinetic Layer (12%)
  for (let k = 0; k < upperCount; k += 1) {
    const idx = contourCount + meridianCount + k;

    if (tier.hasUpperSyncPlane) {
      // Coach & Lab: Elevated parallel upper sync-plane + 5 vertical #C8FF00 bridge pillars
      if (k < upperCount * 0.64) {
        // Upper parallel coordinate plane hovering at y = +0.58
        const planeCols = 50;
        const pRow = Math.floor(k / planeCols);
        const pCol = k % planeCols;
        const totalPlaneRows = Math.max(
          1,
          Math.ceil((upperCount * 0.64) / planeCols),
        );
        const ux = pCol / (planeCols - 1);
        const vz = totalPlaneRows > 1 ? pRow / (totalPlaneRows - 1) : 0.5;
        const x = -1.92 + ux * 3.84 + (rand() - 0.5) * 0.014;
        const z = zMin * 0.84 + vz * (zRange * 0.84) + (rand() - 0.5) * 0.014;
        const ripple = Math.sin(x * 2.5 + z * 2.1) * 0.018;

        // Bright #C8FF00 sync nodes directly above the 5 column centers
        let nearColumn = 0;
        for (let c = 0; c < 5; c += 1) {
          const distC = Math.abs(x - (CAPACITY_PEAK_CENTERS_X[c] ?? 0));
          nearColumn = Math.max(nearColumn, Math.exp(-(distC * distC) / 0.018));
        }
        const accent = nearColumn > 0.45 ? 0.74 + nearColumn * 0.24 : 0.3;
        writePoint(out, idx, x, 0.58 + ripple, z, accent);
      } else {
        // 5 vertical #C8FF00 particle telemetry pillars bridging lower peaks <-> upper plane
        const colIdx = k % 5;
        const peakX = CAPACITY_PEAK_CENTERS_X[colIdx] ?? 0;
        const zOff = (rand() - 0.5) * 0.14;
        const baseSurf = evaluateCapacitySurface(peakX, zOff, tierId, cadence);
        const hT = rand();
        const angle = hT * Math.PI * 6.0 + colIdx * 1.25;
        const spiralR = 0.022 + Math.sin(hT * Math.PI) * 0.026;
        const x = peakX + Math.cos(angle) * spiralR;
        const z = zOff + Math.sin(angle) * spiralR;
        const y = baseSurf.y + 0.02 + hT * (0.58 - baseSurf.y);
        writePoint(out, idx, x, y, z, 0.86 + rand() * 0.14);
      }
    } else if (tierId === "athlete") {
      // Athlete: crisp rising kinetic #C8FF00 sparks lifting off active peaks 01-04
      const activeCol = k % 4;
      const peakX = CAPACITY_PEAK_CENTERS_X[activeCol] ?? 0;
      const spreadX = (rand() - 0.5) * 0.32;
      const spreadZ = (rand() - 0.5) * (isAnnual ? 0.95 : 0.48);
      const surf = evaluateCapacitySurface(
        peakX + spreadX,
        spreadZ,
        tierId,
        cadence,
      );
      const lift = 0.04 + Math.pow(rand(), 1.65) * 0.34;
      const accent = 0.74 + (1 - lift / 0.38) * 0.24;
      writePoint(out, idx, peakX + spreadX, surf.y + lift, spreadZ, accent);
    } else {
      // Base: calm cold-silver baseline datum accents beneath zone 01 and zone 04
      const colIdx = k % 3 === 0 ? 3 : 0;
      const peakX = CAPACITY_PEAK_CENTERS_X[colIdx] ?? 0;
      const sx = peakX + (rand() - 0.5) * 0.34;
      const sz = (rand() - 0.5) * (isAnnual ? 0.85 : 0.44);
      const surf = evaluateCapacitySurface(sx, sz, tierId, cadence);
      const lift = 0.02 + rand() * 0.12;
      writePoint(out, idx, sx, surf.y + lift, sz, 0.28 + rand() * 0.16);
    }
  }

  return out;
}

/**
 * Sculpture 01 (`atlas`) — 3D Calibrated Olympic Barbell & Biomechanical Arc.
 * Central knurled steel shaft + symmetrical stepped competition weight plates
 * with outer calibration rims + sweeping 180° biomechanical calibration arc.
 */
export function buildAtlasSculptureTarget(
  count: number,
  seed = 0x2c91e417,
): Float32Array {
  if (!Number.isFinite(count) || count <= 0) {
    return new Float32Array(0);
  }
  const safeCount = Math.floor(count);
  const out = new Float32Array(safeCount * TARGET_STRIDE_FLOATS);
  const rand = createPrng(seed);

  const shaftCount = Math.floor(safeCount * 0.19);
  const platesCount = Math.floor(safeCount * 0.47);
  const arcCount = safeCount - shaftCount - platesCount;

  const barY = -0.1;
  let cursor = 0;

  // 1) Central precision steel shaft, knurling bands & inner collar stops
  for (let i = 0; i < shaftCount; i += 1) {
    const roll = rand();
    let x: number;
    let radius: number;
    let accent = 0.34;

    if (roll < 0.16) {
      // Machined inner sleeve collar flanges at |x| = 0.67
      const side = rand() < 0.5 ? -1 : 1;
      x = side * (0.655 + rand() * 0.035);
      radius = 0.056 + (rand() - 0.5) * 0.008;
      accent = 0.78;
    } else if (roll < 0.54) {
      // Dense knurling grip zones on central bar
      const side = rand() < 0.5 ? -1 : 1;
      x = side * (0.14 + rand() * 0.46);
      radius = 0.028;
      accent = 0.44;
    } else {
      // Full Olympic shaft & sleeves
      x = -1.32 + rand() * 2.64;
      radius = Math.abs(x) > 0.68 ? 0.042 : 0.026;
      accent = 0.32;
    }

    const theta = rand() * Math.PI * 2;
    const y = barY + Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;
    writePoint(out, cursor, x, y, z, accent);
    cursor += 1;
  }

  // 2) Symmetrical stepped competition calibrated weight plates (3 per side)
  const plateSpecs = [
    {
      xCenter: 0.755,
      halfThick: 0.032,
      outerR: 0.45,
      innerR: 0.06,
      limeRim: true,
    },
    {
      xCenter: 0.845,
      halfThick: 0.028,
      outerR: 0.38,
      innerR: 0.06,
      limeRim: false,
    },
    {
      xCenter: 0.928,
      halfThick: 0.024,
      outerR: 0.3,
      innerR: 0.06,
      limeRim: false,
    },
  ] as const;

  for (let i = 0; i < platesCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const plateRoll = rand();
    const plate =
      plateRoll < 0.44
        ? plateSpecs[0]
        : plateRoll < 0.76
          ? plateSpecs[1]
          : plateSpecs[2];

    const theta = rand() * Math.PI * 2;
    const subRoll = rand();
    let xLocal: number;
    let r: number;
    let accent: number;

    if (subRoll < 0.52) {
      // Crisp outer competition beveled rim (high silhouette density)
      r = plate.outerR - rand() * 0.018;
      xLocal = (rand() - 0.5) * 2 * plate.halfThick;
      accent = plate.limeRim ? 0.88 + rand() * 0.12 : 0.44 + rand() * 0.1;
    } else if (subRoll < 0.78) {
      // Calibrated inner lip & concentric dish groove
      const ringChoice = rand() < 0.5 ? 0.76 : 0.46;
      r = plate.outerR * ringChoice + (rand() - 0.5) * 0.012;
      xLocal = (rand() < 0.5 ? -1 : 1) * plate.halfThick;
      accent = plate.limeRim && ringChoice > 0.6 ? 0.72 : 0.34;
    } else {
      // Plate face radial spokes + steel hub bore
      r = plate.innerR + Math.sqrt(rand()) * (plate.outerR - plate.innerR);
      xLocal = (rand() < 0.5 ? -1 : 1) * plate.halfThick;
      accent = r < 0.12 ? 0.5 : 0.24;
    }

    const x = side * (plate.xCenter + xLocal);
    const y = barY + Math.cos(theta) * r;
    const z = Math.sin(theta) * r;
    writePoint(out, cursor, x, y, z, accent);
    cursor += 1;
  }

  // 3) 180° Biomechanical Range-of-Motion Calibration Arc + radial degree ticks
  const arcTiltX = 0.22;
  const cosT = Math.cos(arcTiltX);
  const sinT = Math.sin(arcTiltX);

  for (let i = 0; i < arcCount; i += 1) {
    const roll = rand();
    let ax: number;
    let ay: number;
    let az: number;
    let accent: number;

    if (roll < 0.62) {
      // Primary & secondary concentric precision arcs (10°..170°)
      const deg = 10 + rand() * 160;
      const rad = (deg * Math.PI) / 180;
      const radius = rand() < 0.66 ? 0.94 : 0.87;
      ax = Math.cos(rad) * radius;
      ay = Math.sin(rad) * radius - 0.26;
      az = -0.14 + (rand() - 0.5) * 0.012;
      // Peak biomechanical zone around 70°..110° glows crisp #C8FF00
      const apexEnergy = Math.exp(-Math.pow((deg - 90) / 24, 2));
      accent = apexEnergy > 0.42 ? 0.72 + apexEnergy * 0.26 : 0.32;
    } else {
      // Precision radial degree ticks every 15° across the calibration arc
      const tickIdx = Math.floor(rand() * 11);
      const deg = 15 + tickIdx * 15;
      const rad = (deg * Math.PI) / 180;
      const isMajor = tickIdx % 2 === 1;
      const rStart = isMajor ? 0.8 : 0.84;
      const rEnd = isMajor ? 0.99 : 0.95;
      const r = rStart + rand() * (rEnd - rStart);
      ax = Math.cos(rad) * r;
      ay = Math.sin(rad) * r - 0.26;
      az = -0.14;
      accent = tickIdx === 5 ? 0.96 : isMajor ? 0.74 : 0.4;
    }

    // Subtle 3D pitch tilt for unmistakable depth
    const ry = ay * cosT - az * sinT;
    const rz = ay * sinT + az * cosT;
    writePoint(out, cursor, ax, ry, rz, accent);
    cursor += 1;
  }

  return out;
}

/**
 * Sculpture 02 (`builder`) — 3D Progressive Overload Periodization Matrix.
 * 5 structured isometric ascending training-block monoliths (`W1 → W4 → W8 → W12 → Deload`)
 * connected by a luminous `#C8FF00` progressive-load 3D trajectory spline.
 */
export function buildBuilderSculptureTarget(
  count: number,
  seed = 0x3f22b7d1,
): Float32Array {
  if (!Number.isFinite(count) || count <= 0) {
    return new Float32Array(0);
  }
  const safeCount = Math.floor(count);
  const out = new Float32Array(safeCount * TARGET_STRIDE_FLOATS);
  const rand = createPrng(seed);

  const blocks = [
    { x: -1.04, z: 0.22, h: 0.36, w: 0.16, d: 0.16, peak: false }, // W1
    { x: -0.52, z: 0.11, h: 0.58, w: 0.16, d: 0.16, peak: false }, // W4
    { x: 0.0, z: 0.0, h: 0.82, w: 0.16, d: 0.16, peak: true }, // W8
    { x: 0.52, z: -0.11, h: 1.08, w: 0.16, d: 0.16, peak: true }, // W12 Peak
    { x: 1.04, z: -0.22, h: 0.54, w: 0.16, d: 0.16, peak: false }, // Deload
  ] as const;

  const baseY = -0.56;
  const monolithCount = Math.floor(safeCount * 0.68);
  const trajectoryCount = Math.floor(safeCount * 0.2);
  const datumCount = safeCount - monolithCount - trajectoryCount;

  type BoxEdge = readonly [
    readonly [number, number, number],
    readonly [number, number, number],
  ];

  const fallbackBoxEdge: BoxEdge = [
    [-1, 0, -1],
    [1, 0, -1],
  ];

  // Box edges defined as pairs of corner signs [sx, sy, sz] where sy in {0, 1}
  const boxEdges: readonly BoxEdge[] = [
    // Bottom 4
    fallbackBoxEdge,
    [
      [1, 0, -1],
      [1, 0, 1],
    ],
    [
      [1, 0, 1],
      [-1, 0, 1],
    ],
    [
      [-1, 0, 1],
      [-1, 0, -1],
    ],
    // Top 4
    [
      [-1, 1, -1],
      [1, 1, -1],
    ],
    [
      [1, 1, -1],
      [1, 1, 1],
    ],
    [
      [1, 1, 1],
      [-1, 1, 1],
    ],
    [
      [-1, 1, 1],
      [-1, 1, -1],
    ],
    // Vertical 4
    [
      [-1, 0, -1],
      [-1, 1, -1],
    ],
    [
      [1, 0, -1],
      [1, 1, -1],
    ],
    [
      [1, 0, 1],
      [1, 1, 1],
    ],
    [
      [-1, 0, 1],
      [-1, 1, 1],
    ],
  ];

  let cursor = 0;

  // 1) 5 Isometric Periodization Monoliths (wireframe edges + micro-session strata)
  for (let i = 0; i < monolithCount; i += 1) {
    const block = blocks[i % blocks.length] ?? blocks[0];
    const roll = rand();

    if (roll < 0.66) {
      // Crisp 12-edge architectural wireframe
      const edge =
        boxEdges[Math.floor(rand() * boxEdges.length)] ?? fallbackBoxEdge;
      const [a, b] = edge;
      const t = rand();
      const [px, py, pz] = sampleSegmentPoint(
        block.x + a[0] * block.w,
        baseY + a[1] * block.h,
        block.z + a[2] * block.d,
        block.x + b[0] * block.w,
        baseY + b[1] * block.h,
        block.z + b[2] * block.d,
        t,
        0.008,
        rand,
      );
      const isTopEdge = a[1] === 1 && b[1] === 1;
      const accent = isTopEdge
        ? block.peak
          ? 0.9
          : 0.68
        : block.peak
          ? 0.44 + ((py - baseY) / block.h) * 0.24
          : 0.34;
      writePoint(out, cursor, px, py, pz, accent);
    } else if (roll < 0.88) {
      // Horizontal training-block session stratum bands wrapping each monolith
      const numStrata = Math.max(2, Math.round(block.h * 7));
      const stratum = Math.floor(rand() * numStrata);
      const sy = baseY + ((stratum + 0.5) / numStrata) * block.h;
      const side = Math.floor(rand() * 4);
      const along = (rand() - 0.5) * 2;
      const px =
        side === 0 || side === 2
          ? block.x + along * block.w
          : block.x + (side === 1 ? block.w : -block.w);
      const pz =
        side === 1 || side === 3
          ? block.z + along * block.d
          : block.z + (side === 0 ? -block.d : block.d);
      writePoint(out, cursor, px, sy, pz, 0.24 + (stratum / numStrata) * 0.2);
    } else {
      // Top cap diagonal architectural cross-hatch
      const u = (rand() - 0.5) * 2 * block.w;
      const v = (rand() - 0.5) * 2 * block.d;
      writePoint(
        out,
        cursor,
        block.x + u,
        baseY + block.h,
        block.z + v,
        block.peak ? 0.82 : 0.48,
      );
    }
    cursor += 1;
  }

  // 2) Luminous #C8FF00 Progressive-Load Trajectory Vector + Crest Anchor Rings
  for (let i = 0; i < trajectoryCount; i += 1) {
    if (i < trajectoryCount * 0.72) {
      // Piecewise smooth elevated spline linking all 5 block crests
      const segIdx = Math.floor(rand() * (blocks.length - 1));
      const b0 = blocks[segIdx] ?? blocks[0];
      const b1 = blocks[segIdx + 1] ?? blocks[1];
      const t = rand();
      const arch = Math.sin(t * Math.PI) * 0.065;
      const px = b0.x + (b1.x - b0.x) * t;
      const py =
        baseY + 0.13 + b0.h + (b1.h - b0.h) * (t * t * (3 - 2 * t)) + arch;
      const pz = b0.z + (b1.z - b0.z) * t;
      writePoint(
        out,
        cursor,
        px + (rand() - 0.5) * 0.012,
        py + (rand() - 0.5) * 0.012,
        pz + (rand() - 0.5) * 0.012,
        0.88 + rand() * 0.12,
      );
    } else {
      // Precision glowing beacon rings suspended above each block apex
      const block = blocks[i % blocks.length] ?? blocks[0];
      const theta = rand() * Math.PI * 2;
      const r = 0.06 + rand() * 0.012;
      const px = block.x + Math.cos(theta) * r;
      const py = baseY + block.h + 0.13;
      const pz = block.z + Math.sin(theta) * r;
      writePoint(out, cursor, px, py, pz, 0.94);
    }
    cursor += 1;
  }

  // 3) Grounded Swiss Floor Datum Axis & Scale Ticks
  for (let i = 0; i < datumCount; i += 1) {
    const roll = rand();
    if (roll < 0.55) {
      const t = rand();
      const px = -1.32 + t * 2.64;
      const pz = 0.36 - t * 0.54;
      writePoint(out, cursor, px, baseY - 0.02, pz, 0.22);
    } else {
      const block = blocks[i % blocks.length] ?? blocks[0];
      const spread = (rand() - 0.5) * 0.65;
      writePoint(
        out,
        cursor,
        block.x + (rand() - 0.5) * 0.01,
        baseY - 0.02,
        block.z + spread,
        0.2,
      );
    }
    cursor += 1;
  }

  return out;
}

/**
 * Sculpture 03 (`nutrition`) — 3D Circadian Metabolic Ring & Tri-Macro Molecular Helix.
 * Outer calibrated 24-hour circadian orbit bezel enclosing an interlocking
 * 3-strand helical macro-energy core (Protein / Carbs / Fats harmonic flow).
 */
export function buildNutritionSculptureTarget(
  count: number,
  seed = 0x4a78c105,
): Float32Array {
  if (!Number.isFinite(count) || count <= 0) {
    return new Float32Array(0);
  }
  const safeCount = Math.floor(count);
  const out = new Float32Array(safeCount * TARGET_STRIDE_FLOATS);
  const rand = createPrng(seed);

  const ringCount = Math.floor(safeCount * 0.36);
  const helixCount = Math.floor(safeCount * 0.48);
  const sparkCount = safeCount - ringCount - helixCount;

  // Ring 3D orientation (clean sculptural tilt)
  const rx = 0.34;
  const rz = -0.22;
  const crx = Math.cos(rx);
  const srx = Math.sin(rx);
  const crz = Math.cos(rz);
  const srz = Math.sin(rz);

  const tiltRingPoint = (
    x: number,
    y: number,
    z: number,
  ): readonly [number, number, number] => {
    const y1 = y * crx - z * srx;
    const z1 = y * srx + z * crx;
    const x2 = x * crz - y1 * srz;
    const y2 = x * srz + y1 * crz;
    return [x2, y2, z1];
  };

  let cursor = 0;

  // 1) Outer 24-Hour Circadian Calibrated Orbit Ring + 24 hourly ticks
  for (let i = 0; i < ringCount; i += 1) {
    const roll = rand();
    let lx: number;
    let ly: number;
    let lz: number;
    let accent: number;

    if (roll < 0.64) {
      // Precision dual-rail circadian orbit bezel
      const theta = rand() * Math.PI * 2;
      const isOuter = rand() < 0.6;
      const r = (isOuter ? 0.86 : 0.79) + (rand() - 0.5) * 0.01;
      lx = Math.cos(theta) * r;
      ly = Math.sin(theta) * r;
      lz = (rand() - 0.5) * 0.024;
      // Active metabolic circadian arc (top-right feeding/training window)
      const activeArc = theta > 0.15 && theta < 2.35;
      accent = activeArc && isOuter ? 0.84 : 0.36;
    } else {
      // 24 calibrated circadian hourly radial ticks (4 cardinal anchors in #C8FF00)
      const hour = Math.floor(rand() * 24);
      const theta = (hour / 24) * Math.PI * 2;
      const isCardinal = hour % 6 === 0;
      const r0 = isCardinal ? 0.72 : 0.77;
      const r1 = isCardinal ? 0.94 : 0.89;
      const r = r0 + rand() * (r1 - r0);
      lx = Math.cos(theta) * r;
      ly = Math.sin(theta) * r;
      lz = (rand() - 0.5) * 0.012;
      accent = isCardinal ? 0.96 : 0.44;
    }

    const [px, py, pz] = tiltRingPoint(lx, ly, lz);
    writePoint(out, cursor, px, py, pz, accent);
    cursor += 1;
  }

  // 2) Interlocking Tri-Macro 3-Strand Molecular Helix (Protein / Carbs / Fats)
  const helixTurns = 2.25;
  const helixHalfH = 0.56;

  for (let i = 0; i < helixCount; i += 1) {
    const roll = rand();
    if (roll < 0.78) {
      // 3 distinct harmonic strands offset by 120°
      const strand = i % 3;
      const u = rand(); // 0..1 bottom to top
      const y = -helixHalfH + u * (helixHalfH * 2);
      const env = 1.0 - 0.32 * Math.pow(y / helixHalfH, 2);
      const r = 0.27 * env;
      const phase = u * Math.PI * 2 * helixTurns + (strand * Math.PI * 2) / 3;
      const tubeR = rand() * 0.022;
      const tubeA = rand() * Math.PI * 2;

      const px = Math.cos(phase) * r + Math.cos(tubeA) * tubeR;
      const pz = Math.sin(phase) * r + Math.sin(tubeA) * tubeR;
      const py = y + (rand() - 0.5) * 0.012;

      const accent =
        strand === 0
          ? 0.86 + rand() * 0.14 // Protein kinetic #C8FF00 strand
          : strand === 1
            ? 0.44 // Carbs bright titanium
            : 0.3; // Fats cool silver
      writePoint(out, cursor, px, py, pz, accent);
    } else {
      // Molecular cross-rungs linking adjacent macro strands
      const rungCount = 18;
      const rung = Math.floor(rand() * rungCount);
      const u = (rung + 0.5) / rungCount;
      const y = -helixHalfH + u * (helixHalfH * 2);
      const env = 1.0 - 0.32 * Math.pow(y / helixHalfH, 2);
      const r = 0.27 * env;
      const sA = rung % 3;
      const sB = (sA + 1) % 3;
      const pA = u * Math.PI * 2 * helixTurns + (sA * Math.PI * 2) / 3;
      const pB = u * Math.PI * 2 * helixTurns + (sB * Math.PI * 2) / 3;
      const t = rand();
      const px = Math.cos(pA) * r + (Math.cos(pB) * r - Math.cos(pA) * r) * t;
      const pz = Math.sin(pA) * r + (Math.sin(pB) * r - Math.sin(pA) * r) * t;
      writePoint(out, cursor, px, y, pz, sA === 0 ? 0.68 : 0.34);
    }
    cursor += 1;
  }

  // 3) Orbiting Metabolic Energy Micro-Sparks
  for (let i = 0; i < sparkCount; i += 1) {
    const orbitIdx = i % 3;
    const theta = rand() * Math.PI * 2;
    const radius = 0.44 + orbitIdx * 0.1 + (rand() - 0.5) * 0.03;
    const ox = Math.cos(theta) * radius;
    const oy = Math.sin(theta) * radius * 0.48;
    const oz = Math.sin(theta + orbitIdx * 1.1) * radius * 0.65;
    const accent = rand() < 0.48 ? 0.88 : 0.38;
    writePoint(out, cursor, ox, oy, oz, accent);
    cursor += 1;
  }

  return out;
}

/**
 * Sculpture 04 (`vault`) — 3D Faceted 1RM Apex Prism & Ascending Peak Lattice.
 * Razor-sharp architectural crystalline octahedron vault with internal core
 * lattice, surrounded by 3 concentric ascending 1RM milestone rings and upward
 * kinetic record particles.
 */
export function buildVaultSculptureTarget(
  count: number,
  seed = 0x62d4a8e3,
): Float32Array {
  if (!Number.isFinite(count) || count <= 0) {
    return new Float32Array(0);
  }
  const safeCount = Math.floor(count);
  const out = new Float32Array(safeCount * TARGET_STRIDE_FLOATS);
  const rand = createPrng(seed);

  const prismCount = Math.floor(safeCount * 0.52);
  const ringsCount = Math.floor(safeCount * 0.34);
  const sparksCount = safeCount - prismCount - ringsCount;

  // Faceted octahedron vertices (45° azimuth rotation for monumental diamond silhouette)
  const apexTop: readonly [number, number, number] = [0, 0.72, 0];
  const apexBot: readonly [number, number, number] = [0, -0.6, 0];
  const eqR = 0.56;
  const eqY = -0.02;
  const eqVerts: readonly (readonly [number, number, number])[] = [
    [eqR * Math.SQRT1_2, eqY, eqR * Math.SQRT1_2],
    [-eqR * Math.SQRT1_2, eqY, eqR * Math.SQRT1_2],
    [-eqR * Math.SQRT1_2, eqY, -eqR * Math.SQRT1_2],
    [eqR * Math.SQRT1_2, eqY, -eqR * Math.SQRT1_2],
  ];

  const prismEdges: readonly [
    readonly [number, number, number],
    readonly [number, number, number],
    boolean,
  ][] = [
    // Upper 4 apex ridges (luminous #C8FF00)
    [apexTop, eqVerts[0]!, true],
    [apexTop, eqVerts[1]!, true],
    [apexTop, eqVerts[2]!, true],
    [apexTop, eqVerts[3]!, true],
    // Equatorial 4 belt edges
    [eqVerts[0]!, eqVerts[1]!, false],
    [eqVerts[1]!, eqVerts[2]!, false],
    [eqVerts[2]!, eqVerts[3]!, false],
    [eqVerts[3]!, eqVerts[0]!, false],
    // Lower 4 structural ridges
    [apexBot, eqVerts[0]!, false],
    [apexBot, eqVerts[1]!, false],
    [apexBot, eqVerts[2]!, false],
    [apexBot, eqVerts[3]!, false],
  ];

  let cursor = 0;

  // 1) Primary Crystalline Apex Prism + Suspended Inner 1RM Core Octahedron
  for (let i = 0; i < prismCount; i += 1) {
    const roll = rand();
    if (roll < 0.62) {
      // High-density primary outer facet ridges
      const edge = prismEdges[Math.floor(rand() * prismEdges.length)]!;
      const [a, b, isUpper] = edge;
      const t = rand();
      const [px, py, pz] = sampleSegmentPoint(
        a[0],
        a[1],
        a[2],
        b[0],
        b[1],
        b[2],
        t,
        0.011,
        rand,
      );
      const accent = isUpper
        ? 0.78 + (1 - t) * 0.22
        : 0.34 + Math.max(0, py + 0.5) * 0.2;
      writePoint(out, cursor, px, py, pz, accent);
    } else if (roll < 0.84) {
      // Suspended inner nested core prism (0.48 scale, luminous kinetic core)
      const edge = prismEdges[Math.floor(rand() * prismEdges.length)]!;
      const [a, b, isUpper] = edge;
      const t = rand();
      const scale = 0.46;
      const [px, py, pz] = sampleSegmentPoint(
        a[0] * scale,
        a[1] * scale + 0.04,
        a[2] * scale,
        b[0] * scale,
        b[1] * scale + 0.04,
        b[2] * scale,
        t,
        0.008,
        rand,
      );
      writePoint(out, cursor, px, py, pz, isUpper ? 0.92 : 0.64);
    } else {
      // Delicate horizontal facet contour lines across upper & lower triangular faces
      const faceIdx = Math.floor(rand() * 4);
      const vA = eqVerts[faceIdx]!;
      const vB = eqVerts[(faceIdx + 1) % 4]!;
      const apex = rand() < 0.58 ? apexTop : apexBot;
      const level = (Math.floor(rand() * 5) + 1) / 6;
      const s = rand();
      const p1x = apex[0] + (vA[0] - apex[0]) * level;
      const p1y = apex[1] + (vA[1] - apex[1]) * level;
      const p1z = apex[2] + (vA[2] - apex[2]) * level;
      const p2x = apex[0] + (vB[0] - apex[0]) * level;
      const p2y = apex[1] + (vB[1] - apex[1]) * level;
      const p2z = apex[2] + (vB[2] - apex[2]) * level;
      writePoint(
        out,
        cursor,
        p1x + (p2x - p1x) * s,
        p1y + (p2y - p1y) * s,
        p1z + (p2z - p1z) * s,
        apex === apexTop ? 0.44 : 0.24,
      );
    }
    cursor += 1;
  }

  // 2) 3 Concentric Ascending 1RM Milestone Rings
  const milestoneRings = [
    { y: -0.34, r: 0.88, accent: 0.34 },
    { y: -0.02, r: 0.72, accent: 0.48 },
    { y: 0.32, r: 0.5, accent: 0.86 },
  ] as const;

  for (let i = 0; i < ringsCount; i += 1) {
    const ring = milestoneRings[i % milestoneRings.length]!;
    const theta = rand() * Math.PI * 2;
    const isTick = rand() < 0.16;
    const r = isTick
      ? ring.r + (rand() - 0.25) * 0.08
      : ring.r + (rand() - 0.5) * 0.012;
    const px = Math.cos(theta) * r;
    const pz = Math.sin(theta) * r;
    const py = ring.y + (rand() - 0.5) * 0.01;
    // Cardinal milestone markers ignite crisp #C8FF00
    const nearCardinal = Math.abs(Math.sin(theta * 2)) < 0.12;
    const accent = nearCardinal ? 0.92 : ring.accent;
    writePoint(out, cursor, px, py, pz, accent);
    cursor += 1;
  }

  // 3) Upward Kinetic Record Sparks rising out of the Apex Spire
  for (let i = 0; i < sparksCount; i += 1) {
    const hT = Math.pow(rand(), 1.35);
    const y = 0.36 + hT * 0.48;
    const coneR = (0.04 + hT * 0.24) * Math.sqrt(rand());
    const theta = rand() * Math.PI * 2;
    writePoint(
      out,
      cursor,
      Math.cos(theta) * coneR,
      y,
      Math.sin(theta) * coneR,
      0.82 + (1 - hT) * 0.18,
    );
    cursor += 1;
  }

  return out;
}

/**
 * Sculpture 05 (`coachSync`) — 3D Dual-Core Telemetry Bridge.
 * Two balanced 3D geodesic orbital spheres (Coach node & Athlete node)
 * suspended in tension with 3 intertwined pulsing `#C8FF00` helical data-bridge
 * filaments flowing continuously between them.
 */
export function buildCoachSyncSculptureTarget(
  count: number,
  seed = 0x73e9f52b,
): Float32Array {
  if (!Number.isFinite(count) || count <= 0) {
    return new Float32Array(0);
  }
  const safeCount = Math.floor(count);
  const out = new Float32Array(safeCount * TARGET_STRIDE_FLOATS);
  const rand = createPrng(seed);

  const nodesCount = Math.floor(safeCount * 0.56);
  const bridgeCount = safeCount - nodesCount;

  const cores = [
    { cx: -0.76, cy: 0.08, cz: 0.04, tilt: 0.42 }, // Coach Core
    { cx: 0.76, cy: -0.08, cz: -0.04, tilt: -0.42 }, // Athlete Core
  ] as const;

  const sphereR = 0.36;
  const gimbalR = 0.46;
  let cursor = 0;

  // 1) Two Balanced Geodesic Orbital Cores + Tilted Outer Gimbal Traces
  for (let i = 0; i < nodesCount; i += 1) {
    const core = cores[i % 2]!;
    const roll = rand();

    if (roll < 0.44) {
      // Geodesic longitude meridian arcs (8 meridians)
      const meridian = Math.floor(rand() * 8);
      const phi = (meridian / 8) * Math.PI;
      const theta = rand() * Math.PI * 2;
      const lx = Math.sin(theta) * Math.cos(phi) * sphereR;
      const ly = Math.cos(theta) * sphereR;
      const lz = Math.sin(theta) * Math.sin(phi) * sphereR;
      writePoint(
        out,
        cursor,
        core.cx + lx,
        core.cy + ly,
        core.cz + lz,
        0.38 + Math.abs(Math.cos(theta)) * 0.14,
      );
    } else if (roll < 0.76) {
      // Geodesic latitude parallel bands (5 parallels)
      const band = Math.floor(rand() * 5);
      const lat = ((band + 1) / 6 - 0.5) * Math.PI;
      const lon = rand() * Math.PI * 2;
      const rBand = Math.cos(lat) * sphereR;
      const lx = Math.cos(lon) * rBand;
      const ly = Math.sin(lat) * sphereR;
      const lz = Math.sin(lon) * rBand;
      const isEquator = band === 2;
      writePoint(
        out,
        cursor,
        core.cx + lx,
        core.cy + ly,
        core.cz + lz,
        isEquator ? 0.72 : 0.34,
      );
    } else if (roll < 0.9) {
      // Outer angled equatorial precision telemetry ring
      const theta = rand() * Math.PI * 2;
      const rx = Math.cos(theta) * gimbalR;
      const rz = Math.sin(theta) * gimbalR;
      const ct = Math.cos(core.tilt);
      const st = Math.sin(core.tilt);
      const lx = rx * ct;
      const ly = rx * st;
      const lz = rz;
      writePoint(
        out,
        cursor,
        core.cx + lx,
        core.cy + ly,
        core.cz + lz,
        0.44 + (Math.abs(Math.cos(theta * 2)) > 0.88 ? 0.4 : 0),
      );
    } else {
      // Luminous inner core nucleus
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const rCore = 0.08 + rand() * 0.05;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      writePoint(
        out,
        cursor,
        core.cx + s * Math.cos(theta) * rCore,
        core.cy + u * rCore,
        core.cz + s * Math.sin(theta) * rCore,
        0.92,
      );
    }
    cursor += 1;
  }

  // 2) 3 Intertwined Helical #C8FF00 Telemetry Data-Bridge Filaments
  for (let i = 0; i < bridgeCount; i += 1) {
    const strand = i % 3;
    const t = rand(); // 0 = Coach core boundary, 1 = Athlete core boundary
    const x = -0.44 + t * 0.88;
    const baseY = 0.05 * (1 - t) - 0.05 * t;
    const baseZ = 0.02 * (1 - t) - 0.02 * t;

    // Gentle magnetic pinch at center + flare near core docking ports
    const pinch = 0.065 + 0.085 * Math.pow(Math.abs(t - 0.5) * 2, 1.35);
    const twist = t * Math.PI * 4.0 + (strand * Math.PI * 2) / 3;

    // Periodic high-density data packet pulses along the filaments
    const isPacket = rand() < 0.22;
    const packetJitter = isPacket ? 0.026 : 0.01;
    const py = baseY + Math.cos(twist) * pinch + (rand() - 0.5) * packetJitter;
    const pz = baseZ + Math.sin(twist) * pinch + (rand() - 0.5) * packetJitter;

    const accent = isPacket ? 0.98 : 0.8 + Math.sin(t * Math.PI) * 0.16;
    writePoint(out, cursor, x, py, pz, accent);
    cursor += 1;
  }

  return out;
}

/**
 * Unified dispatcher constructing any of the 5 bespoke module 3D sculptures.
 */
export function buildModuleSculptureTarget(
  count: number,
  moduleId: PricingModuleId,
): Float32Array {
  switch (moduleId) {
    case "atlas":
      return buildAtlasSculptureTarget(count);
    case "builder":
      return buildBuilderSculptureTarget(count);
    case "nutrition":
      return buildNutritionSculptureTarget(count);
    case "vault":
      return buildVaultSculptureTarget(count);
    case "coachSync":
      return buildCoachSyncSculptureTarget(count);
  }
}

/**
 * Generates and caches all 11 GPU morph targets (`6` resting capacity fields +
 * `5` module sculptures) in one pass on WebGL init (~3.5 MB total VRAM at 20k
 * particles) so runtime transitions execute with zero CPU allocations.
 */
export function buildAllMorphTargets(
  count: number,
): Readonly<Record<MorphTargetKey, Float32Array>> {
  return {
    "field:base:monthly": buildCapacityFieldTarget(count, "base", "monthly"),
    "field:base:annual": buildCapacityFieldTarget(count, "base", "annual"),
    "field:athlete:monthly": buildCapacityFieldTarget(
      count,
      "athlete",
      "monthly",
    ),
    "field:athlete:annual": buildCapacityFieldTarget(
      count,
      "athlete",
      "annual",
    ),
    "field:coach:monthly": buildCapacityFieldTarget(count, "coach", "monthly"),
    "field:coach:annual": buildCapacityFieldTarget(count, "coach", "annual"),
    "module:atlas": buildAtlasSculptureTarget(count),
    "module:builder": buildBuilderSculptureTarget(count),
    "module:nutrition": buildNutritionSculptureTarget(count),
    "module:vault": buildVaultSculptureTarget(count),
    "module:coachSync": buildCoachSyncSculptureTarget(count),
  };
}
