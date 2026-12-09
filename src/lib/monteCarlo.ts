/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import {
  RecoveryMode,
  calculateApogee,
  computeMinSafeRailVelocity,
  computeStandardAtmosphere,
  sanitizeMachCdPairs,
} from './apogee';
import { RailAzimuth } from './missionControlStorage';

export const MC_MONTE_CARLO_STORAGE_KEY = 'hermes_mc_montecarlo_cfg';

export interface MonteCarloConfig {
  numRuns: number;
  windSpeed: { enabled: boolean; sigmaMs: number };
  launchAngle: { enabled: boolean; sigmaDeg: number };
  aeroCd: { enabled: boolean; sigmaPct: number };
  motorImpulse: { enabled: boolean; sigmaPct: number };
  dryMass: { enabled: boolean; sigmaPct: number };
  recovery: { enabled: boolean; sigmaChuteCdPct: number; sigmaDeployAltM: number };
  atmosphere: { enabled: boolean; sigmaTempC: number; sigmaPressHpa: number };
}

export const DEFAULT_MONTE_CARLO_CONFIG: MonteCarloConfig = {
  numRuns: 150,
  windSpeed: { enabled: true, sigmaMs: 2.0 },
  launchAngle: { enabled: true, sigmaDeg: 1.0 },
  aeroCd: { enabled: true, sigmaPct: 7.0 },
  motorImpulse: { enabled: true, sigmaPct: 4.0 },
  dryMass: { enabled: true, sigmaPct: 2.0 },
  recovery: { enabled: true, sigmaChuteCdPct: 10.0, sigmaDeployAltM: 25.0 },
  atmosphere: { enabled: true, sigmaTempC: 3.0, sigmaPressHpa: 5.0 },
};

export function normalizeMonteCarloConfig(raw: any): MonteCarloConfig {
  const c = raw && typeof raw === 'object' ? raw : {};
  const num = (val: unknown, fallback: number, min: number, max: number) =>
    typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
  const bool = (val: unknown, fallback: boolean) =>
    typeof val === 'boolean' ? val : fallback;

  return {
    numRuns: Math.round(num(c.numRuns, DEFAULT_MONTE_CARLO_CONFIG.numRuns, 25, 500)),
    windSpeed: {
      enabled: bool(c.windSpeed?.enabled, DEFAULT_MONTE_CARLO_CONFIG.windSpeed.enabled),
      sigmaMs: num(c.windSpeed?.sigmaMs, DEFAULT_MONTE_CARLO_CONFIG.windSpeed.sigmaMs, 0, 25),
    },
    launchAngle: {
      enabled: bool(c.launchAngle?.enabled, DEFAULT_MONTE_CARLO_CONFIG.launchAngle.enabled),
      sigmaDeg: num(c.launchAngle?.sigmaDeg, DEFAULT_MONTE_CARLO_CONFIG.launchAngle.sigmaDeg, 0, 15),
    },
    aeroCd: {
      enabled: bool(c.aeroCd?.enabled, DEFAULT_MONTE_CARLO_CONFIG.aeroCd.enabled),
      sigmaPct: num(c.aeroCd?.sigmaPct, DEFAULT_MONTE_CARLO_CONFIG.aeroCd.sigmaPct, 0, 50),
    },
    motorImpulse: {
      enabled: bool(c.motorImpulse?.enabled, DEFAULT_MONTE_CARLO_CONFIG.motorImpulse.enabled),
      sigmaPct: num(c.motorImpulse?.sigmaPct, DEFAULT_MONTE_CARLO_CONFIG.motorImpulse.sigmaPct, 0, 35),
    },
    dryMass: {
      enabled: bool(c.dryMass?.enabled, DEFAULT_MONTE_CARLO_CONFIG.dryMass.enabled),
      sigmaPct: num(c.dryMass?.sigmaPct, DEFAULT_MONTE_CARLO_CONFIG.dryMass.sigmaPct, 0, 30),
    },
    recovery: {
      enabled: bool(c.recovery?.enabled, DEFAULT_MONTE_CARLO_CONFIG.recovery.enabled),
      sigmaChuteCdPct: num(
        c.recovery?.sigmaChuteCdPct,
        DEFAULT_MONTE_CARLO_CONFIG.recovery.sigmaChuteCdPct,
        0,
        50
      ),
      sigmaDeployAltM: num(
        c.recovery?.sigmaDeployAltM,
        DEFAULT_MONTE_CARLO_CONFIG.recovery.sigmaDeployAltM,
        0,
        300
      ),
    },
    atmosphere: {
      enabled: bool(c.atmosphere?.enabled, DEFAULT_MONTE_CARLO_CONFIG.atmosphere.enabled),
      sigmaTempC: num(
        c.atmosphere?.sigmaTempC,
        DEFAULT_MONTE_CARLO_CONFIG.atmosphere.sigmaTempC,
        0,
        25
      ),
      sigmaPressHpa: num(
        c.atmosphere?.sigmaPressHpa,
        DEFAULT_MONTE_CARLO_CONFIG.atmosphere.sigmaPressHpa,
        0,
        50
      ),
    },
  };
}

export function loadMonteCarloConfig(): MonteCarloConfig {
  try {
    const raw = localStorage.getItem(MC_MONTE_CARLO_STORAGE_KEY);
    if (raw) return normalizeMonteCarloConfig(JSON.parse(raw));
  } catch {
    // ignore storage errors
  }
  return { ...DEFAULT_MONTE_CARLO_CONFIG };
}

export function saveMonteCarloConfig(cfg: MonteCarloConfig): void {
  try {
    localStorage.setItem(MC_MONTE_CARLO_STORAGE_KEY, JSON.stringify(normalizeMonteCarloConfig(cfg)));
  } catch {
    // ignore storage errors
  }
}

export interface TrajectoryPoint2D {
  t: number;
  h: number;
}

export interface MonteCarloTrajectoryEnvelopePoint {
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

export interface MonteCarloGroundDispersion {
  meanXM: number;
  meanYM: number;
  meanDownrangeM: number;
  nominalXM: number;
  nominalYM: number;
  railAzimuth: RailAzimuth;
  angleRad: number;
  sigmaMajorM: number;
  sigmaMinorM: number;
  varMajorM2: number;
  varMinorM2: number;
  totalStdDevM: number;
  totalVarM2: number;
  rx1Sigma: number;
  ry1Sigma: number;
  rx2Sigma: number;
  ry2Sigma: number;
  rx50: number;
  ry50: number;
  rx90: number;
  ry90: number;
  isNearCircular: boolean;
  maxAbsCoordM: number;
}

export interface MonteCarloRunSample {
  runIndex: number;
  apogeeM: number;
  apogeeTimeS: number;
  maxVelocityMs: number;
  maxAccelMs2: number;
  railExitVelMs: number;
  minSafeRailVelMs: number;
  railSafe: boolean;
  landingDriftM: number;
  signedLandingRangeM: number;
  landingXM: number;
  landingYM: number;
  descentRateMs: number;
  flightTimeS: number;
  trajectory: TrajectoryPoint2D[];
  // Perturbed inputs used in this sample
  windMs: number;
  launchAngleDeg: number;
  cdScale: number;
  thrustScale: number;
  dryMassKg: number;
  chuteCdScale: number;
  tempC: number;
  pressureHpa: number;
}

export interface MonteCarloStatSummary {
  min: number;
  p10: number;
  p50: number;
  mean: number;
  p90: number;
  max: number;
  stdDev: number;
}

export interface MonteCarloHistogramBin {
  binMin: number;
  binMax: number;
  mid: number;
  label: string;
  count: number;
  pct: number;
}

export interface MonteCarloSummary {
  numRuns: number;
  elapsedMs: number;
  nominalApogeeM: number;
  nominalApogeeTimeS: number;
  nominalDownrangeM: number;
  nominalTrace: TrajectoryPoint2D[];
  recoveryMode: RecoveryMode;
  railAzimuth: RailAzimuth;
  flightPathAngleDeg: number;
  safeRailCount: number;
  safeRailPct: number;
  apogeeStats: MonteCarloStatSummary;
  apogeeTimeStats: MonteCarloStatSummary;
  maxVelStats: MonteCarloStatSummary;
  railExitVelStats: MonteCarloStatSummary;
  landingDriftStats: MonteCarloStatSummary;
  descentRateStats: MonteCarloStatSummary | null;
  trajectoryEnvelope: MonteCarloTrajectoryEnvelopePoint[];
  groundDispersion: MonteCarloGroundDispersion;
  histogramBins: MonteCarloHistogramBin[];
  runs: MonteCarloRunSample[];
}

export interface MonteCarloInputParams {
  timeArr: number[];
  thrustArr: number[];
  propellantMassArr: number[];
  totalDryMassKg: number;
  rocketDiameterM: number;
  launchAltitudeM: number;
  launchTempC: number;
  launchPressurePa?: number;
  machRef?: number[];
  cdRef?: number[];
  flightPathAngleDeg: number;
  railAzimuth?: RailAzimuth;
  railLengthM: number;
  windSpeedMs: number;
  recoveryMode: RecoveryMode;
  chuteDiameterM: number;
  chuteCd: number;
  drogueDiameterM: number;
  drogueCd: number;
  mainDeployAltM: number;
  config: MonteCarloConfig;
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

function buildHistogram(values: number[], targetBins = 12): MonteCarloHistogramBin[] {
  if (values.length === 0) return [];
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal;
  if (span < 1e-6) {
    return [
      {
        binMin: minVal,
        binMax: maxVal,
        mid: minVal,
        label: `${minVal.toFixed(0)}`,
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
      label: `${Math.round(mid)}`,
      count,
      pct: (count / values.length) * 100,
    };
  });
}

function sampleSegmentIndices(startIdx: number, endIdx: number, count: number): number[] {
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

function downsampleTrace(
  trace: TrajectoryPoint2D[] | undefined,
  maxAscentPoints = 115,
  maxDescentPoints = 85
): TrajectoryPoint2D[] {
  if (!trace || trace.length === 0) return [];
  if (trace.length <= maxAscentPoints + maxDescentPoints) return trace;

  let peakIdx = 0;
  let peakH = -Infinity;
  for (let i = 0; i < trace.length; i++) {
    if (trace[i].h > peakH) {
      peakH = trace[i].h;
      peakIdx = i;
    }
  }

  const ascentIdxs = sampleSegmentIndices(0, peakIdx, maxAscentPoints);
  const hasDescent = peakIdx < trace.length - 1;
  const descentIdxs = hasDescent
    ? sampleSegmentIndices(peakIdx + 1, trace.length - 1, maxDescentPoints)
    : [];

  return [...ascentIdxs, ...descentIdxs].map((idx) => trace[idx]);
}

function azimuthToMathAngleRad(azimuthDeg: RailAzimuth): number {
  const norm = ((Number.isFinite(azimuthDeg) ? azimuthDeg : 0) % 360 + 360) % 360;
  return ((90 - norm) * Math.PI) / 180; // 0° = +Y North, 90° = +X East, 180° = -Y South, 270° = -X West
}

function interpTraceHeight(
  trace: TrajectoryPoint2D[],
  targetT: number,
  clampGroundIfEnded: boolean
): number | null {
  const n = trace.length;
  if (n === 0) return null;
  if (targetT <= trace[0].t) return trace[0].h;
  if (targetT > trace[n - 1].t) {
    if (clampGroundIfEnded && trace[n - 1].h <= 1.5) return 0;
    return null;
  }
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (trace[mid].t <= targetT) lo = mid;
    else hi = mid;
  }
  const dt = trace[hi].t - trace[lo].t;
  if (dt <= 1e-9) return trace[lo].h;
  const frac = (targetT - trace[lo].t) / dt;
  return Math.max(0, trace[lo].h + frac * (trace[hi].h - trace[lo].h));
}

function buildTrajectoryEnvelope(
  runs: MonteCarloRunSample[],
  nominalTrace: TrajectoryPoint2D[],
  nominalApogeeTimeS: number,
  recoveryMode: RecoveryMode,
  ascentSlices = 96,
  descentSlices = 78
): MonteCarloTrajectoryEnvelopePoint[] {
  if (runs.length === 0) return [];
  const isRecovery = recoveryMode !== 'none';

  let maxEnvT = nominalTrace.length > 0 ? nominalTrace[nominalTrace.length - 1].t : 1;
  let minAscentEndT = Infinity;
  let maxApogeeT = Math.max(0.5, nominalApogeeTimeS);
  for (const r of runs) {
    if (r.apogeeTimeS > maxApogeeT) maxApogeeT = r.apogeeTimeS;
    if (r.trajectory.length > 0) {
      const lastT = r.trajectory[r.trajectory.length - 1].t;
      if (isRecovery) {
        if (lastT > maxEnvT) maxEnvT = lastT;
      } else {
        if (lastT < minAscentEndT) minAscentEndT = lastT;
      }
    }
  }
  // In Ascent-Only mode, cut off statistical envelope at the earliest apogee so finished runs
  // never clamp horizontally or introduce survivorship bias into mean/sigma curves.
  const endT = isRecovery
    ? Math.max(0.5, maxEnvT)
    : Math.max(0.5, Number.isFinite(minAscentEndT) ? minAscentEndT : maxEnvT);

  // Non-uniform phase-aware time grid: keep high temporal resolution during ascent (~0.15-0.3s)
  // even when parachute recovery extends total flight duration to several hundred seconds.
  const ascentCutoffT = isRecovery ? Math.min(endT, Math.max(1.0, maxApogeeT * 1.15)) : endT;
  const sampleTimes: number[] = [];
  for (let k = 0; k < ascentSlices; k++) {
    sampleTimes.push((k / Math.max(1, ascentSlices - 1)) * ascentCutoffT);
  }
  if (isRecovery && endT > ascentCutoffT + 0.25) {
    for (let k = 1; k <= descentSlices; k++) {
      sampleTimes.push(ascentCutoffT + (k / descentSlices) * (endT - ascentCutoffT));
    }
  }

  const envelope: MonteCarloTrajectoryEnvelopePoint[] = [];
  for (const t of sampleTimes) {
    const activeVals: number[] = [];
    for (let i = 0; i < runs.length; i++) {
      const hVal = interpTraceHeight(runs[i].trajectory, t, isRecovery);
      if (hVal !== null) activeVals.push(hVal);
    }
    if (activeVals.length === 0) continue;
    const stats = computeStats(activeVals);
    envelope.push({
      t,
      p10: stats.p10,
      p50: stats.p50,
      p90: stats.p90,
      mean: stats.mean,
      stdDev: stats.stdDev,
      minus1Sigma: Math.max(0, stats.mean - stats.stdDev),
      plus1Sigma: stats.mean + stats.stdDev,
      minus2Sigma: Math.max(0, stats.mean - 2 * stats.stdDev),
      plus2Sigma: stats.mean + 2 * stats.stdDev,
      minus3Sigma: Math.max(0, stats.mean - 3 * stats.stdDev),
      plus3Sigma: stats.mean + 3 * stats.stdDev,
      nominal: interpTraceHeight(nominalTrace, t, isRecovery),
    });
  }
  return envelope;
}

function computeGroundDispersion(
  runs: MonteCarloRunSample[],
  nominalXM: number,
  nominalYM: number,
  meanDownrangeM: number,
  railAzimuth: RailAzimuth
): MonteCarloGroundDispersion {
  if (runs.length === 0) {
    return {
      meanXM: nominalXM,
      meanYM: nominalYM,
      meanDownrangeM,
      nominalXM,
      nominalYM,
      railAzimuth,
      angleRad: 0,
      sigmaMajorM: 0,
      sigmaMinorM: 0,
      varMajorM2: 0,
      varMinorM2: 0,
      totalStdDevM: 0,
      totalVarM2: 0,
      rx1Sigma: 0,
      ry1Sigma: 0,
      rx2Sigma: 0,
      ry2Sigma: 0,
      rx50: 0,
      ry50: 0,
      rx90: 0,
      ry90: 0,
      isNearCircular: true,
      maxAbsCoordM: Math.max(50, Math.hypot(nominalXM, nominalYM)),
    };
  }
  let sumX = 0;
  let sumY = 0;
  let maxAbs = Math.max(Math.abs(nominalXM), Math.abs(nominalYM));
  for (const r of runs) {
    sumX += r.landingXM;
    sumY += r.landingYM;
    const ax = Math.abs(r.landingXM);
    const ay = Math.abs(r.landingYM);
    if (ax > maxAbs) maxAbs = ax;
    if (ay > maxAbs) maxAbs = ay;
  }
  const meanXM = sumX / runs.length;
  const meanYM = sumY / runs.length;

  let cxx = 0;
  let cyy = 0;
  let cxy = 0;
  for (const r of runs) {
    const dx = r.landingXM - meanXM;
    const dy = r.landingYM - meanYM;
    cxx += dx * dx;
    cyy += dy * dy;
    cxy += dx * dy;
  }
  const denom = Math.max(1, runs.length - 1);
  cxx /= denom;
  cyy /= denom;
  cxy /= denom;

  const trace = cxx + cyy;
  const diff = Math.hypot(cxx - cyy, 2 * cxy);
  const lambda1 = Math.max(0, 0.5 * (trace + diff));
  const lambda2 = Math.max(0, 0.5 * (trace - diff));
  const angleRad = 0.5 * Math.atan2(2 * cxy, cxx - cyy);

  const sigmaMajorM = Math.sqrt(lambda1);
  const sigmaMinorM = Math.sqrt(lambda2);

  // 2D Chi-squared scaling factors for 50% (most probable core) and 90% impact zones
  const s50 = Math.sqrt(1.38629436);
  const s90 = Math.sqrt(4.60517019);
  const rx50 = s50 * sigmaMajorM;
  const ry50 = s50 * sigmaMinorM;
  const rx90 = s90 * sigmaMajorM;
  const ry90 = s90 * sigmaMinorM;

  return {
    meanXM,
    meanYM,
    meanDownrangeM,
    nominalXM,
    nominalYM,
    railAzimuth,
    angleRad,
    sigmaMajorM,
    sigmaMinorM,
    varMajorM2: lambda1,
    varMinorM2: lambda2,
    totalStdDevM: Math.sqrt(trace),
    totalVarM2: trace,
    rx1Sigma: sigmaMajorM,
    ry1Sigma: sigmaMinorM,
    rx2Sigma: 2 * sigmaMajorM,
    ry2Sigma: 2 * sigmaMinorM,
    rx50,
    ry50,
    rx90,
    ry90,
    isNearCircular: sigmaMajorM > 1e-6 ? sigmaMinorM / sigmaMajorM >= 0.85 : true,
    maxAbsCoordM: Math.max(25, maxAbs, Math.hypot(meanXM, meanYM) + rx90 * 1.1),
  };
}

/**
 * Downsamples dense burn curves (>700 pts) to ~450-600 pts for fast Monte Carlo
 * while strictly preserving start/end points and total impulse (trapezoidal).
 */
function prepareMotorSeriesForMc(
  timeArr: number[],
  thrustArr: number[],
  propMassArr: number[]
): { t: number[]; thrust: number[]; propMass: number[] } {
  const n = Math.min(timeArr.length, thrustArr.length, propMassArr.length);
  if (n <= 650) {
    return {
      t: timeArr.slice(0, n),
      thrust: thrustArr.slice(0, n),
      propMass: propMassArr.slice(0, n),
    };
  }
  const t0 = timeArr[0] ?? 0;
  const tEnd = timeArr[n - 1] ?? 0;
  const duration = Math.max(1e-6, tEnd - t0);
  const targetStepDt = Math.max(0.01, duration / 500);

  const outT: number[] = [timeArr[0]];
  const outThrust: number[] = [thrustArr[0]];
  const outProp: number[] = [propMassArr[0]];
  let lastKeptT = timeArr[0];

  for (let i = 1; i < n - 1; i++) {
    if (timeArr[i] - lastKeptT >= targetStepDt) {
      outT.push(timeArr[i]);
      outThrust.push(thrustArr[i]);
      outProp.push(propMassArr[i]);
      lastKeptT = timeArr[i];
    }
  }
  outT.push(timeArr[n - 1]);
  outThrust.push(thrustArr[n - 1]);
  outProp.push(propMassArr[n - 1]);

  // Preserve exact trapezoidal total impulse so apogee bias stays < 0.05%
  const integ = (tt: number[], ff: number[]) => {
    let s = 0;
    for (let i = 1; i < tt.length; i++) {
      s += 0.5 * (ff[i] + ff[i - 1]) * Math.max(0, tt[i] - tt[i - 1]);
    }
    return s;
  };
  const origImpulse = integ(timeArr, thrustArr);
  const dsImpulse = integ(outT, outThrust);
  if (origImpulse > 1e-3 && dsImpulse > 1e-3) {
    const corr = origImpulse / dsImpulse;
    for (let i = 0; i < outThrust.length; i++) {
      outThrust[i] *= corr;
    }
  }
  return { t: outT, thrust: outThrust, propMass: outProp };
}

export function runMonteCarloSimulation(params: MonteCarloInputParams): MonteCarloSummary {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const cfg = normalizeMonteCarloConfig(params.config);
  const seed = params.seed ?? (Date.now() ^ 0x9e3779b9);
  const rand = createMulberry32(seed);
  const randn = createNormalSampler(rand);

  const prepared = prepareMotorSeriesForMc(
    params.timeArr,
    params.thrustArr,
    params.propellantMassArr
  );
  const { mach_ref, cd_ref } = sanitizeMachCdPairs(params.machRef, params.cdRef);

  const nomDryMass = Math.max(0.05, params.totalDryMassKg);
  const nomPadAtmo = computeStandardAtmosphere(
    params.launchAltitudeM,
    params.launchTempC,
    params.launchAltitudeM,
    params.launchPressurePa
  );
  const nomPadPressHpa = nomPadAtmo.pressurePa / 100;

  // Baseline nominal run on prepared series for unbiased delta reference
  const nominalRes = calculateApogee(
    prepared.t,
    prepared.thrust,
    prepared.propMass.map((m) => m + nomDryMass),
    nomDryMass,
    params.rocketDiameterM,
    params.launchAltitudeM,
    params.launchTempC,
    mach_ref,
    cd_ref,
    params.flightPathAngleDeg,
    {
      railLengthM: params.railLengthM,
      windSpeedMs: params.windSpeedMs,
      recoveryMode: params.recoveryMode,
      chuteDiameterM: params.chuteDiameterM,
      chuteCd: params.chuteCd,
      drogueDiameterM: params.drogueDiameterM,
      drogueCd: params.drogueCd,
      mainDeployAltM: params.mainDeployAltM,
      launchPressurePa: params.launchPressurePa,
      summaryOnly: true,
      traceDtS: 0.12,
    }
  );
  const nominalTrace = downsampleTrace(nominalRes.trace, 115, 85);
  const nominalSignedRange = nominalRes.landingRange ?? nominalRes.maxRange;
  const railAzimuth: RailAzimuth = typeof params.railAzimuth === 'number' && Number.isFinite(params.railAzimuth)
    ? ((params.railAzimuth % 360) + 360) % 360
    : 0;
  const baseTheta = azimuthToMathAngleRad(railAzimuth);
  const nominalXM = nominalSignedRange * Math.cos(baseTheta);
  const nominalYM = nominalSignedRange * Math.sin(baseTheta);

  const runs: MonteCarloRunSample[] = [];
  const apogees: number[] = [];
  const apogeeTimes: number[] = [];
  const maxVels: number[] = [];
  const railExitVels: number[] = [];
  const landingDrifts: number[] = [];
  const descentRates: number[] = [];
  let safeRailCount = 0;

  for (let i = 0; i < cfg.numRuns; i++) {
    // 1. Wind speed
    const windRun = cfg.windSpeed.enabled
      ? params.windSpeedMs + randn() * cfg.windSpeed.sigmaMs
      : params.windSpeedMs;

    // 2. Launch rail angle (symmetric tilt off zenith around nominal)
    let angleRun = params.flightPathAngleDeg;
    if (cfg.launchAngle.enabled && cfg.launchAngle.sigmaDeg > 0) {
      const tiltFromZenith = (90 - params.flightPathAngleDeg) + randn() * cfg.launchAngle.sigmaDeg;
      angleRun = Math.max(15, 90 - Math.min(75, Math.abs(tiltFromZenith)));
    }

    // 3. Aerodynamic drag scale
    const cdScale = cfg.aeroCd.enabled
      ? Math.max(0.35, 1 + randn() * (cfg.aeroCd.sigmaPct / 100))
      : 1.0;
    const cdScaled = cdScale === 1.0 ? cd_ref : cd_ref.map((v) => v * cdScale);

    // 4. Motor thrust / impulse scale
    const thrustScale = cfg.motorImpulse.enabled
      ? Math.max(0.45, 1 + randn() * (cfg.motorImpulse.sigmaPct / 100))
      : 1.0;
    const thrustScaled =
      thrustScale === 1.0 ? prepared.thrust : prepared.thrust.map((f) => f * thrustScale);

    // 5. Dry rocket mass
    const dryScale = cfg.dryMass.enabled
      ? Math.max(0.5, 1 + randn() * (cfg.dryMass.sigmaPct / 100))
      : 1.0;
    const dryMassRun = Math.max(0.05, nomDryMass * dryScale);
    const totalMassRun = prepared.propMass.map((m) => m + dryMassRun);

    // 6. Recovery dispersion (Cd chute & dual-deploy altitude)
    const chuteCdScale =
      cfg.recovery.enabled && params.recoveryMode !== 'none'
        ? Math.max(0.35, 1 + randn() * (cfg.recovery.sigmaChuteCdPct / 100))
        : 1.0;
    const mainAltRun =
      cfg.recovery.enabled && params.recoveryMode === 'dual'
        ? Math.max(20, params.mainDeployAltM + randn() * cfg.recovery.sigmaDeployAltM)
        : params.mainDeployAltM;

    // 7. Launch site atmosphere (Temp C & Pad Pressure hPa)
    const tempRun = cfg.atmosphere.enabled
      ? params.launchTempC + randn() * cfg.atmosphere.sigmaTempC
      : params.launchTempC;
    const pressHpaRun = cfg.atmosphere.enabled
      ? Math.max(300, Math.min(1150, nomPadPressHpa + randn() * cfg.atmosphere.sigmaPressHpa))
      : nomPadPressHpa;
    const launchPressPaRun = cfg.atmosphere.enabled
      ? pressHpaRun * 100
      : params.launchPressurePa;

    const sim = calculateApogee(
      prepared.t,
      thrustScaled,
      totalMassRun,
      dryMassRun,
      params.rocketDiameterM,
      params.launchAltitudeM,
      tempRun,
      mach_ref,
      cdScaled,
      angleRun,
      {
        railLengthM: params.railLengthM,
        windSpeedMs: windRun,
        recoveryMode: params.recoveryMode,
        chuteDiameterM: params.chuteDiameterM,
        chuteCd: params.chuteCd * chuteCdScale,
        drogueDiameterM: params.drogueDiameterM,
        drogueCd: params.drogueCd * chuteCdScale,
        mainDeployAltM: mainAltRun,
        launchPressurePa: launchPressPaRun,
        summaryOnly: true,
        traceDtS: 0.12,
      }
    );

    const minSafe = sim.minRecommendedRailVel ?? computeMinSafeRailVelocity(windRun);
    const railSafe = Boolean(sim.clearedRail && sim.railExitVelocity >= minSafe);
    if (railSafe) safeRailCount++;

    const signedRange = sim.landingRange ?? sim.maxRange;
    const descent = sim.descentRateMs ?? 0;
    const flightTime = sim.landingTime ?? sim.apogeeTime;

    // 2D ground dispersion preserving rail azimuth (0° = North clockwise) + realistic 2D wind gusts
    let landingXM = 0;
    let landingYM = 0;
    const absNomWind = Math.abs(params.windSpeedMs);
    const isNearVerticalRail = 90 - params.flightPathAngleDeg < 0.5;
    if (absNomWind < 0.8 && isNearVerticalRail) {
      // Pure vertical launch with negligible prevailing wind: isotropic 2D wind gusts -> realistic circle
      const railJitterRad = cfg.launchAngle.enabled ? randn() * ((3 * Math.PI) / 180) : 0;
      const railHeading = baseTheta + railJitterRad;
      const gustMag = Math.abs(signedRange - nominalSignedRange);
      const gustAngle = rand() * 2 * Math.PI;
      landingXM = nominalSignedRange * Math.cos(railHeading) + gustMag * Math.cos(gustAngle);
      landingYM = nominalSignedRange * Math.sin(railHeading) + gustMag * Math.sin(gustAngle);
    } else if (absNomWind < 0.8) {
      // Tilted rail with negligible prevailing wind: longitudinal dispersion along rail heading + perpendicular crosswind gusts
      const azimuthJitterRad = cfg.launchAngle.enabled ? randn() * ((3 * Math.PI) / 180) : 0;
      const heading = baseTheta + azimuthJitterRad;
      const crossSigned =
        cfg.windSpeed.enabled && cfg.windSpeed.sigmaMs > 0
          ? randn() * Math.max(0.5, Math.abs(signedRange - nominalSignedRange) * 0.75)
          : 0;
      landingXM = signedRange * Math.cos(heading) - crossSigned * Math.sin(heading);
      landingYM = signedRange * Math.sin(heading) + crossSigned * Math.cos(heading);
    } else {
      // Prevailing wind present: align trajectory along rail/wind heading with ±14° wind meander
      const meanderDeg = cfg.windSpeed.enabled ? 14 : cfg.launchAngle.enabled ? 5 : 0;
      const dPhi = meanderDeg > 0 ? randn() * ((meanderDeg * Math.PI) / 180) : 0;
      landingXM = signedRange * Math.cos(baseTheta + dPhi);
      landingYM = signedRange * Math.sin(baseTheta + dPhi);
    }
    const drift = Math.hypot(landingXM, landingYM);

    apogees.push(sim.maxApogee);
    apogeeTimes.push(sim.apogeeTime);
    maxVels.push(sim.maxVelocity);
    railExitVels.push(sim.railExitVelocity);
    landingDrifts.push(drift);
    if (params.recoveryMode !== 'none' && sim.descentRateMs !== undefined) {
      descentRates.push(descent);
    }

    runs.push({
      runIndex: i + 1,
      apogeeM: sim.maxApogee,
      apogeeTimeS: sim.apogeeTime,
      maxVelocityMs: sim.maxVelocity,
      maxAccelMs2: sim.maxAcceleration,
      railExitVelMs: sim.railExitVelocity,
      minSafeRailVelMs: minSafe,
      railSafe,
      landingDriftM: drift,
      signedLandingRangeM: signedRange,
      landingXM,
      landingYM,
      descentRateMs: descent,
      flightTimeS: flightTime,
      trajectory: downsampleTrace(sim.trace, 115, 85),
      windMs: windRun,
      launchAngleDeg: angleRun,
      cdScale,
      thrustScale,
      dryMassKg: dryMassRun,
      chuteCdScale,
      tempC: tempRun,
      pressureHpa: pressHpaRun,
    });
  }

  const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const landingDriftStats = computeStats(landingDrifts);
  const trajectoryEnvelope = buildTrajectoryEnvelope(
    runs,
    nominalTrace,
    nominalRes.apogeeTime,
    params.recoveryMode,
    96,
    78
  );
  const groundDispersion = computeGroundDispersion(
    runs,
    nominalXM,
    nominalYM,
    landingDriftStats.mean,
    railAzimuth
  );

  return {
    numRuns: cfg.numRuns,
    elapsedMs: Math.max(1, endMs - startMs),
    nominalApogeeM: nominalRes.maxApogee,
    nominalApogeeTimeS: nominalRes.apogeeTime,
    nominalDownrangeM: Math.abs(nominalSignedRange),
    nominalTrace,
    recoveryMode: params.recoveryMode,
    railAzimuth,
    flightPathAngleDeg: params.flightPathAngleDeg,
    safeRailCount,
    safeRailPct: cfg.numRuns > 0 ? (safeRailCount / cfg.numRuns) * 100 : 0,
    apogeeStats: computeStats(apogees),
    apogeeTimeStats: computeStats(apogeeTimes),
    maxVelStats: computeStats(maxVels),
    railExitVelStats: computeStats(railExitVels),
    landingDriftStats,
    descentRateStats: descentRates.length > 0 ? computeStats(descentRates) : null,
    trajectoryEnvelope,
    groundDispersion,
    histogramBins: buildHistogram(apogees),
    runs,
  };
}

export function buildMonteCarloCsv(summary: MonteCarloSummary): string {
  const headers = [
    'Run',
    'Apogee_AGL_m',
    'Max_Vel_m_s',
    'Max_Accel_m_s2',
    'Rail_Exit_Vel_m_s',
    'Min_Safe_Rail_Vel_m_s',
    'Rail_Safe',
    'Landing_Drift_m',
    'Landing_X_m',
    'Landing_Y_m',
    'Descent_Rate_m_s',
    'Flight_Time_s',
    'Wind_m_s',
    'Launch_Angle_deg',
    'Cd_Scale',
    'Thrust_Scale',
    'Dry_Mass_kg',
    'Chute_Cd_Scale',
    'Temp_C',
    'Pad_Pressure_hPa',
  ];
  const lines = [headers.join(',')];
  for (const r of summary.runs) {
    lines.push(
      [
        r.runIndex,
        r.apogeeM.toFixed(2),
        r.maxVelocityMs.toFixed(2),
        r.maxAccelMs2.toFixed(2),
        r.railExitVelMs.toFixed(2),
        r.minSafeRailVelMs.toFixed(2),
        r.railSafe ? 1 : 0,
        r.landingDriftM.toFixed(2),
        r.landingXM.toFixed(2),
        r.landingYM.toFixed(2),
        r.descentRateMs.toFixed(2),
        r.flightTimeS.toFixed(2),
        r.windMs.toFixed(2),
        r.launchAngleDeg.toFixed(2),
        r.cdScale.toFixed(4),
        r.thrustScale.toFixed(4),
        r.dryMassKg.toFixed(3),
        r.chuteCdScale.toFixed(4),
        r.tempC.toFixed(2),
        r.pressureHpa.toFixed(2),
      ].join(',')
    );
  }
  return lines.join('\n');
}
