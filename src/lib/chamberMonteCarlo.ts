/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-03
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import {
  CustomGrainShape,
  CustomPropellant,
  DEFAULT_PROPELLANTS,
  GrainInput,
  MotorInput,
  NozzleInput,
  SimulationResults,
  TemperatureMode,
  classifyMotor,
  getPropellantData,
} from './types';
import { runSimulation } from './simulator';
import {
  MotorStructureResult,
  calculateMotorStructure,
  calculateTotalPropellantMassKg,
} from './motorStructure';
import {
  T_REF_THERMO_K,
  resolvePropellantThermochemistry,
} from './thermochemistry';
import { getMaxFinocylWidthMm } from './grains/finocylGrain';
import { getMaxWagonWheelSpokeWidthMm } from './grains/wagonWheelGrain';
import { getMinStarValleyDiameterMm } from './grains/starGrain';
import {
  MonteCarloHistogramBin,
  MonteCarloStatSummary,
} from './monteCarlo';

export const CHAMBER_MC_STORAGE_KEY = 'hermes_chamber_montecarlo_cfg';

export interface ChamberMonteCarloConfig {
  numRuns: number;
  burnRateA: { enabled: boolean; sigmaPct: number };
  burnRateN: { enabled: boolean; sigmaVal: number };
  densityRhorat: { enabled: boolean; sigmaPct: number };
  flameTempT0: { enabled: boolean; sigmaPct: number };
  combustionEtaC: { enabled: boolean; sigmaPct: number };
  grainOuterDiaD0: { enabled: boolean; sigmaMm: number };
  grainInnerDiaD0: { enabled: boolean; sigmaMm: number };
  grainLengthL0: { enabled: boolean; sigmaMm: number };
  nozzleThroatDt0: { enabled: boolean; sigmaMm: number };
  throatErosionE: { enabled: boolean; sigmaMm: number };
}

export const DEFAULT_CHAMBER_MC_CONFIG: ChamberMonteCarloConfig = {
  numRuns: 100,
  burnRateA: { enabled: true, sigmaPct: 5.0 },
  burnRateN: { enabled: true, sigmaVal: 0.02 },
  densityRhorat: { enabled: true, sigmaPct: 1.5 },
  flameTempT0: { enabled: true, sigmaPct: 2.0 },
  combustionEtaC: { enabled: true, sigmaPct: 2.0 },
  grainOuterDiaD0: { enabled: true, sigmaMm: 0.5 },
  grainInnerDiaD0: { enabled: true, sigmaMm: 0.5 },
  grainLengthL0: { enabled: true, sigmaMm: 1.0 },
  nozzleThroatDt0: { enabled: true, sigmaMm: 0.2 },
  throatErosionE: { enabled: true, sigmaMm: 0.3 },
};

export function normalizeChamberMcConfig(raw: any): ChamberMonteCarloConfig {
  const c = raw && typeof raw === 'object' ? raw : {};
  const num = (val: unknown, fallback: number, min: number, max: number) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
  const bool = (val: unknown, fallback: boolean) =>
    typeof val === 'boolean' ? val : fallback;

  return {
    numRuns: Math.round(num(c.numRuns, DEFAULT_CHAMBER_MC_CONFIG.numRuns, 25, 500)),
    burnRateA: {
      enabled: bool(c.burnRateA?.enabled, DEFAULT_CHAMBER_MC_CONFIG.burnRateA.enabled),
      sigmaPct: num(c.burnRateA?.sigmaPct, DEFAULT_CHAMBER_MC_CONFIG.burnRateA.sigmaPct, 0, 50),
    },
    burnRateN: {
      enabled: bool(c.burnRateN?.enabled, DEFAULT_CHAMBER_MC_CONFIG.burnRateN.enabled),
      sigmaVal: num(c.burnRateN?.sigmaVal, DEFAULT_CHAMBER_MC_CONFIG.burnRateN.sigmaVal, 0, 0.25),
    },
    densityRhorat: {
      enabled: bool(c.densityRhorat?.enabled, DEFAULT_CHAMBER_MC_CONFIG.densityRhorat.enabled),
      sigmaPct: num(c.densityRhorat?.sigmaPct, DEFAULT_CHAMBER_MC_CONFIG.densityRhorat.sigmaPct, 0, 25),
    },
    flameTempT0: {
      enabled: bool(c.flameTempT0?.enabled, DEFAULT_CHAMBER_MC_CONFIG.flameTempT0.enabled),
      sigmaPct: num(c.flameTempT0?.sigmaPct, DEFAULT_CHAMBER_MC_CONFIG.flameTempT0.sigmaPct, 0, 30),
    },
    combustionEtaC: {
      enabled: bool(c.combustionEtaC?.enabled, DEFAULT_CHAMBER_MC_CONFIG.combustionEtaC.enabled),
      sigmaPct: num(c.combustionEtaC?.sigmaPct, DEFAULT_CHAMBER_MC_CONFIG.combustionEtaC.sigmaPct, 0, 25),
    },
    grainOuterDiaD0: {
      enabled: bool(c.grainOuterDiaD0?.enabled, DEFAULT_CHAMBER_MC_CONFIG.grainOuterDiaD0.enabled),
      sigmaMm: num(c.grainOuterDiaD0?.sigmaMm, DEFAULT_CHAMBER_MC_CONFIG.grainOuterDiaD0.sigmaMm, 0, 10),
    },
    grainInnerDiaD0: {
      enabled: bool(c.grainInnerDiaD0?.enabled, DEFAULT_CHAMBER_MC_CONFIG.grainInnerDiaD0.enabled),
      sigmaMm: num(c.grainInnerDiaD0?.sigmaMm, DEFAULT_CHAMBER_MC_CONFIG.grainInnerDiaD0.sigmaMm, 0, 10),
    },
    grainLengthL0: {
      enabled: bool(c.grainLengthL0?.enabled, DEFAULT_CHAMBER_MC_CONFIG.grainLengthL0.enabled),
      sigmaMm: num(c.grainLengthL0?.sigmaMm, DEFAULT_CHAMBER_MC_CONFIG.grainLengthL0.sigmaMm, 0, 25),
    },
    nozzleThroatDt0: {
      enabled: bool(c.nozzleThroatDt0?.enabled, DEFAULT_CHAMBER_MC_CONFIG.nozzleThroatDt0.enabled),
      sigmaMm: num(c.nozzleThroatDt0?.sigmaMm, DEFAULT_CHAMBER_MC_CONFIG.nozzleThroatDt0.sigmaMm, 0, 5),
    },
    throatErosionE: {
      enabled: bool(c.throatErosionE?.enabled, DEFAULT_CHAMBER_MC_CONFIG.throatErosionE.enabled),
      sigmaMm: num(c.throatErosionE?.sigmaMm, DEFAULT_CHAMBER_MC_CONFIG.throatErosionE.sigmaMm, 0, 5),
    },
  };
}

export function loadChamberMcConfig(): ChamberMonteCarloConfig {
  try {
    const raw = localStorage.getItem(CHAMBER_MC_STORAGE_KEY);
    if (raw) return normalizeChamberMcConfig(JSON.parse(raw));
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_CHAMBER_MC_CONFIG };
}

export function saveChamberMcConfig(cfg: ChamberMonteCarloConfig): void {
  try {
    localStorage.setItem(CHAMBER_MC_STORAGE_KEY, JSON.stringify(normalizeChamberMcConfig(cfg)));
  } catch {
    // ignore storage errors
  }
}

export interface ChamberCurvePoint2D {
  t: number;
  pGageMPa: number;
  fN: number;
}

export interface ChamberEnvelopePoint {
  t: number;
  p10: number;
  p50: number;
  p90: number;
  mean: number;
  stdDev: number;
  minus1Sigma: number;
  plus1Sigma: number;
  minus2Sigma: number;
  plus2Sigma: number;
  minus3Sigma: number;
  plus3Sigma: number;
  nominal: number | null;
}

export interface ChamberMonteCarloRunSample {
  runIndex: number;
  pMaxMPa: number;
  pMedMPa: number;
  fMaxN: number;
  fMedN: number;
  itNs: number;
  ispS: number;
  burnTimeS: number;
  propMassKg: number;
  motorClass: string;
  withinPadm: boolean;
  withinBoltLimit: boolean;
  curve: ChamberCurvePoint2D[];
  // Sampled perturbed parameters for traceability / CSV export
  scaleA: number;
  deltaN: number;
  rhoratAvg: number;
  scaleT0: number;
  etaC: number;
  avgD0Mm: number;
  avgInnerD0Mm: number;
  avgL0Mm: number;
  dt0Mm: number;
  eroMm: number;
}

export interface ChamberMonteCarloSummary {
  numRuns: number;
  requestedRuns: number;
  cancelled: boolean;
  elapsedMs: number;
  nominalPmaxMPa: number;
  nominalPmedMPa: number;
  nominalFmaxN: number;
  nominalFmedN: number;
  nominalItNs: number;
  nominalIspS: number;
  nominalBurnTimeS: number;
  nominalPropMassKg: number;
  nominalClass: string;
  nominalCurve: ChamberCurvePoint2D[];
  motorStruct: MotorStructureResult;
  padmMPa: number;
  safePressureCount: number;
  safePressurePct: number;
  safeBoltCount: number;
  safeBoltPct: number;
  sameClassCount: number;
  sameClassPct: number;
  classBreakdown: Array<{ motorClass: string; count: number; pct: number }>;
  pMaxStats: MonteCarloStatSummary;
  pMedStats: MonteCarloStatSummary;
  fMaxStats: MonteCarloStatSummary;
  fMedStats: MonteCarloStatSummary;
  itStats: MonteCarloStatSummary;
  ispStats: MonteCarloStatSummary;
  burnTimeStats: MonteCarloStatSummary;
  propMassStats: MonteCarloStatSummary;
  pressureEnvelope: ChamberEnvelopePoint[];
  thrustEnvelope: ChamberEnvelopePoint[];
  pMaxHistogram: MonteCarloHistogramBin[];
  itHistogram: MonteCarloHistogramBin[];
  runs: ChamberMonteCarloRunSample[];
}

export interface ChamberMonteCarloInputParams {
  motor: MotorInput;
  nozzle: NozzleInput;
  grains: GrainInput[];
  customPropellants: CustomPropellant[];
  customGrainShapes: CustomGrainShape[];
  temperatureMode: TemperatureMode;
  effectivePatmMPa?: number;
  nominalResults?: SimulationResults | null;
  config: ChamberMonteCarloConfig;
  seed?: number;
}

function createMulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createNormalSampler(rand: () => number): () => number {
  let spare: number | null = null;
  return () => {
    if (spare !== null) {
      const val = spare;
      spare = null;
      return val;
    }
    let u = 0;
    let v = 0;
    while (u <= 1e-12) u = rand();
    while (v <= 1e-12) v = rand();
    const mag = Math.sqrt(-2.0 * Math.log(u));
    const z0 = mag * Math.cos(2.0 * Math.PI * v);
    const z1 = mag * Math.sin(2.0 * Math.PI * v);
    spare = z1;
    return z0;
  };
}

function computeStats(values: number[]): MonteCarloStatSummary {
  if (values.length === 0) {
    return { min: 0, p10: 0, p50: 0, mean: 0, p90: 0, max: 0, stdDev: 0 };
  }
  const sorted = [...values].sort((a, b) => a - b);
  const n = sorted.length;
  const quantile = (q: number) => {
    if (n === 1) return sorted[0];
    const pos = q * (n - 1);
    const lo = Math.floor(pos);
    const hi = Math.ceil(pos);
    if (lo === hi) return sorted[lo];
    return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
  };
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const variance = sorted.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / n;
  return {
    min: sorted[0],
    p10: quantile(0.1),
    p50: quantile(0.5),
    mean,
    p90: quantile(0.9),
    max: sorted[n - 1],
    stdDev: Math.sqrt(Math.max(0, variance)),
  };
}

function buildHistogram(values: number[], decimals: number, targetBins = 12): MonteCarloHistogramBin[] {
  if (values.length === 0) return [];
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal;
  if (span < 1e-9) {
    return [
      {
        binMin: minVal,
        binMax: maxVal,
        mid: minVal,
        label: minVal.toFixed(decimals),
        count: values.length,
        pct: 100,
      },
    ];
  }
  const binCount = Math.min(targetBins, Math.max(5, Math.round(Math.sqrt(values.length))));
  const step = span / binCount;
  const counts = new Array(binCount).fill(0);
  for (const v of values) {
    let idx = Math.floor((v - minVal) / step);
    if (idx >= binCount) idx = binCount - 1;
    if (idx < 0) idx = 0;
    counts[idx]++;
  }
  return counts.map((count, i) => {
    const binMin = minVal + i * step;
    const binMax = minVal + (i + 1) * step;
    const mid = 0.5 * (binMin + binMax);
    return {
      binMin,
      binMax,
      mid,
      label: mid.toFixed(decimals),
      count,
      pct: (count / values.length) * 100,
    };
  });
}

function sampleIndexRange(startIdx: number, endIdx: number, count: number): number[] {
  if (endIdx < startIdx || count <= 0) return [];
  const total = endIdx - startIdx + 1;
  if (total <= count) {
    const all: number[] = [];
    for (let i = startIdx; i <= endIdx; i++) all.push(i);
    return all;
  }
  if (count === 1) return [startIdx];
  const out: number[] = [];
  const step = (total - 1) / (count - 1);
  let prev = -1;
  for (let k = 0; k < count; k++) {
    const idx = k === count - 1 ? endIdx : startIdx + Math.round(k * step);
    if (idx !== prev) {
      out.push(idx);
      prev = idx;
    }
  }
  return out;
}

function downsampleChamberCurve(res: SimulationResults, maxPoints = 180): ChamberCurvePoint2D[] {
  const n = res.t.length;
  if (n === 0) return [];
  if (n <= maxPoints) {
    return res.t.map((tv, i) => ({
      t: tv,
      pGageMPa: Math.max(0, res.P0_gage[i] ?? 0),
      fN: Math.max(0, res.E_N[i] ?? 0),
    }));
  }

  // Detect end of active propellant combustion and peak chamber pressure so
  // both ignition transient and exponential blowdown knee render smoothly.
  let burnEndIdx = n - 1;
  if (res.Ab_total && res.Ab_total.length === n) {
    for (let i = n - 1; i >= 0; i--) {
      if ((res.Ab_total[i] ?? 0) > 1e-6) {
        burnEndIdx = i;
        break;
      }
    }
  }
  let peakIdx = 0;
  let peakP = -Infinity;
  for (let i = 0; i < n; i++) {
    const p = res.P0_gage[i] ?? 0;
    if (p > peakP) {
      peakP = p;
      peakIdx = i;
    }
  }

  const ignitionEnd = Math.min(burnEndIdx, Math.max(8, Math.round(burnEndIdx * 0.08)));
  const hasBlowdown = burnEndIdx < n - 2;
  const ignCount = Math.min(24, Math.max(8, Math.round(maxPoints * 0.14)));
  const blowCount = hasBlowdown ? Math.min(44, Math.max(16, Math.round(maxPoints * 0.24))) : 0;
  const mainCount = Math.max(40, maxPoints - ignCount - blowCount);

  const idxSet = new Set<number>([0, peakIdx, burnEndIdx, n - 1]);
  for (const idx of sampleIndexRange(0, ignitionEnd, ignCount)) idxSet.add(idx);
  if (burnEndIdx > ignitionEnd) {
    for (const idx of sampleIndexRange(ignitionEnd, burnEndIdx, mainCount)) idxSet.add(idx);
  }
  if (hasBlowdown) {
    for (const idx of sampleIndexRange(Math.max(0, burnEndIdx - 1), n - 1, blowCount)) idxSet.add(idx);
  }

  const sortedIndices = Array.from(idxSet).sort((a, b) => a - b);
  return sortedIndices.map((idx) => ({
    t: res.t[idx],
    pGageMPa: Math.max(0, res.P0_gage[idx] ?? 0),
    fN: Math.max(0, res.E_N[idx] ?? 0),
  }));
}

function interpCurveValue(
  curve: ChamberCurvePoint2D[],
  targetT: number,
  field: 'pGageMPa' | 'fN'
): number {
  const n = curve.length;
  if (n === 0) return 0;
  if (targetT <= curve[0].t) return curve[0][field];
  if (targetT >= curve[n - 1].t) return 0;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (curve[mid].t <= targetT) lo = mid;
    else hi = mid;
  }
  const dt = curve[hi].t - curve[lo].t;
  if (dt <= 1e-9) return curve[lo][field];
  const frac = (targetT - curve[lo].t) / dt;
  return Math.max(0, curve[lo][field] + frac * (curve[hi][field] - curve[lo][field]));
}

function buildChamberEnvelope(
  runs: ChamberMonteCarloRunSample[],
  nominalCurve: ChamberCurvePoint2D[],
  field: 'pGageMPa' | 'fN',
  slices = 240
): ChamberEnvelopePoint[] {
  if (runs.length === 0) return [];
  let maxT = nominalCurve.length > 0 ? nominalCurve[nominalCurve.length - 1].t : 1;
  for (const r of runs) {
    const last = r.curve[r.curve.length - 1]?.t ?? 0;
    if (last > maxT) maxT = last;
  }
  maxT = Math.max(0.05, maxT);

  const nomEnd = nominalCurve.length > 0 ? nominalCurve[nominalCurve.length - 1].t : 0;
  const out: ChamberEnvelopePoint[] = [];

  for (let s = 0; s <= slices; s++) {
    const tVal = (s / slices) * maxT;
    const vals = runs.map((r) => interpCurveValue(r.curve, tVal, field));
    const sorted = [...vals].sort((a, b) => a - b);
    const n = sorted.length;
    const quantile = (q: number) => {
      if (n === 1) return sorted[0];
      const pos = q * (n - 1);
      const lo = Math.floor(pos);
      const hi = Math.ceil(pos);
      if (lo === hi) return sorted[lo];
      return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
    };
    const mean = sorted.reduce((acc, v) => acc + v, 0) / n;
    const variance = sorted.reduce((acc, v) => acc + (v - mean) * (v - mean), 0) / n;

    const nominalVal =
      nominalCurve.length > 0
        ? tVal <= nomEnd + 1e-6
          ? interpCurveValue(nominalCurve, tVal, field)
          : 0
        : null;

    // Empirical Normal-equivalent quantile envelopes (68.3% / 95.4% / Min–Max)
    // Match mean ± k·σ during steady unimodal burn while staying strictly inside
    // physical simulated bounds during staggered burnout & blowdown.
    out.push({
      t: tVal,
      p10: quantile(0.1),
      p50: quantile(0.5),
      p90: quantile(0.9),
      mean,
      stdDev: Math.sqrt(Math.max(0, variance)),
      minus1Sigma: Math.max(0, quantile(0.158655)),
      plus1Sigma: Math.max(0, quantile(0.841345)),
      minus2Sigma: Math.max(0, quantile(0.02275)),
      plus2Sigma: Math.max(0, quantile(0.97725)),
      minus3Sigma: Math.max(0, sorted[0]),
      plus3Sigma: Math.max(0, sorted[n - 1]),
      nominal: nominalVal,
    });
  }
  return out;
}

function clampPerturbedGrain(
  base: GrainInput,
  d0DeltaMm: number,
  innerDeltaMm: number,
  l0DeltaMm: number,
  maxAvailableD0Mm: number,
  maxAllowedL0Mm: number
): GrainInput {
  const g: GrainInput = { ...base };
  const safeMaxD0 =
    maxAvailableD0Mm > 2 && base.D0 <= maxAvailableD0Mm + 0.05
      ? maxAvailableD0Mm
      : Math.max(base.D0 + 5, 4);

  // 1. Outer diameter D0
  let nextD0 = base.D0 + d0DeltaMm;
  const usesD0Mayor = base.shape === 2 || base.shape === 4 || base.shape === 9;
  const minOuterNeeded = Math.max(
    4,
    (base.d0 || 0) + 1.2,
    usesD0Mayor ? (base.d0mayor || 0) + 0.8 : 0
  );
  nextD0 = Math.max(minOuterNeeded, Math.min(safeMaxD0, nextD0));
  g.D0 = Number(nextD0.toFixed(4));

  // 2. Inner port d0 (for geometries with cylindrical/inner port feature)
  const hasInnerD0 =
    g.shape === 1 ||
    g.shape === 2 ||
    g.shape === 4 ||
    g.shape === 5 ||
    g.shape === 8 ||
    g.shape === 9;

  if (hasInnerD0 && base.d0 > 0) {
    let maxInner = g.D0 - 0.8;
    let minInner = 0.6;

    if (g.shape === 2) {
      // Star: d0 < d0mayor * cos(pi/Np)
      const pts = Math.max(3, Math.round(g.Np || 5));
      const valley = Math.min(g.D0 - 0.5, g.d0mayor || g.D0 * 0.65);
      maxInner = Math.min(maxInner, valley * Math.cos(Math.PI / pts) - 0.25);
    } else if (g.shape === 4) {
      // Finocyl: finTipDia > d0 AND finWidth < d0 * sin(pi/Np)
      const fins = Math.max(2, Math.round(g.Np || 6));
      const tip = Math.min(g.D0 - 0.5, g.d0mayor || g.D0 * 0.68);
      maxInner = Math.min(maxInner, tip - 0.35);
      if ((g.finWidth || 0) > 0) {
        const s = Math.sin(Math.PI / fins);
        if (s > 1e-4) minInner = Math.max(minInner, (g.finWidth! + 0.15) / s);
      }
      // Ensure finWidth still fits if clamped
      const maxW = getMaxFinocylWidthMm(minInner, fins);
      if (g.finWidth && maxW > 0 && g.finWidth >= maxW) {
        g.finWidth = Math.max(0.4, maxW * 0.88);
      }
    } else if (g.shape === 5) {
      // Moonburner: coreOffset + d0/2 < D0/2
      const ecc = Math.max(0, Number(g.coreOffset) || 0);
      maxInner = Math.min(maxInner, g.D0 - 2 * ecc - 0.5);
    } else if (g.shape === 8) {
      // Rod & Tube: d0 > rodDiameter
      minInner = Math.max(minInner, (Number(g.rodDiameter) || 0) + 0.5);
    } else if (g.shape === 9) {
      // Wagon Wheel: slotOuter > d0 AND spokeWidth < d0 * sin(pi/Np)
      const spokes = Math.max(3, Math.round(g.Np || 6));
      const slotOut = Math.min(g.D0 - 0.5, g.d0mayor || g.D0 * 0.72);
      maxInner = Math.min(maxInner, slotOut - 0.4);
      if ((g.spokeWidth || 0) > 0) {
        const s = Math.sin(Math.PI / spokes);
        if (s > 1e-4) minInner = Math.max(minInner, (g.spokeWidth! + 0.15) / s);
      }
      const maxW = getMaxWagonWheelSpokeWidthMm(minInner, spokes);
      if (g.spokeWidth && maxW > 0 && g.spokeWidth >= maxW) {
        g.spokeWidth = Math.max(0.4, maxW * 0.88);
      }
    }

    if (maxInner > minInner) {
      const candidate = base.d0 + innerDeltaMm;
      g.d0 = Number(Math.max(minInner, Math.min(maxInner, candidate)).toFixed(4));
    }

    // Re-check star valley if outer D0 moved or d0 shifted near valley
    if (g.shape === 2) {
      const minValley = getMinStarValleyDiameterMm(g.d0, g.Np);
      if (g.d0mayor <= minValley + 0.1) {
        g.d0mayor = Math.min(g.D0 - 0.3, minValley + 0.35);
      }
      if (g.d0mayor >= g.D0) {
        g.d0mayor = Math.max(minValley + 0.2, g.D0 - 0.35);
      }
    }
  }

  // 3. Defensive clamp on C-Slot / D-Grain cut depth when D0 varies
  if (g.shape === 6 && typeof g.slotDepth === 'number' && g.slotDepth > 0) {
    const r = g.D0 * 0.5;
    const hw = Math.min(r * 0.95, Math.max(0, (g.slotWidth || 0) * 0.5));
    const maxCSlotDepth = r + Math.sqrt(Math.max(0, r * r - hw * hw)) - 0.35;
    if (g.slotDepth >= maxCSlotDepth) {
      g.slotDepth = Math.max(0.5, Number(maxCSlotDepth.toFixed(4)));
    }
  } else if (g.shape === 7 && typeof g.slotDepth === 'number' && g.slotDepth >= g.D0 - 0.35) {
    g.slotDepth = Math.max(0.5, Number((g.D0 - 0.35).toFixed(4)));
  }

  // 4. Grain segment length L0
  const minL0 = 2.0;
  const candidateL0 = base.L0 + l0DeltaMm;
  const boundedL0 =
    maxAllowedL0Mm >= minL0
      ? Math.max(minL0, Math.min(maxAllowedL0Mm, candidateL0))
      : Math.max(minL0, candidateL0);
  g.L0 = Number(boundedL0.toFixed(4));

  return g;
}

function buildPerturbedPropellants(
  grains: GrainInput[],
  baseCustomProps: CustomPropellant[],
  cfg: ChamberMonteCarloConfig,
  temperatureMode: TemperatureMode,
  randn: () => number
): {
  propellantsForRun: CustomPropellant[];
  meanScaleA: number;
  meanDeltaN: number;
  meanScaleT0: number;
} {
  const uniquePropIds = Array.from(new Set(grains.map((g) => g.propellantType)));
  const overrideMap = new Map<number, CustomPropellant>();

  let sumScaleA = 0;
  let sumDeltaN = 0;
  let sumScaleT0 = 0;

  for (const propId of uniquePropIds) {
    const baseProp = getPropellantData(propId, baseCustomProps);
    const scaleA =
      cfg.burnRateA.enabled && cfg.burnRateA.sigmaPct > 0
        ? Math.max(0.25, 1 + randn() * (cfg.burnRateA.sigmaPct / 100))
        : 1.0;
    const deltaN =
      cfg.burnRateN.enabled && cfg.burnRateN.sigmaVal > 0
        ? randn() * cfg.burnRateN.sigmaVal
        : 0.0;
    const scaleT0 =
      cfg.flameTempT0.enabled && cfg.flameTempT0.sigmaPct > 0
        ? Math.max(0.55, 1 + randn() * (cfg.flameTempT0.sigmaPct / 100))
        : 1.0;

    sumScaleA += scaleA;
    sumDeltaN += deltaN;
    sumScaleT0 += scaleT0;

    const clampN = (rawN: number) =>
      Math.max(rawN < 0 ? -0.85 : 0.02, Math.min(0.92, rawN + deltaN));

    const perturbedProp: CustomPropellant = {
      ...baseProp,
      a: Math.max(0.05, baseProp.a * scaleA),
      n: clampN(baseProp.n),
      T0: Math.max(400, baseProp.T0 * scaleT0),
      pressureRanges: (baseProp.pressureRanges || []).map((r) => ({
        ...r,
        a: Math.max(0.05, r.a * scaleA),
        n: clampN(r.n),
      })),
    };

    // Preserve authentic T0 sensitivity when Variable T0(t) Kirchhoff energy balance is active
    if (temperatureMode === 'variable' && Math.abs(scaleT0 - 1.0) > 1e-6) {
      const resolvedThermo = resolvePropellantThermochemistry(baseProp);
      if (resolvedThermo.hasVerifiedData) {
        const baseT0Safe = Math.max(400, baseProp.T0);
        const cpRef = resolvedThermo.cpProdJKgK ?? ((8314 / Math.max(10, baseProp.M)) * baseProp.k) / Math.max(0.05, baseProp.k - 1);
        const targetDeltaT = (baseT0Safe * scaleT0 - T_REF_THERMO_K);
        const baseDeltaT = Math.max(100, baseT0Safe - T_REF_THERMO_K);
        const enthalpyScale = Math.max(0.35, targetDeltaT / baseDeltaT);
        perturbedProp.thermochemistry = {
          mode: 'direct',
          source: `${resolvedThermo.sourceLabel} (MC T0 ×${scaleT0.toFixed(3)})`,
          deltaHRefJKg: Math.max(1.2e5, resolvedThermo.deltaHRefJKg * enthalpyScale),
          deltaCpRefJKgK: resolvedThermo.deltaCpRefJKgK,
          cpProdJKgK: cpRef,
        };
      }
    }

    overrideMap.set(propId, perturbedProp);
  }

  const keptCustom = (baseCustomProps || []).filter((p) => !overrideMap.has(p.id));
  const propellantsForRun = [...keptCustom, ...Array.from(overrideMap.values())];
  const denom = Math.max(1, uniquePropIds.length);

  return {
    propellantsForRun,
    meanScaleA: sumScaleA / denom,
    meanDeltaN: sumDeltaN / denom,
    meanScaleT0: sumScaleT0 / denom,
  };
}

export async function runChamberMonteCarloAsync(
  params: ChamberMonteCarloInputParams,
  callbacks?: {
    onProgress?: (completed: number, total: number) => void;
    isCancelled?: () => boolean;
  }
): Promise<ChamberMonteCarloSummary> {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const cfg = normalizeChamberMcConfig(params.config);
  const totalRuns = cfg.numRuns;

  const baseMotor: MotorInput = {
    ...params.motor,
    Pamb:
      params.effectivePatmMPa && params.effectivePatmMPa > 0
        ? params.effectivePatmMPa
        : params.motor.Pamb > 0
          ? params.motor.Pamb
          : 0.101325,
  };
  const motorStruct = calculateMotorStructure(baseMotor);
  const padmMPa = motorStruct.maxAdmissiblePressureMPa;

  const hasComplexGrain = params.grains.some((g) => [2, 4, 5, 6, 7, 9, 10].includes(g.shape));
  const mcGeometryQuality: 'fast' | 'high' = hasComplexGrain && totalRuns > 35 ? 'fast' : 'high';

  const nominalRes =
    params.nominalResults ??
    runSimulation({
      motor: baseMotor,
      nozzle: params.nozzle,
      grains: params.grains,
      customPropellants: params.customPropellants,
      customGrainShapes: params.customGrainShapes,
      simulationMode: 'static',
      temperatureMode: params.temperatureMode,
      geometryQuality: 'high',
    });

  const nominalPropMassKg = calculateTotalPropellantMassKg(params.grains, params.customPropellants);
  const nominalCurve = downsampleChamberCurve(nominalRes, 180);

  const seed = params.seed ?? 0x4845524d; // 'HERM'
  const rand = createMulberry32(seed);
  const randn = createNormalSampler(rand);

  const totalBaseGrainsLen = params.grains.reduce((s, g) => s + g.L0 * g.N, 0);
  const originallyFitsLength = totalBaseGrainsLen <= baseMotor.Lc + 1e-6;
  const maxFreeChamberDia = motorStruct.availableGrainDiameterMm;

  const runs: ChamberMonteCarloRunSample[] = [];
  const pMaxArr: number[] = [];
  const pMedArr: number[] = [];
  const fMaxArr: number[] = [];
  const fMedArr: number[] = [];
  const itArr: number[] = [];
  const ispArr: number[] = [];
  const burnArr: number[] = [];
  const propMassArr: number[] = [];
  const classCounts = new Map<string, number>();

  let safePressureCount = 0;
  let safeBoltCount = 0;
  let sameClassCount = 0;
  let cancelled = false;
  let lastYieldMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const yieldToMainThread = () =>
    new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });

  for (let i = 0; i < totalRuns; i++) {
    if (callbacks?.isCancelled?.()) {
      cancelled = true;
      break;
    }

    // 1. Propellant batch properties (a, n, T0)
    const { propellantsForRun, meanScaleA, meanDeltaN, meanScaleT0 } = buildPerturbedPropellants(
      params.grains,
      params.customPropellants,
      cfg,
      params.temperatureMode,
      randn
    );

    // 2. Combustion efficiency eta_c
    const etaScale =
      cfg.combustionEtaC.enabled && cfg.combustionEtaC.sigmaPct > 0
        ? Math.max(0.55, 1 + randn() * (cfg.combustionEtaC.sigmaPct / 100))
        : 1.0;
    const runEtaC = Math.max(0.45, Math.min(1.0, baseMotor.etac * etaScale));
    const runMotor: MotorInput = {
      ...baseMotor,
      etac: runEtaC,
    };

    // 3. Nozzle throat diameter Dt0 & erosion/slag e
    const dt0Delta =
      cfg.nozzleThroatDt0.enabled && cfg.nozzleThroatDt0.sigmaMm > 0
        ? randn() * cfg.nozzleThroatDt0.sigmaMm
        : 0;
    const runDt0 = Math.max(0.6, Math.min(Math.max(1.0, params.nozzle.Ds - 0.2), params.nozzle.Dt0 + dt0Delta));

    const eroDelta =
      cfg.throatErosionE.enabled && cfg.throatErosionE.sigmaMm > 0
        ? randn() * cfg.throatErosionE.sigmaMm
        : 0;
    const rawEro = params.nozzle.e + eroDelta;
    const minPhysicalFinalDt = Math.max(0.5, runDt0 * 0.15);
    const runEro = Math.max(minPhysicalFinalDt - runDt0, rawEro);
    const runNozzle: NozzleInput = {
      ...params.nozzle,
      Dt0: Number(runDt0.toFixed(4)),
      e: Number(runEro.toFixed(4)),
    };

    // 4. Grain manufacturing tolerances (D0, d0, L0, rhorat)
    const runGrains: GrainInput[] = params.grains.map((g) => {
      const d0Delta =
        cfg.grainOuterDiaD0.enabled && cfg.grainOuterDiaD0.sigmaMm > 0
          ? randn() * cfg.grainOuterDiaD0.sigmaMm
          : 0;
      const innerDelta =
        cfg.grainInnerDiaD0.enabled && cfg.grainInnerDiaD0.sigmaMm > 0
          ? randn() * cfg.grainInnerDiaD0.sigmaMm
          : 0;
      const l0Delta =
        cfg.grainLengthL0.enabled && cfg.grainLengthL0.sigmaMm > 0
          ? randn() * cfg.grainLengthL0.sigmaMm
          : 0;
      const rhoratScale =
        cfg.densityRhorat.enabled && cfg.densityRhorat.sigmaPct > 0
          ? Math.max(0.55, 1 + randn() * (cfg.densityRhorat.sigmaPct / 100))
          : 1.0;

      const otherLen = totalBaseGrainsLen - g.L0 * g.N;
      const maxAllowedL0 = originallyFitsLength
        ? Math.max(2.0, (baseMotor.Lc - otherLen) / Math.max(1, g.N))
        : g.L0 + 25;

      const clamped = clampPerturbedGrain(
        g,
        d0Delta,
        innerDelta,
        l0Delta,
        maxFreeChamberDia,
        maxAllowedL0
      );
      clamped.rhorat = Number(Math.max(0.5, Math.min(1.05, (g.rhorat || 1) * rhoratScale)).toFixed(5));
      return clamped;
    });

    try {
      const simRes = runSimulation({
        motor: runMotor,
        nozzle: runNozzle,
        grains: runGrains,
        customPropellants: propellantsForRun,
        customGrainShapes: params.customGrainShapes,
        simulationMode: 'static',
        temperatureMode: params.temperatureMode,
        geometryQuality: mcGeometryQuality,
      });

      const runPropMass = calculateTotalPropellantMassKg(runGrains, propellantsForRun);
      const pMax = simRes.summary.Pmax_MPa;
      const pMed = simRes.summary.Pmed_MPa;
      const fMax = simRes.summary.Fmax_N;
      const fMed = simRes.summary.Fmed_N;
      const itVal = simRes.summary.It_total_N_s;
      const ispVal = simRes.summary.Isp_total_s;
      const tbVal = simRes.summary.t_quemado;
      const mClass = simRes.summary.motorClass || classifyMotor(itVal);

      const withinPadm = padmMPa > 0 ? pMax <= padmMPa : true;
      const boltLimitMPa =
        motorStruct.hasBoltedClosure && motorStruct.boltShearPressureMPa !== null
          ? Math.min(
              motorStruct.boltShearPressureMPa,
              motorStruct.wallBearingPressureMPa ?? Infinity,
              motorStruct.netSectionPressureMPa ?? Infinity
            )
          : Infinity;
      const withinBoltLimit = Number.isFinite(boltLimitMPa) ? pMax <= boltLimitMPa : true;

      if (withinPadm) safePressureCount++;
      if (withinBoltLimit) safeBoltCount++;
      if (mClass === nominalRes.summary.motorClass) sameClassCount++;
      classCounts.set(mClass, (classCounts.get(mClass) || 0) + 1);

      pMaxArr.push(pMax);
      pMedArr.push(pMed);
      fMaxArr.push(fMax);
      fMedArr.push(fMed);
      itArr.push(itVal);
      ispArr.push(ispVal);
      burnArr.push(tbVal);
      propMassArr.push(runPropMass);

      const avgRhorat =
        runGrains.reduce((s, g) => s + (g.rhorat || 1), 0) / Math.max(1, runGrains.length);
      const avgD0 =
        runGrains.reduce((s, g) => s + g.D0, 0) / Math.max(1, runGrains.length);
      const avgInnerD0 =
        runGrains.reduce((s, g) => s + g.d0, 0) / Math.max(1, runGrains.length);
      const avgL0 =
        runGrains.reduce((s, g) => s + g.L0, 0) / Math.max(1, runGrains.length);

      runs.push({
        runIndex: runs.length + 1,
        pMaxMPa: pMax,
        pMedMPa: pMed,
        fMaxN: fMax,
        fMedN: fMed,
        itNs: itVal,
        ispS: ispVal,
        burnTimeS: tbVal,
        propMassKg: runPropMass,
        motorClass: mClass,
        withinPadm,
        withinBoltLimit,
        curve: downsampleChamberCurve(simRes, 180),
        scaleA: meanScaleA,
        deltaN: meanDeltaN,
        rhoratAvg: avgRhorat,
        scaleT0: meanScaleT0,
        etaC: runEtaC,
        avgD0Mm: avgD0,
        avgInnerD0Mm: avgInnerD0,
        avgL0Mm: avgL0,
        dt0Mm: runNozzle.Dt0,
        eroMm: runNozzle.e,
      });
    } catch (err) {
      console.warn(`Chamber MC sample ${i + 1} skipped due to degenerate geometry:`, err);
    }

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - lastYieldMs >= 16 || i === totalRuns - 1) {
      callbacks?.onProgress?.(i + 1, totalRuns);
      await yieldToMainThread();
      lastYieldMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    }
  }

  const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const completedCount = runs.length;

  const classBreakdown = Array.from(classCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([motorClass, count]) => ({
      motorClass,
      count,
      pct: completedCount > 0 ? (count / completedCount) * 100 : 0,
    }));

  return {
    numRuns: completedCount,
    requestedRuns: totalRuns,
    cancelled,
    elapsedMs: Math.max(1, endMs - startMs),
    nominalPmaxMPa: nominalRes.summary.Pmax_MPa,
    nominalPmedMPa: nominalRes.summary.Pmed_MPa,
    nominalFmaxN: nominalRes.summary.Fmax_N,
    nominalFmedN: nominalRes.summary.Fmed_N,
    nominalItNs: nominalRes.summary.It_total_N_s,
    nominalIspS: nominalRes.summary.Isp_total_s,
    nominalBurnTimeS: nominalRes.summary.t_quemado,
    nominalPropMassKg,
    nominalClass: nominalRes.summary.motorClass,
    nominalCurve,
    motorStruct,
    padmMPa,
    safePressureCount,
    safePressurePct: completedCount > 0 ? (safePressureCount / completedCount) * 100 : 0,
    safeBoltCount,
    safeBoltPct: completedCount > 0 ? (safeBoltCount / completedCount) * 100 : 0,
    sameClassCount,
    sameClassPct: completedCount > 0 ? (sameClassCount / completedCount) * 100 : 0,
    classBreakdown,
    pMaxStats: computeStats(pMaxArr),
    pMedStats: computeStats(pMedArr),
    fMaxStats: computeStats(fMaxArr),
    fMedStats: computeStats(fMedArr),
    itStats: computeStats(itArr),
    ispStats: computeStats(ispArr),
    burnTimeStats: computeStats(burnArr),
    propMassStats: computeStats(propMassArr),
    pressureEnvelope: buildChamberEnvelope(runs, nominalCurve, 'pGageMPa', 240),
    thrustEnvelope: buildChamberEnvelope(runs, nominalCurve, 'fN', 240),
    pMaxHistogram: buildHistogram(pMaxArr, 2, 12),
    itHistogram: buildHistogram(itArr, 0, 12),
    runs,
  };
}

export function buildChamberMonteCarloCsv(summary: ChamberMonteCarloSummary): string {
  const headers = [
    'Run',
    'Pmax_MPa',
    'Pmed_MPa',
    'Fmax_N',
    'Fmed_N',
    'It_N_s',
    'Isp_s',
    'Burn_Time_s',
    'Prop_Mass_kg',
    'Class',
    'Within_Padm',
    'Within_Bolt_Limit',
    'Scale_a',
    'Delta_n',
    'Rhorat_Avg',
    'Scale_T0',
    'Eta_c',
    'Avg_D0_mm',
    'Avg_d0_mm',
    'Avg_L0_mm',
    'Dt0_mm',
    'Erosion_e_mm',
  ];
  const lines = [headers.join(',')];
  for (const r of summary.runs) {
    lines.push(
      [
        r.runIndex,
        r.pMaxMPa.toFixed(4),
        r.pMedMPa.toFixed(4),
        r.fMaxN.toFixed(2),
        r.fMedN.toFixed(2),
        r.itNs.toFixed(2),
        r.ispS.toFixed(2),
        r.burnTimeS.toFixed(4),
        r.propMassKg.toFixed(5),
        r.motorClass,
        r.withinPadm ? 1 : 0,
        r.withinBoltLimit ? 1 : 0,
        r.scaleA.toFixed(5),
        r.deltaN.toFixed(5),
        r.rhoratAvg.toFixed(5),
        r.scaleT0.toFixed(5),
        r.etaC.toFixed(5),
        r.avgD0Mm.toFixed(3),
        r.avgInnerD0Mm.toFixed(3),
        r.avgL0Mm.toFixed(3),
        r.dt0Mm.toFixed(3),
        r.eroMm.toFixed(3),
      ].join(',')
    );
  }
  return lines.join('\n');
}
