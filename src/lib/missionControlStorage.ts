/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import { RecoveryMode, getAtmosphericPressurePa } from './apogee';

export const MC_STORAGE_KEY = 'hermes_mc_params';
export const MC_DRAFT_STORAGE_KEY = 'hermes_mc_draft_params';
export const MC_AERO_STORAGE_KEY = 'hermes_mc_aero_data';
export const MC_EXP_STORAGE_KEY = 'hermes_mc_exp_data';
export const HERMES_MC_IMPORTED_EVENT = 'hermes-mc-imported';

export type ExpDataType = 'time_thrust' | 'time_pressure' | 'time_both' | 'time_p_time_f';
export type PadPressureUnit = 'hPa' | 'Pa' | 'kPa' | 'MPa' | 'bar' | 'atm';
export type RailAzimuth = number; // Compass bearing in degrees [0, 360): 0° = N, 90° = E, 180° = S, 270° = W

export interface MissionControlFlightParams {
  emptyRocketMass: number;
  rocketDiameter: number;
  launchAltitude: number;
  launchTemp: number;
  useCustomLaunchPressure: boolean;
  launchPressureHpa: number;
  padPressureUnit?: PadPressureUnit;
  flightPathAngle: number;
  railAzimuth: RailAzimuth;
  railLengthM: number;
  windSpeedMs: number;
  recoveryMode: RecoveryMode;
  chuteDiameterM: number;
  chuteCd: number;
  drogueDiameterM: number;
  drogueCd: number;
  mainDeployAltM: number;
}

export interface MissionControlAeroData {
  useAeroData: boolean;
  aeroFileName: string;
  aeroDataRaw: string;
}

export interface ExperimentalDataPoint {
  t: number;
  p: number;
  f: number;
}

export interface MissionControlExpData {
  expDataRaw: ExperimentalDataPoint[];
  presUnit: string;
  forceUnit: string;
  expDataType: ExpDataType;
}

export interface MissionControlSnapshot {
  params: MissionControlFlightParams;
  aerodynamics: MissionControlAeroData;
  experimental?: MissionControlExpData;
}

export const DEFAULT_MC_FLIGHT_PARAMS: MissionControlFlightParams = {
  emptyRocketMass: 6.5,
  rocketDiameter: 80,
  launchAltitude: 169,
  launchTemp: 28,
  useCustomLaunchPressure: false,
  launchPressureHpa: 993.11,
  padPressureUnit: 'hPa',
  flightPathAngle: 90,
  railAzimuth: 0,
  railLengthM: 2.0,
  windSpeedMs: 0,
  recoveryMode: 'single',
  chuteDiameterM: 1.5,
  chuteCd: 1.5,
  drogueDiameterM: 0.45,
  drogueCd: 1.5,
  mainDeployAltM: 300,
};

export function parsePadPressureUnit(raw: unknown): PadPressureUnit {
  if (raw === 'Pa' || raw === 'hPa' || raw === 'kPa' || raw === 'MPa' || raw === 'bar' || raw === 'atm') {
    return raw;
  }
  return 'hPa';
}

export function hpaToPressureUnit(hpa: number, unit: PadPressureUnit): number {
  switch (unit) {
    case 'Pa':
      return hpa * 100;
    case 'kPa':
      return hpa / 10;
    case 'MPa':
      return hpa / 10000;
    case 'bar':
      return hpa / 1000;
    case 'atm':
      return hpa / 1013.25;
    case 'hPa':
    default:
      return hpa;
  }
}

export function pressureUnitToHpa(val: number, unit: PadPressureUnit): number {
  switch (unit) {
    case 'Pa':
      return val / 100;
    case 'kPa':
      return val * 10;
    case 'MPa':
      return val * 10000;
    case 'bar':
      return val * 1000;
    case 'atm':
      return val * 1013.25;
    case 'hPa':
    default:
      return val;
  }
}

export function formatPressureInUnit(hpa: number, unit: PadPressureUnit): string {
  const v = hpaToPressureUnit(hpa, unit);
  switch (unit) {
    case 'Pa':
      return String(Math.round(v));
    case 'hPa':
      return Number(v.toFixed(2)).toString();
    case 'kPa':
      return Number(v.toFixed(3)).toString();
    case 'MPa':
      return Number(v.toFixed(5)).toString();
    case 'bar':
      return Number(v.toFixed(4)).toString();
    case 'atm':
      return Number(v.toFixed(4)).toString();
    default:
      return Number(v.toFixed(2)).toString();
  }
}

export function getEffectiveLaunchPressurePa(params: Pick<MissionControlFlightParams, 'useCustomLaunchPressure' | 'launchPressureHpa'>): number | undefined {
  if (
    params.useCustomLaunchPressure &&
    typeof params.launchPressureHpa === 'number' &&
    Number.isFinite(params.launchPressureHpa) &&
    params.launchPressureHpa > 50
  ) {
    return params.launchPressureHpa * 100;
  }
  return undefined;
}

export const DEFAULT_MC_AERO_DATA: MissionControlAeroData = {
  useAeroData: false,
  aeroFileName: '',
  aeroDataRaw: '',
};

export const DEFAULT_MC_EXP_DATA: MissionControlExpData = {
  expDataRaw: [],
  presUnit: 'MPa',
  forceUnit: 'N',
  expDataType: 'time_thrust',
};

export function parseRecoveryMode(raw: unknown): RecoveryMode {
  if (raw === 'none' || raw === 'single' || raw === 'dual') return raw;
  return 'single';
}

export function parseRailAzimuth(raw: unknown): RailAzimuth {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const mod = ((raw % 360) + 360) % 360;
    return Number(mod.toFixed(2));
  }
  if (raw === 'N' || raw === 'auto') return 0;
  if (raw === 'E') return 90;
  if (raw === 'S') return 180;
  if (raw === 'W') return 270;
  if (typeof raw === 'string') {
    const parsed = parseFloat(raw);
    if (Number.isFinite(parsed)) {
      return Number((((parsed % 360) + 360) % 360).toFixed(2));
    }
  }
  return 0;
}

export function azimuthDegToCardinal(deg: number, westLabel = 'W'): string {
  const norm = ((deg % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', `S${westLabel}`, westLabel, `N${westLabel}`];
  const idx = Math.round(norm / 45) % 8;
  return dirs[idx];
}

export function normalizeMcFlightParams(raw: any): MissionControlFlightParams {
  const p = raw && typeof raw === 'object' ? raw : {};
  const launchAltitude =
    typeof p.launchAltitude === 'number' && Number.isFinite(p.launchAltitude)
      ? p.launchAltitude
      : DEFAULT_MC_FLIGHT_PARAMS.launchAltitude;
  const isaPadHpa = Number((getAtmosphericPressurePa(launchAltitude) / 100).toFixed(2));
  return {
    emptyRocketMass:
      typeof p.emptyRocketMass === 'number' && Number.isFinite(p.emptyRocketMass)
        ? Math.max(0, p.emptyRocketMass)
        : DEFAULT_MC_FLIGHT_PARAMS.emptyRocketMass,
    rocketDiameter:
      typeof p.rocketDiameter === 'number' && Number.isFinite(p.rocketDiameter)
        ? Math.max(1, p.rocketDiameter)
        : DEFAULT_MC_FLIGHT_PARAMS.rocketDiameter,
    launchAltitude,
    launchTemp:
      typeof p.launchTemp === 'number' && Number.isFinite(p.launchTemp)
        ? p.launchTemp
        : DEFAULT_MC_FLIGHT_PARAMS.launchTemp,
    useCustomLaunchPressure: Boolean(p.useCustomLaunchPressure),
    launchPressureHpa:
      typeof p.launchPressureHpa === 'number' && Number.isFinite(p.launchPressureHpa)
        ? Math.max(250, Math.min(1150, p.launchPressureHpa))
        : isaPadHpa,
    padPressureUnit: parsePadPressureUnit(p.padPressureUnit),
    flightPathAngle:
      typeof p.flightPathAngle === 'number' && Number.isFinite(p.flightPathAngle)
        ? Math.max(0, Math.min(90, p.flightPathAngle))
        : DEFAULT_MC_FLIGHT_PARAMS.flightPathAngle,
    railAzimuth: parseRailAzimuth(p.railAzimuth),
    railLengthM:
      typeof p.railLengthM === 'number' && Number.isFinite(p.railLengthM)
        ? Math.max(0.2, p.railLengthM)
        : DEFAULT_MC_FLIGHT_PARAMS.railLengthM,
    windSpeedMs:
      typeof p.windSpeedMs === 'number' && Number.isFinite(p.windSpeedMs)
        ? p.windSpeedMs
        : DEFAULT_MC_FLIGHT_PARAMS.windSpeedMs,
    recoveryMode: parseRecoveryMode(p.recoveryMode),
    chuteDiameterM:
      typeof p.chuteDiameterM === 'number' && Number.isFinite(p.chuteDiameterM)
        ? Math.max(0.1, p.chuteDiameterM)
        : DEFAULT_MC_FLIGHT_PARAMS.chuteDiameterM,
    chuteCd:
      typeof p.chuteCd === 'number' && Number.isFinite(p.chuteCd)
        ? Math.max(0.1, p.chuteCd)
        : DEFAULT_MC_FLIGHT_PARAMS.chuteCd,
    drogueDiameterM:
      typeof p.drogueDiameterM === 'number' && Number.isFinite(p.drogueDiameterM)
        ? Math.max(0.1, p.drogueDiameterM)
        : DEFAULT_MC_FLIGHT_PARAMS.drogueDiameterM,
    drogueCd:
      typeof p.drogueCd === 'number' && Number.isFinite(p.drogueCd)
        ? Math.max(0.1, p.drogueCd)
        : DEFAULT_MC_FLIGHT_PARAMS.drogueCd,
    mainDeployAltM:
      typeof p.mainDeployAltM === 'number' && Number.isFinite(p.mainDeployAltM)
        ? Math.max(10, p.mainDeployAltM)
        : DEFAULT_MC_FLIGHT_PARAMS.mainDeployAltM,
  };
}

export function parseAeroDataRaw(
  useAeroData: boolean,
  aeroDataRaw: string
): { mach: number[]; cd: number[] } | null {
  if (!useAeroData || !aeroDataRaw || aeroDataRaw.trim() === '') {
    return null;
  }
  const lines = aeroDataRaw.split(/\r?\n/);
  const mach: number[] = [];
  const cd: number[] = [];
  for (const line of lines) {
    const parts = line.split(/[\t,;]+/);
    if (parts.length >= 2) {
      const valM = parseFloat(parts[0].replace(',', '.'));
      const valC = parseFloat(parts[1].replace(',', '.'));
      if (!isNaN(valM) && !isNaN(valC)) {
        mach.push(valM);
        cd.push(valC);
      }
    }
  }
  return mach.length > 0 ? { mach, cd } : null;
}

function parseStoredMcParams(storageKey: string): MissionControlFlightParams | null {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return null;
    const p = JSON.parse(raw);
    if (p && typeof p === 'object') {
      return normalizeMcFlightParams(p);
    }
  } catch {
    // ignore storage parse errors
  }
  return null;
}

export function loadSavedMissionControlParams(): MissionControlFlightParams {
  return parseStoredMcParams(MC_STORAGE_KEY) ?? { ...DEFAULT_MC_FLIGHT_PARAMS };
}

export function loadDraftMissionControlParams(): MissionControlFlightParams {
  return parseStoredMcParams(MC_DRAFT_STORAGE_KEY) ?? loadSavedMissionControlParams();
}

export function saveMissionControlParams(
  params: MissionControlFlightParams,
  alsoDraft: boolean = true
): void {
  const normalized = normalizeMcFlightParams(params);
  try {
    localStorage.setItem(MC_STORAGE_KEY, JSON.stringify(normalized));
    if (alsoDraft) {
      localStorage.setItem(MC_DRAFT_STORAGE_KEY, JSON.stringify(normalized));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function saveMissionControlDraft(params: MissionControlFlightParams): void {
  const normalized = normalizeMcFlightParams(params);
  try {
    localStorage.setItem(MC_DRAFT_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage quota errors
  }
}

export function normalizeMcAeroData(raw: any): MissionControlAeroData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_MC_AERO_DATA };
  return {
    useAeroData: Boolean(raw.useAeroData),
    aeroFileName: typeof raw.aeroFileName === 'string' ? raw.aeroFileName : '',
    aeroDataRaw: typeof raw.aeroDataRaw === 'string' ? raw.aeroDataRaw : '',
  };
}

export function loadMissionControlAero(): MissionControlAeroData {
  try {
    const raw = localStorage.getItem(MC_AERO_STORAGE_KEY);
    if (raw) {
      return normalizeMcAeroData(JSON.parse(raw));
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_MC_AERO_DATA };
}

export function saveMissionControlAero(aero: MissionControlAeroData): void {
  const normalized = normalizeMcAeroData(aero);
  try {
    localStorage.setItem(MC_AERO_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore
  }
}

export function normalizeMcExpData(raw: any): MissionControlExpData {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_MC_EXP_DATA };
  const validTypes: ExpDataType[] = ['time_thrust', 'time_pressure', 'time_both', 'time_p_time_f'];
  const expDataType: ExpDataType = validTypes.includes(raw.expDataType)
    ? raw.expDataType
    : 'time_thrust';
  const expDataRaw: ExperimentalDataPoint[] = Array.isArray(raw.expDataRaw)
    ? raw.expDataRaw
        .filter((d: any) => d && typeof d === 'object' && Number.isFinite(Number(d.t)))
        .map((d: any) => ({
          t: Number(d.t),
          p: Number.isFinite(Number(d.p)) ? Number(d.p) : 0,
          f: Number.isFinite(Number(d.f)) ? Number(d.f) : 0,
        }))
    : [];
  return {
    expDataRaw,
    presUnit: typeof raw.presUnit === 'string' && raw.presUnit ? raw.presUnit : 'MPa',
    forceUnit: typeof raw.forceUnit === 'string' && raw.forceUnit ? raw.forceUnit : 'N',
    expDataType,
  };
}

export function loadMissionControlExp(): MissionControlExpData {
  try {
    const raw = localStorage.getItem(MC_EXP_STORAGE_KEY);
    if (raw) {
      return normalizeMcExpData(JSON.parse(raw));
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_MC_EXP_DATA };
}

export function saveMissionControlExp(exp: MissionControlExpData): void {
  const normalized = normalizeMcExpData(exp);
  try {
    localStorage.setItem(MC_EXP_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore
  }
}

export function getCompleteMissionControlSnapshot(
  includeExperimental: boolean = true
): MissionControlSnapshot {
  const params = loadDraftMissionControlParams();
  const aerodynamics = loadMissionControlAero();
  const experimental = loadMissionControlExp();
  const snapshot: MissionControlSnapshot = {
    params,
    aerodynamics,
  };
  if (includeExperimental && experimental.expDataRaw.length > 0) {
    snapshot.experimental = experimental;
  }
  return snapshot;
}

export function applyImportedMissionControlSnapshot(
  snapshot: MissionControlSnapshot
): MissionControlSnapshot {
  const normalizedParams = normalizeMcFlightParams(snapshot.params);
  const normalizedAero = normalizeMcAeroData(snapshot.aerodynamics);
  saveMissionControlParams(normalizedParams, true);
  saveMissionControlAero(normalizedAero);

  const hasIncomingExp =
    snapshot.experimental &&
    Array.isArray(snapshot.experimental.expDataRaw) &&
    snapshot.experimental.expDataRaw.length > 0;

  const normalizedExp = hasIncomingExp
    ? normalizeMcExpData(snapshot.experimental)
    : { ...DEFAULT_MC_EXP_DATA };
  saveMissionControlExp(normalizedExp);

  const out: MissionControlSnapshot = {
    params: normalizedParams,
    aerodynamics: normalizedAero,
    ...(hasIncomingExp ? { experimental: normalizedExp } : {}),
  };

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(HERMES_MC_IMPORTED_EVENT, { detail: out }));
  }
  return out;
}
