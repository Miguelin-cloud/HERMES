/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dices,
  Download,
  RotateCcw,
  Wind,
  Compass,
  Gauge,
  Flame,
  Scale,
  Umbrella,
  CloudSun,
  AlertCircle,
  Database,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { SimulationResults } from '../lib/types';
import { RecoveryMode } from '../lib/apogee';
import { RailAzimuth, azimuthDegToCardinal } from '../lib/missionControlStorage';
import { Language } from '../lib/i18n';
import { exportFlightMonteCarloPdf } from '../lib/monteCarloPdfReport';
import { MonteCarloGaussianTable } from './MonteCarloGaussianTable';
import {
  DEFAULT_MONTE_CARLO_CONFIG,
  MonteCarloConfig,
  MonteCarloRunSample,
  MonteCarloSummary,
  buildMonteCarloCsv,
  loadMonteCarloConfig,
  runMonteCarloSimulation,
  saveMonteCarloConfig,
} from '../lib/monteCarlo';

interface MonteCarloPanelProps {
  results: SimulationResults | null;
  totalDryMassKg: number;
  rocketDiameterMm: number;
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
  mcHasPendingChanges?: boolean;
  onApplyMcChanges?: () => void;
  onNavigateToMissionControl?: () => void;
  primaryColor: string;
  secondaryColor: string;
  lang?: Language;
  t: any;
}

function niceAxisStep(approxStep: number): number {
  if (!Number.isFinite(approxStep) || approxStep <= 0) return 1;
  const exp = Math.floor(Math.log10(approxStep));
  const pow10 = Math.pow(10, exp);
  const f = approxStep / pow10;
  if (f <= 1.2) return 1 * pow10;
  if (f <= 2.5) return 2 * pow10;
  if (f <= 5.5) return 5 * pow10;
  return 10 * pow10;
}

function resolveColorWithAlpha(
  color: string,
  alpha: number,
  canvasCtx?: CanvasRenderingContext2D | null
): string {
  const safeAlpha = Math.max(0, Math.min(1, alpha));
  const trimmed = (color || '').trim();
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split('')
            .map((c) => c + c)
            .join('')
        : hex.slice(0, 6);
    if (full.length === 6) {
      const r = parseInt(full.slice(0, 2), 16);
      const g = parseInt(full.slice(2, 4), 16);
      const b = parseInt(full.slice(4, 6), 16);
      if (Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b)) {
        return `rgba(${r}, ${g}, ${b}, ${safeAlpha})`;
      }
    }
  }
  const rgbMatch = trimmed.match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${safeAlpha})`;
  }
  if (canvasCtx) {
    try {
      canvasCtx.save();
      canvasCtx.fillStyle = trimmed || '#3b82f6';
      const parsed = canvasCtx.fillStyle;
      canvasCtx.restore();
      if (typeof parsed === 'string' && parsed.startsWith('#') && parsed !== trimmed) {
        return resolveColorWithAlpha(parsed, safeAlpha);
      }
    } catch {
      // fallback below
    }
  }
  return `rgba(59, 130, 246, ${safeAlpha})`;
}

function azimuthLabelLocalized(azDeg: RailAzimuth, t: any): string {
  const norm = ((Number.isFinite(azDeg) ? azDeg : 0) % 360 + 360) % 360;
  const card = azimuthDegToCardinal(norm, t.mc_cardinal_w || 'W');
  return `${Math.round(norm)}° ${card}`;
}

function azimuthMathAngleRad(azDeg: RailAzimuth): number {
  const norm = ((Number.isFinite(azDeg) ? azDeg : 0) % 360 + 360) % 360;
  return ((90 - norm) * Math.PI) / 180; // 0° = +Y North, 90° = +X East, 180° = -Y South, 270° = -X West
}

function interpNominalAt(trace: { t: number; h: number }[], targetT: number): number | null {
  const n = trace.length;
  if (n === 0) return null;
  if (targetT <= trace[0].t) return trace[0].h;
  if (targetT > trace[n - 1].t) return null;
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

const SigmaField: React.FC<{
  value: number;
  unit: string;
  step?: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  onChange: (val: number) => void;
}> = ({ value, unit, step = 0.5, min = 0, max = 500, disabled, onChange }) => {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  return (
    <div className="flex items-center gap-1 shrink-0">
      <span className="text-[10px] font-mono text-muted-foreground">±</span>
      <input
        type="number"
        step={step}
        min={min}
        max={max}
        disabled={disabled}
        value={draft}
        onChange={(e) => {
          const raw = e.target.value;
          setDraft(raw);
          const parsed = parseFloat(raw.replace(',', '.'));
          if (Number.isFinite(parsed)) {
            onChange(Math.max(min, Math.min(max, parsed)));
          }
        }}
        onBlur={() => setDraft(String(value))}
        className="w-[56px] h-6 px-1.5 text-right text-[11px] font-mono font-semibold bg-background border border-border rounded text-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-45"
      />
      <span className="text-[10px] font-mono text-muted-foreground w-[28px] shrink-0">{unit}</span>
    </div>
  );
};

/* ---------- LEFT CHART: ALTITUDE VS TIME ENVELOPE (GAUSSIAN ±1σ/±2σ/±3σ RED DASHED BANDS) ---------- */
const MonteCarloTrajectoryCanvas: React.FC<{
  summary: MonteCarloSummary;
  primaryColor: string;
  secondaryColor: string;
  t: any;
}> = ({ summary, primaryColor, secondaryColor, t }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 520, height: 270 });
  const [viewScope, setViewScope] = useState<'full' | 'ascent'>('full');
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [mousePx, setMousePx] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (summary.recoveryMode === 'none') {
      setViewScope('full');
    }
  }, [summary.recoveryMode]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pad = { top: 14, right: 18, bottom: 30, left: 50 };
  const plotW = Math.max(40, size.width - pad.left - pad.right);
  const plotH = Math.max(40, size.height - pad.top - pad.bottom);

  const bounds = useMemo(() => {
    const env = summary.trajectoryEnvelope;
    const isAscentOnly = summary.recoveryMode === 'none';

    let maxT: number;
    if (isAscentOnly) {
      maxT = Math.max(1, summary.apogeeTimeStats.max, summary.nominalApogeeTimeS) * 1.04;
    } else if (viewScope === 'ascent') {
      maxT = Math.max(1, summary.apogeeTimeStats.max, summary.nominalApogeeTimeS) * 1.12;
    } else {
      maxT = env.length > 0 ? env[env.length - 1].t : Math.max(10, summary.apogeeTimeStats.max * 2);
    }

    let maxSigmaBand = 0;
    for (const pt of env) {
      if (pt.t <= maxT * 1.01 && pt.plus3Sigma > maxSigmaBand) {
        maxSigmaBand = pt.plus3Sigma;
      }
    }
    const apogee3Sigma = summary.apogeeStats.mean + 3 * summary.apogeeStats.stdDev;
    const maxH =
      Math.max(
        10,
        summary.apogeeStats.max,
        summary.nominalApogeeM,
        maxSigmaBand,
        isAscentOnly ? apogee3Sigma : 0
      ) * 1.06;

    return { maxT: Math.max(1, maxT), maxH };
  }, [summary, viewScope]);

  const hoverInfo = useMemo(() => {
    if (hoverTime === null) return null;
    const env = summary.trajectoryEnvelope;
    if (env.length === 0) return null;

    const envEndT = env[env.length - 1].t;
    const nomH = interpNominalAt(summary.nominalTrace, hoverTime);

    if (hoverTime <= envEndT) {
      let best = env[0];
      let bestDist = Infinity;
      for (const pt of env) {
        const d = Math.abs(pt.t - hoverTime);
        if (d < bestDist) {
          bestDist = d;
          best = pt;
        }
      }
      return { inEnvelope: true as const, t: best.t, envPt: best, nominalH: nomH };
    }
    return {
      inEnvelope: false as const,
      t: hoverTime,
      envPt: null,
      nominalH: nomH,
    };
  }, [hoverTime, summary]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.width, size.height);

    const cs = getComputedStyle(canvas);
    const fgColor = cs.color || '#94a3b8';
    const borderColor = cs.borderColor || 'rgba(148,163,184,0.22)';

    const toX = (time: number) => pad.left + (time / bounds.maxT) * plotW;
    const toY = (alt: number) => pad.top + plotH - (alt / bounds.maxH) * plotH;

    // Grid & ticks
    const yStep = niceAxisStep(bounds.maxH / 5);
    const xStep = niceAxisStep(bounds.maxT / 6);

    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.lineWidth = 1;

    for (let hVal = 0; hVal <= bounds.maxH * 1.001; hVal += yStep) {
      const y = toY(hVal);
      ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.55, ctx);
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, y);
      ctx.lineTo(pad.left + plotW, y);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.72, ctx);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(hVal)}`, pad.left - 6, y);
    }

    for (let tVal = 0; tVal <= bounds.maxT * 1.001; tVal += xStep) {
      const x = toX(tVal);
      ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.45, ctx);
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(x, pad.top);
      ctx.lineTo(x, pad.top + plotH);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.72, ctx);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${tVal >= 10 ? Math.round(tVal) : tVal.toFixed(1)}s`, x, pad.top + plotH + 6);
    }

    // Axes frame
    ctx.setLineDash([]);
    ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.9, ctx);
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    // Y axis unit hint
    ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.65, ctx);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('m AGL', pad.left + 4, pad.top + 2);

    // Clip plot region for trajectories
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    const isAscentOnly = summary.recoveryMode === 'none';

    // 1. Draw all simulated trajectories with alpha accumulation
    const nRuns = Math.max(1, summary.runs.length);
    const traceAlpha = Math.max(0.055, Math.min(0.26, 15 / nRuns));
    ctx.strokeStyle = resolveColorWithAlpha(primaryColor, traceAlpha, ctx);
    ctx.lineWidth = nRuns > 250 ? 1.0 : 1.2;

    for (const run of summary.runs) {
      const pts = run.trajectory;
      if (!pts || pts.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(toX(pts[0].t), toY(pts[0].h));
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(toX(pts[i].t), toY(pts[i].h));
      }
      ctx.stroke();

      // Mark natural peak endpoint in Ascent Only mode so staggered burnout/apogee times are clearly intentional
      if (isAscentOnly) {
        const last = pts[pts.length - 1];
        ctx.fillStyle = resolveColorWithAlpha(primaryColor, Math.min(0.45, traceAlpha * 2.1), ctx);
        ctx.beginPath();
        ctx.arc(toX(last.t), toY(last.h), 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Gaussian red dashed bands (±1σ, ±2σ, ±3σ) + Mean μ(t)
    const env = summary.trajectoryEnvelope.filter((pt) => pt.t <= bounds.maxT * 1.05);
    if (env.length > 1) {
      // Subtle ±1σ fill
      ctx.fillStyle = 'rgba(239, 68, 68, 0.05)';
      ctx.beginPath();
      ctx.moveTo(toX(env[0].t), toY(env[0].plus1Sigma));
      for (let i = 1; i < env.length; i++) {
        ctx.lineTo(toX(env[i].t), toY(env[i].plus1Sigma));
      }
      for (let i = env.length - 1; i >= 0; i--) {
        ctx.lineTo(toX(env[i].t), toY(env[i].minus1Sigma));
      }
      ctx.closePath();
      ctx.fill();

      const drawGaussianPair = (
        upperKey: 'plus1Sigma' | 'plus2Sigma' | 'plus3Sigma',
        lowerKey: 'minus1Sigma' | 'minus2Sigma' | 'minus3Sigma',
        alpha: number,
        width: number,
        dash: number[]
      ) => {
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);

        ctx.beginPath();
        ctx.moveTo(toX(env[0].t), toY(env[0][upperKey]));
        for (let i = 1; i < env.length; i++) ctx.lineTo(toX(env[i].t), toY(env[i][upperKey]));
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(toX(env[0].t), toY(env[0][lowerKey]));
        for (let i = 1; i < env.length; i++) ctx.lineTo(toX(env[i].t), toY(env[i][lowerKey]));
        ctx.stroke();
      };

      drawGaussianPair('plus3Sigma', 'minus3Sigma', 0.45, 1.05, [2, 4]);
      drawGaussianPair('plus2Sigma', 'minus2Sigma', 0.72, 1.25, [4, 3]);
      drawGaussianPair('plus1Sigma', 'minus1Sigma', 0.96, 1.65, [6, 3]);

      // Mean μ(t) curve
      ctx.setLineDash([]);
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(toX(env[0].t), toY(env[0].mean));
      for (let i = 1; i < env.length; i++) ctx.lineTo(toX(env[i].t), toY(env[i].mean));
      ctx.stroke();
    }

    // 3. In Ascent Only mode, draw vertical Gaussian Apogee σ brackets at mean apogee time
    if (isAscentOnly && summary.apogeeStats.stdDev > 0.2) {
      const bx = toX(summary.apogeeTimeStats.mean);
      const meanH = summary.apogeeStats.mean;
      const sd = summary.apogeeStats.stdDev;

      const drawBracket = (k: number, alpha: number, width: number, dash: number[], capW: number) => {
        const yHi = toY(meanH + k * sd);
        const yLo = toY(Math.max(0, meanH - k * sd));
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(bx, yLo);
        ctx.lineTo(bx, yHi);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(bx - capW, yHi);
        ctx.lineTo(bx + capW, yHi);
        ctx.moveTo(bx - capW, yLo);
        ctx.lineTo(bx + capW, yLo);
        ctx.stroke();
      };

      drawBracket(3, 0.45, 1.05, [2, 3], 4);
      drawBracket(2, 0.72, 1.25, [3, 3], 6);
      drawBracket(1, 0.96, 1.6, [5, 2], 8);

      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(bx, toY(meanH), 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Label ±1σ / ±2σ / ±3σ nicely if inside plot
      ctx.font = 'bold 9px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(239, 68, 68, 0.92)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      const labelX = Math.min(pad.left + plotW - 22, bx + 10);
      const y1 = toY(meanH + sd);
      const y2 = toY(meanH + 2 * sd);
      const y3 = toY(meanH + 3 * sd);
      if (y1 > pad.top + 8) ctx.fillText('+1σ', labelX, y1);
      if (y2 > pad.top + 8 && Math.abs(y2 - y1) >= 11) ctx.fillText('+2σ', labelX, y2);
      if (y3 > pad.top + 8 && Math.abs(y3 - y2) >= 11) ctx.fillText('+3σ', labelX, y3);
    }

    // 4. Nominal curve + peak dot
    const nom = summary.nominalTrace;
    if (nom.length > 1) {
      ctx.setLineDash([5, 3]);
      ctx.strokeStyle = resolveColorWithAlpha(fgColor, 0.9, ctx);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(toX(nom[0].t), toY(nom[0].h));
      for (let i = 1; i < nom.length; i++) ctx.lineTo(toX(nom[i].t), toY(nom[i].h));
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = fgColor;
      ctx.beginPath();
      ctx.arc(toX(summary.nominalApogeeTimeS), toY(summary.nominalApogeeM), 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 5. Hover crosshair
    if (hoverInfo) {
      const hx = toX(hoverInfo.t);
      ctx.setLineDash([2, 2]);
      ctx.strokeStyle = resolveColorWithAlpha(fgColor, 0.55, ctx);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();

      if (hoverInfo.inEnvelope && hoverInfo.envPt) {
        ctx.setLineDash([]);
        ctx.fillStyle = secondaryColor;
        ctx.beginPath();
        ctx.arc(hx, toY(hoverInfo.envPt.mean), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }, [size, summary, bounds, hoverInfo, primaryColor, secondaryColor]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (px < pad.left || px > pad.left + plotW || py < pad.top || py > pad.top + plotH) {
      setHoverTime(null);
      setMousePx(null);
      return;
    }
    const tVal = ((px - pad.left) / plotW) * bounds.maxT;
    setHoverTime(tVal);
    setMousePx({ x: px, y: py });
  };

  return (
    <div className="rounded-md border border-border bg-background/55 p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span className="font-semibold text-foreground uppercase tracking-wider">
          {t.mc_mc_traj_title}
        </span>
        <div className="flex items-center gap-2">
          {summary.recoveryMode !== 'none' && (
            <div className="inline-flex rounded border border-border bg-muted/40 p-0.5 text-[9.5px]">
              <button
                type="button"
                onClick={() => setViewScope('full')}
                className={`px-1.5 py-0.5 rounded-xs cursor-pointer transition-colors ${
                  viewScope === 'full'
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.mc_mc_zoom_full || 'Full Flight'}
              </button>
              <button
                type="button"
                onClick={() => setViewScope('ascent')}
                className={`px-1.5 py-0.5 rounded-xs cursor-pointer transition-colors ${
                  viewScope === 'ascent'
                    ? 'bg-primary text-primary-foreground font-semibold'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.mc_mc_zoom_ascent || 'Ascent Zoom'}
              </button>
            </div>
          )}
          <span className="text-[10px] text-muted-foreground">
            {t.mc_mc_nominal_ref}:{' '}
            <strong className="text-foreground">{summary.nominalApogeeM.toFixed(1)} m</strong>
          </span>
        </div>
      </div>

      <div ref={containerRef} className="relative h-[295px] w-full select-none">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => {
            setHoverTime(null);
            setMousePx(null);
          }}
          className="w-full h-full block text-foreground border-border cursor-crosshair"
        />
        {hoverInfo && mousePx && (
          <div
            className="pointer-events-none absolute z-10 rounded border border-border bg-card/95 px-2.5 py-1.5 text-[10px] font-mono shadow-md backdrop-blur-xs min-w-[155px]"
            style={{
              left: mousePx.x > size.width * 0.58 ? Math.max(8, mousePx.x - 172) : mousePx.x + 12,
              top: Math.max(8, Math.min(size.height - 122, mousePx.y - 12)),
            }}
          >
            <div className="font-semibold text-foreground border-b border-border/60 pb-0.5 mb-0.5">
              t = {hoverInfo.t.toFixed(2)} s
            </div>
            {hoverInfo.inEnvelope && hoverInfo.envPt ? (
              <>
                <div className="text-muted-foreground">
                  {t.mc_mc_mean_curve || 'Mean (μ)'}:{' '}
                  <strong style={{ color: secondaryColor }}>{hoverInfo.envPt.mean.toFixed(1)} m</strong>
                </div>
                <div className="text-red-500">
                  ±1σ (68%):{' '}
                  <strong>
                    {hoverInfo.envPt.minus1Sigma.toFixed(0)}–{hoverInfo.envPt.plus1Sigma.toFixed(0)} m
                  </strong>
                </div>
                <div className="text-red-500/80">
                  ±2σ (95%):{' '}
                  <strong>
                    {hoverInfo.envPt.minus2Sigma.toFixed(0)}–{hoverInfo.envPt.plus2Sigma.toFixed(0)} m
                  </strong>
                </div>
                <div className="text-red-500/65">
                  ±3σ (99.7%):{' '}
                  <strong>
                    {hoverInfo.envPt.minus3Sigma.toFixed(0)}–{hoverInfo.envPt.plus3Sigma.toFixed(0)} m
                  </strong>
                </div>
                <div className="text-muted-foreground">
                  P10–P90:{' '}
                  <strong className="text-foreground">
                    {hoverInfo.envPt.p10.toFixed(0)}–{hoverInfo.envPt.p90.toFixed(0)} m
                  </strong>
                </div>
              </>
            ) : (
              <div className="text-muted-foreground">
                Apogeo μ ± 1σ:{' '}
                <strong className="text-red-500">
                  {summary.apogeeStats.mean.toFixed(0)} ± {summary.apogeeStats.stdDev.toFixed(1)} m
                </strong>
              </div>
            )}
            {hoverInfo.nominalH !== null && (
              <div className="text-muted-foreground">
                {t.mc_mc_nominal_ref}:{' '}
                <strong className="text-foreground">{hoverInfo.nominalH.toFixed(1)} m</strong>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10px] font-mono text-muted-foreground pt-0.5">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-3.5 h-1.5 rounded-xs"
            style={{ backgroundColor: resolveColorWithAlpha(primaryColor, 0.55) }}
          />
          {summary.numRuns} {t.mc_mc_traj_runs_lbl}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 h-0.5" style={{ backgroundColor: secondaryColor }} />
          {t.mc_mc_mean_curve || 'Mean (μ)'} ({summary.apogeeStats.mean.toFixed(0)} m)
        </span>
        <span className="flex items-center gap-1.5 text-red-500">
          <span className="inline-block w-3.5 border-t-2 border-dashed border-red-500" />
          ±1σ (68%)
        </span>
        <span className="flex items-center gap-1.5 text-red-500/80">
          <span className="inline-block w-3.5 border-t border-dashed border-red-500/75" />
          ±2σ (95%)
        </span>
        <span className="flex items-center gap-1.5 text-red-500/65">
          <span className="inline-block w-3.5 border-t border-dotted border-red-500/60" />
          ±3σ (99.7%)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 border-t border-dashed border-foreground/80" />
          {t.mc_mc_nominal_ref}
        </span>
      </div>
    </div>
  );
};

/* ---------- RIGHT CHART: GROUND PLANE XY DISPERSION (COMPASS N/S/E/W + RAIL VECTOR + BLACK PAD) ---------- */
const MonteCarloGroundXYCanvas: React.FC<{
  summary: MonteCarloSummary;
  primaryColor: string;
  secondaryColor: string;
  t: any;
}> = ({ summary, primaryColor, secondaryColor, t }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 520, height: 270 });
  const [hoveredRun, setHoveredRun] = useState<{
    run: MonteCarloRunSample;
    px: number;
    py: number;
  } | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const pad = { top: 18, right: 18, bottom: 30, left: 50 };
  const plotW = Math.max(40, size.width - pad.left - pad.right);
  const plotH = Math.max(40, size.height - pad.top - pad.bottom);

  // Equal 1:1 world viewport including Launchpad (0,0), Nominal, Mean, all points, and rotated 90% ellipse
  const viewport = useMemo(() => {
    const gd = summary.groundDispersion;
    let minX = Math.min(0, gd.nominalXM, gd.meanXM);
    let maxX = Math.max(0, gd.nominalXM, gd.meanXM);
    let minY = Math.min(0, gd.nominalYM, gd.meanYM);
    let maxY = Math.max(0, gd.nominalYM, gd.meanYM);
    for (const r of summary.runs) {
      if (r.landingXM < minX) minX = r.landingXM;
      if (r.landingXM > maxX) maxX = r.landingXM;
      if (r.landingYM < minY) minY = r.landingYM;
      if (r.landingYM > maxY) maxY = r.landingYM;
    }
    const cosA = Math.cos(gd.angleRad);
    const sinA = Math.sin(gd.angleRad);
    const ellipExtentX = Math.hypot(gd.rx90 * cosA, gd.ry90 * sinA);
    const ellipExtentY = Math.hypot(gd.rx90 * sinA, gd.ry90 * cosA);
    minX = Math.min(minX, gd.meanXM - ellipExtentX, -20);
    maxX = Math.max(maxX, gd.meanXM + ellipExtentX, 20);
    minY = Math.min(minY, gd.meanYM - ellipExtentY, -20);
    maxY = Math.max(maxY, gd.meanYM + ellipExtentY, 20);

    const spanX = Math.max(30, (maxX - minX) * 1.18);
    const spanY = Math.max(30, (maxY - minY) * 1.18);
    const cx = 0.5 * (minX + maxX);
    const cy = 0.5 * (minY + maxY);

    const mPerPx = Math.max(spanX / plotW, spanY / plotH);
    const worldW = mPerPx * plotW;
    const worldH = mPerPx * plotH;

    return {
      xMin: cx - worldW / 2,
      xMax: cx + worldW / 2,
      yMin: cy - worldH / 2,
      yMax: cy + worldH / 2,
      mPerPx,
    };
  }, [summary, plotW, plotH]);

  const toPxX = (wx: number) =>
    pad.left + ((wx - viewport.xMin) / (viewport.xMax - viewport.xMin)) * plotW;
  const toPxY = (wy: number) =>
    pad.top + plotH - ((wy - viewport.yMin) / (viewport.yMax - viewport.yMin)) * plotH;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(size.width * dpr);
    canvas.height = Math.round(size.height * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.width, size.height);

    const cs = getComputedStyle(canvas);
    const fgColor = cs.color || '#94a3b8';
    const borderColor = cs.borderColor || 'rgba(148,163,184,0.22)';
    const gd = summary.groundDispersion;

    const pxPerM = 1 / viewport.mPerPx;
    const gridStep = niceAxisStep(
      Math.max(viewport.xMax - viewport.xMin, viewport.yMax - viewport.yMin) / 5
    );

    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.lineWidth = 1;

    // Grid lines
    const startX = Math.ceil(viewport.xMin / gridStep) * gridStep;
    for (let gx = startX; gx <= viewport.xMax; gx += gridStep) {
      const px = toPxX(gx);
      const isZero = Math.abs(gx) < 1e-6;
      ctx.strokeStyle = resolveColorWithAlpha(
        isZero ? fgColor : borderColor,
        isZero ? 0.35 : 0.5,
        ctx
      );
      ctx.setLineDash(isZero ? [] : [2, 4]);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + plotH);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.72, ctx);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${Math.round(gx)}m`, px, pad.top + plotH + 6);
    }

    const startY = Math.ceil(viewport.yMin / gridStep) * gridStep;
    for (let gy = startY; gy <= viewport.yMax; gy += gridStep) {
      const py = toPxY(gy);
      const isZero = Math.abs(gy) < 1e-6;
      ctx.strokeStyle = resolveColorWithAlpha(
        isZero ? fgColor : borderColor,
        isZero ? 0.35 : 0.5,
        ctx
      );
      ctx.setLineDash(isZero ? [] : [2, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.72, ctx);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${Math.round(gy)}`, pad.left - 6, py);
    }

    // Frame
    ctx.setLineDash([]);
    ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.9, ctx);
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);

    // Clip interior
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    const padPxX = toPxX(0);
    const padPxY = toPxY(0);

    // 1. Subtle Mean Downrange radius circle around Launchpad (0,0)
    if (gd.meanDownrangeM > 1) {
      const rPx = gd.meanDownrangeM * pxPerM;
      ctx.strokeStyle = resolveColorWithAlpha(secondaryColor, 0.42, ctx);
      ctx.lineWidth = 1.1;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(padPxX, padPxY, rPx, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 2. 90%, 50% CEP & 1σ Covariance Ellipses / Circle + Principal Variance Axes centered at Mean (μ)
    const meanPxX = toPxX(gd.meanXM);
    const meanPxY = toPxY(gd.meanYM);
    const nomPxX = toPxX(gd.nominalXM);
    const nomPxY = toPxY(gd.nominalYM);

    if (gd.rx90 > 0.5 || gd.ry90 > 0.5) {
      ctx.save();
      ctx.translate(meanPxX, meanPxY);
      ctx.rotate(-gd.angleRad);

      // Outer 90% dispersion contour
      ctx.fillStyle = resolveColorWithAlpha(primaryColor, 0.07, ctx);
      ctx.strokeStyle = resolveColorWithAlpha(primaryColor, 0.55, ctx);
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(2, gd.rx90 * pxPerM), Math.max(2, gd.ry90 * pxPerM), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 50% Most probable landing core zone (CEP50)
      ctx.fillStyle = resolveColorWithAlpha(primaryColor, 0.16, ctx);
      ctx.strokeStyle = resolveColorWithAlpha(primaryColor, 0.85, ctx);
      ctx.lineWidth = 1.4;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(2, gd.rx50 * pxPerM), Math.max(2, gd.ry50 * pxPerM), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Exact 1σ Standard-Deviation Covariance Ellipse + Principal Variance Axes (±1σ₁, ±1σ₂)
      const r1xPx = Math.max(2, gd.rx1Sigma * pxPerM);
      const r1yPx = Math.max(2, gd.ry1Sigma * pxPerM);
      ctx.strokeStyle = resolveColorWithAlpha(secondaryColor, 0.92, ctx);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 2]);
      ctx.beginPath();
      ctx.ellipse(0, 0, r1xPx, r1yPx, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Orthogonal ±1σ principal axes ticks inside the covariance contour
      ctx.setLineDash([]);
      ctx.strokeStyle = resolveColorWithAlpha(secondaryColor, 0.88, ctx);
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-r1xPx, 0);
      ctx.lineTo(r1xPx, 0);
      ctx.moveTo(0, -r1yPx);
      ctx.lineTo(0, r1yPx);
      // End caps
      ctx.moveTo(-r1xPx, -3.5);
      ctx.lineTo(-r1xPx, 3.5);
      ctx.moveTo(r1xPx, -3.5);
      ctx.lineTo(r1xPx, 3.5);
      ctx.moveTo(-3.5, -r1yPx);
      ctx.lineTo(3.5, -r1yPx);
      ctx.moveTo(-3.5, r1yPx);
      ctx.lineTo(3.5, r1yPx);
      ctx.stroke();

      ctx.restore();
    }

    // 3. Simulated landing points
    const dotAlpha = Math.max(0.32, Math.min(0.72, 90 / Math.max(1, summary.runs.length)));
    ctx.fillStyle = resolveColorWithAlpha(primaryColor, dotAlpha, ctx);
    const dotR = summary.runs.length > 250 ? 2.4 : 3.0;
    for (const r of summary.runs) {
      const rx = toPxX(r.landingXM);
      const ry = toPxY(r.landingYM);
      ctx.beginPath();
      ctx.arc(rx, ry, dotR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4a. Nominal landing point (hollow target circle)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(nomPxX, nomPxY, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = resolveColorWithAlpha(fgColor, 0.95, ctx);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(nomPxX, nomPxY, 3.8, 0, Math.PI * 2);
    ctx.stroke();

    // 4b. Mean Impact Centroid μ = (μX, μY) with high-contrast halo
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(meanPxX - 7, meanPxY);
    ctx.lineTo(meanPxX + 7, meanPxY);
    ctx.moveTo(meanPxX, meanPxY - 7);
    ctx.lineTo(meanPxX, meanPxY + 7);
    ctx.stroke();

    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(meanPxX - 6.5, meanPxY);
    ctx.lineTo(meanPxX + 6.5, meanPxY);
    ctx.moveTo(meanPxX, meanPxY - 6.5);
    ctx.lineTo(meanPxX, meanPxY + 6.5);
    ctx.stroke();

    ctx.fillStyle = secondaryColor;
    ctx.beginPath();
    ctx.arc(meanPxX, meanPxY, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = secondaryColor;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('μ', meanPxX + 7, meanPxY - 4);

    // 5. Launch Rail Azimuth Ring, Heading Ray & Vector Arrow from Launchpad (0,0)
    const tiltDeg = Math.max(0, 90 - summary.flightPathAngleDeg);
    const theta = azimuthMathAngleRad(summary.railAzimuth);
    const dx = Math.cos(theta);
    const dy = -Math.sin(theta); // Canvas Y points downward

    // Subtle circular pad orientation ring around (0,0)
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.25)';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.arc(padPxX, padPxY, 22, 0, Math.PI * 2);
    ctx.stroke();

    // Extended dashed heading reference ray along rail azimuth across plot
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.32)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.moveTo(padPxX, padPxY);
    ctx.lineTo(padPxX + dx * Math.max(plotW, plotH), padPxY + dy * Math.max(plotW, plotH));
    ctx.stroke();
    ctx.setLineDash([]);

    // Bold rail vector arrow
    const arrowLen = tiltDeg >= 0.1 ? 46 : 34;
    const tipX = padPxX + dx * arrowLen;
    const tipY = padPxY + dy * arrowLen;

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(padPxX, padPxY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(padPxX, padPxY);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();

    const headLen = 8;
    const angle = Math.atan2(dy, dx);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(tipX, tipY);
    ctx.lineTo(tipX - headLen * Math.cos(angle - Math.PI / 6), tipY - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(tipX - headLen * Math.cos(angle + Math.PI / 6), tipY - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    // Crisp arrow label
    const dirTxt = azimuthLabelLocalized(summary.railAzimuth, t);
    const tagText = tiltDeg >= 0.1 ? `${dirTxt} (${tiltDeg.toFixed(1)}°)` : `${dirTxt} · 90°`;
    ctx.font = 'bold 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#ef4444';
    ctx.textAlign = dx > 0.35 ? 'left' : dx < -0.35 ? 'right' : 'center';
    ctx.textBaseline = dy > 0.35 ? 'top' : dy < -0.35 ? 'bottom' : 'middle';
    ctx.fillText(tagText, tipX + dx * 6, tipY + dy * 6);

    // 6. Launchpad (0,0) as a sharp black dot with high-contrast halo
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(padPxX, padPxY, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(padPxX, padPxY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.9, ctx);
    ctx.font = 'bold 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('Pad (0,0)', padPxX + 7, padPxY + 6);

    // 7. Cardinal edge markers inside the plot frame (N top, S bottom, E right, W/O left)
    const drawCardinalBadge = (label: string, cx: number, cy: number, accent = false) => {
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      const w = 15;
      const h = 14;
      ctx.fillStyle = accent ? 'rgba(239, 68, 68, 0.14)' : resolveColorWithAlpha(borderColor, 0.35, ctx);
      ctx.strokeStyle = accent ? 'rgba(239, 68, 68, 0.6)' : resolveColorWithAlpha(borderColor, 0.75, ctx);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = accent ? '#ef4444' : resolveColorWithAlpha(fgColor, 0.88, ctx);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy + 0.5);
    };

    const lblN = t.mc_cardinal_n || 'N';
    const lblS = t.mc_cardinal_s || 'S';
    const lblE = t.mc_cardinal_e || 'E';
    const lblW = t.mc_cardinal_w || 'W';

    drawCardinalBadge(lblN, pad.left + plotW / 2, pad.top + 11, true);
    drawCardinalBadge(lblS, pad.left + plotW / 2, pad.top + plotH - 11, false);
    drawCardinalBadge(lblE, pad.left + plotW - 12, pad.top + plotH / 2, false);
    drawCardinalBadge(lblW, pad.left + 12, pad.top + plotH / 2, false);

    // 8. Mini Compass Rose in top-right inside plot
    const roseX = pad.left + plotW - 26;
    const roseY = pad.top + 26;
    const roseR = 12;
    ctx.strokeStyle = resolveColorWithAlpha(fgColor, 0.35, ctx);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(roseX, roseY, roseR, 0, Math.PI * 2);
    ctx.stroke();

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(roseX - roseR + 2, roseY);
    ctx.lineTo(roseX + roseR - 2, roseY);
    ctx.moveTo(roseX, roseY + 2);
    ctx.lineTo(roseX, roseY + roseR - 2);
    ctx.stroke();

    // Red North needle
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.moveTo(roseX, roseY - roseR - 1);
    ctx.lineTo(roseX - 3.2, roseY);
    ctx.lineTo(roseX + 3.2, roseY);
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 8px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = '#ef4444';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(lblN, roseX, roseY - roseR - 1.5);

    // 9. Hovered point highlight
    if (hoveredRun) {
      const hx = toPxX(hoveredRun.run.landingXM);
      const hy = toPxY(hoveredRun.run.landingYM);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = secondaryColor;
      ctx.beginPath();
      ctx.arc(hx, hy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }, [size, summary, viewport, hoveredRun, primaryColor, secondaryColor, t]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    if (px < pad.left || px > pad.left + plotW || py < pad.top || py > pad.top + plotH) {
      setHoveredRun(null);
      return;
    }
    let best: MonteCarloRunSample | null = null;
    let bestDistSq = 16 * 16;
    for (const r of summary.runs) {
      const dx = toPxX(r.landingXM) - px;
      const dy = toPxY(r.landingYM) - py;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        best = r;
      }
    }
    if (best) {
      setHoveredRun({ run: best, px, py });
    } else {
      setHoveredRun(null);
    }
  };

  const gd = summary.groundDispersion;

  return (
    <div className="rounded-md border border-border bg-background/55 p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span className="font-semibold text-foreground uppercase tracking-wider">
          {t.mc_mc_xy_title}
        </span>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          <span className="px-1.5 py-0.5 rounded bg-red-500/10 border border-red-500/30 text-red-500 font-semibold">
            Az {azimuthLabelLocalized(summary.railAzimuth, t)}
            {summary.flightPathAngleDeg < 89.9
              ? ` · ${(90 - summary.flightPathAngleDeg).toFixed(1)}°`
              : ''}
          </span>
          <span>
            {t.mc_mc_mean_downrange}:{' '}
            <strong style={{ color: secondaryColor }}>
              {gd.meanDownrangeM.toFixed(1)} m
            </strong>
          </span>
        </div>
      </div>

      {/* Explicit Mean & Covariance/Variance Telemetry Strip */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2 py-1 rounded border border-border/70 bg-muted/20 text-[10px] font-mono text-muted-foreground">
        <span>
          μ (E, N):{' '}
          <strong style={{ color: secondaryColor }}>
            ({gd.meanXM.toFixed(1)}, {gd.meanYM.toFixed(1)}) m
          </strong>
        </span>
        <span>
          1σ (σ₁×σ₂):{' '}
          <strong className="text-foreground">
            {gd.sigmaMajorM.toFixed(1)} × {gd.sigmaMinorM.toFixed(1)} m
          </strong>
        </span>
        <span>
          σ²:{' '}
          <strong className="text-foreground">
            {Math.round(gd.totalVarM2)} m²
          </strong>
        </span>
        <span>
          90% ({gd.isNearCircular ? 'Circle' : 'Ellipse'}):{' '}
          <strong className="text-foreground">
            {gd.rx90.toFixed(0)} × {gd.ry90.toFixed(0)} m
          </strong>
        </span>
      </div>

      <div ref={containerRef} className="relative h-[295px] w-full select-none">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setHoveredRun(null)}
          className="w-full h-full block text-foreground border-border cursor-crosshair"
        />
        {hoveredRun && (
          <div
            className="pointer-events-none absolute z-10 rounded border border-border bg-card/95 px-2 py-1.5 text-[10px] font-mono shadow-md backdrop-blur-xs"
            style={{
              left: hoveredRun.px > size.width * 0.6 ? Math.max(8, hoveredRun.px - 170) : hoveredRun.px + 12,
              top: Math.max(8, Math.min(size.height - 96, hoveredRun.py - 12)),
            }}
          >
            <div className="font-semibold text-foreground border-b border-border/60 pb-0.5 mb-0.5">
              Run #{hoveredRun.run.runIndex}
            </div>
            <div className="text-muted-foreground">
              (E/X, N/Y):{' '}
              <strong className="text-foreground">
                {hoveredRun.run.landingXM.toFixed(1)}, {hoveredRun.run.landingYM.toFixed(1)} m
              </strong>
            </div>
            <div className="text-muted-foreground">
              Downrange: <strong className="text-foreground">{hoveredRun.run.landingDriftM.toFixed(1)} m</strong>
            </div>
            <div className="text-muted-foreground">
              Apogee: <strong className="text-foreground">{hoveredRun.run.apogeeM.toFixed(1)} m</strong>
            </div>
            <div className="text-muted-foreground">
              Wind: <strong className="text-foreground">{hoveredRun.run.windMs.toFixed(1)} m/s</strong>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[10px] font-mono text-muted-foreground pt-0.5">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-black ring-1 ring-white/80" />
          {t.mc_mc_launchpad}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full border-2 border-foreground bg-background" />
          {t.mc_mc_nominal_ref}
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: secondaryColor }} />
          {t.mc_mc_mean_curve || 'Mean (μ)'}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-3.5 border-t-2 border-dashed"
            style={{ borderColor: secondaryColor }}
          />
          1σ ({gd.sigmaMajorM.toFixed(0)}×{gd.sigmaMinorM.toFixed(0)} m)
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-3 h-2.5 rounded-xs border"
            style={{
              backgroundColor: resolveColorWithAlpha(primaryColor, 0.2),
              borderColor: primaryColor,
            }}
          />
          {t.mc_mc_zone_50}
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-3 h-2.5 rounded-xs border border-dashed"
            style={{ borderColor: primaryColor }}
          />
          {t.mc_mc_zone_90}
        </span>
        <span className="flex items-center gap-1.5 text-red-500">
          <span className="inline-block w-3.5 h-0.5 bg-red-500" />
          Rampa → {azimuthLabelLocalized(summary.railAzimuth, t)}
        </span>
      </div>
    </div>
  );
};

export const MonteCarloPanel: React.FC<MonteCarloPanelProps> = ({
  results,
  totalDryMassKg,
  rocketDiameterMm,
  launchAltitudeM,
  launchTempC,
  launchPressurePa,
  machRef,
  cdRef,
  flightPathAngleDeg,
  railAzimuth = 0,
  railLengthM,
  windSpeedMs,
  recoveryMode,
  chuteDiameterM,
  chuteCd,
  drogueDiameterM,
  drogueCd,
  mainDeployAltM,
  mcHasPendingChanges,
  onApplyMcChanges,
  onNavigateToMissionControl,
  primaryColor,
  secondaryColor,
  lang = 'es',
  t,
}) => {
  const [config, setConfig] = useState<MonteCarloConfig>(() => loadMonteCarloConfig());
  const [summary, setSummary] = useState<MonteCarloSummary | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  useEffect(() => {
    saveMonteCarloConfig(config);
  }, [config]);

  // Clear stale dispersion readout if motor simulation changes
  useEffect(() => {
    setSummary(null);
  }, [results]);

  const handleRun = () => {
    if (!results) return;
    setIsRunning(true);
    setTimeout(() => {
      try {
        const res = runMonteCarloSimulation({
          timeArr: results.t,
          thrustArr: results.E_N,
          propellantMassArr: results.mgra_total,
          totalDryMassKg,
          rocketDiameterM: Math.max(0.02, rocketDiameterMm / 1000),
          launchAltitudeM,
          launchTempC,
          launchPressurePa,
          machRef,
          cdRef,
          flightPathAngleDeg,
          railAzimuth,
          railLengthM,
          windSpeedMs,
          recoveryMode,
          chuteDiameterM,
          chuteCd,
          drogueDiameterM,
          drogueCd,
          mainDeployAltM,
          config,
        });
        setSummary(res);
      } finally {
        setIsRunning(false);
      }
    }, 20);
  };

  const handleExportCsv = () => {
    if (!summary) return;
    const csv = buildMonteCarloCsv(summary);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HERMES_MonteCarlo_${summary.numRuns}runs.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const handleExportPdf = async () => {
    if (!summary || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportFlightMonteCarloPdf({
        summary,
        config,
        vehicleDesc: `m_dry ${totalDryMassKg.toFixed(2)} kg · Ø ${rocketDiameterMm.toFixed(0)} mm · Rec: ${recoveryMode}`,
        padDesc: `Alt ${launchAltitudeM.toFixed(0)} m · T ${launchTempC.toFixed(0)} °C · Rail ${flightPathAngleDeg.toFixed(1)}° (Az ${Math.round(railAzimuth)}°) · Wind ${windSpeedMs.toFixed(1)} m/s`,
        lang,
        filename: `HERMES_Flight_MonteCarlo_${summary.numRuns}runs`,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const flightGaussianRows = useMemo(() => {
    if (!summary) return [];
    const rows = [
      { label: 'Apogeo AGL [m]', nominal: summary.nominalApogeeM, stats: summary.apogeeStats, decimals: 1, floorZero: true },
      { label: 'T. Apogeo [s]', nominal: summary.nominalApogeeTimeS, stats: summary.apogeeTimeStats, decimals: 2, floorZero: true },
      { label: 'Vel. Máx [m/s]', nominal: null as number | null, stats: summary.maxVelStats, decimals: 1, floorZero: true },
      { label: 'Vel. Rampa [m/s]', nominal: null as number | null, stats: summary.railExitVelStats, decimals: 1, floorZero: true },
      { label: 'Deriva |r| [m]', nominal: summary.nominalDownrangeM, stats: summary.landingDriftStats, decimals: 1, floorZero: true },
    ];
    if (summary.descentRateStats) {
      rows.push({
        label: 'Tasa Desc. [m/s]',
        nominal: null,
        stats: summary.descentRateStats,
        decimals: 2,
        floorZero: true,
      });
    }
    return rows;
  }, [summary]);

  return (
    <Card className="bg-card border-border rounded-lg overflow-hidden">
      <CardHeader className="py-2 px-3 bg-card-header text-card-header-foreground border-b border-border flex flex-row flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5 min-w-0">
          <CardTitle className="text-[11px] uppercase tracking-wider text-card-header-foreground font-semibold flex items-center gap-2">
            <Dices className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{t.mc_mc_title || 'Monte Carlo Dispersion Analysis'}</span>
          </CardTitle>
          <p className="text-[10px] text-muted-foreground leading-tight">{t.mc_mc_subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-muted-foreground">
              {t.mc_mc_runs || 'Runs (N)'}:
            </span>
            <Select
              value={String(config.numRuns)}
              onValueChange={(v) => setConfig((prev) => ({ ...prev, numRuns: Number(v) }))}
            >
              <SelectTrigger className="h-7 w-[72px] text-[11px] font-mono bg-background border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[50, 100, 150, 250, 500].map((n) => (
                  <SelectItem key={n} value={String(n)} className="text-xs font-mono">
                    {n}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfig({ ...DEFAULT_MONTE_CARLO_CONFIG, numRuns: config.numRuns })}
            className="h-7 text-[10px] px-2 gap-1 border-border text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{t.mc_mc_reset_btn || 'Reset Refs'}</span>
          </Button>
          {summary && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={handleExportCsv}
                className="h-7 text-[10px] px-2 gap-1 border-border text-foreground hover:border-primary/60 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>{t.mc_mc_export_csv || 'Export CSV'}</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isExportingPdf}
                onClick={handleExportPdf}
                className="h-7 text-[10px] px-2.5 gap-1 border-primary/50 text-primary hover:bg-primary/10 cursor-pointer font-semibold"
              >
                <FileText className="w-3 h-3" />
                <span>
                  {isExportingPdf
                    ? '...'
                    : lang === 'es'
                      ? 'Exportar PDF'
                      : lang === 'fr'
                        ? 'Exporter PDF'
                        : lang === 'it'
                          ? 'Esporta PDF'
                          : 'Export PDF'}
                </span>
              </Button>
            </>
          )}
          <Button
            size="sm"
            onClick={handleRun}
            disabled={!results || isRunning}
            className="h-7 text-[11px] px-3 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer disabled:opacity-50"
          >
            {isRunning ? '...' : `${t.mc_mc_run_btn || 'Run Monte Carlo'} ▶`}
          </Button>
        </div>
      </CardHeader>

      <CardContent className="p-3 space-y-3">
        {/* Data Source Strip confirming live Motor Simulation + Mission Control linkage */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-border/80 bg-muted/25 text-[10px] font-mono">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <Database className="w-3 h-3 text-primary shrink-0" />
              {t.mc_mc_source_badge}
            </span>
            <span>It: {results ? `${results.summary.It_total_N_s.toFixed(0)} N·s` : '—'}</span>
            <span>m_dry: {totalDryMassKg.toFixed(2)} kg</span>
            <span>Alt: {launchAltitudeM.toFixed(0)} m</span>
            <span>Wind: {windSpeedMs.toFixed(1)} m/s</span>
            <span>
              Rail: {flightPathAngleDeg.toFixed(1)}° · Az {azimuthLabelLocalized(railAzimuth, t)}
            </span>
            <span>Rec: {recoveryMode}</span>
          </div>
          {onNavigateToMissionControl && !mcHasPendingChanges && (
            <button
              type="button"
              onClick={onNavigateToMissionControl}
              className="flex items-center gap-1 text-[10px] font-semibold text-primary hover:underline cursor-pointer"
            >
              <span>{t.mission_control || 'Mission Control'}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
          {mcHasPendingChanges && (
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{t.mc_mc_pending_sync}</span>
              {onApplyMcChanges && (
                <button
                  type="button"
                  onClick={onApplyMcChanges}
                  className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 font-semibold hover:bg-amber-500/25 cursor-pointer"
                >
                  {t.update_btn || 'Update'}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Editable Perturbation Variables with Justifications & Realistic Reference Values */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {/* 1. Wind Speed */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.windSpeed.enabled}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    windSpeed: { ...prev.windSpeed, enabled: Boolean(v) },
                  }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Wind className="w-3 h-3 text-primary shrink-0" />
                  <span>{t.mc_mc_var_wind}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {t.mc_mc_var_wind_desc}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.windSpeed.sigmaMs}
              unit="m/s"
              step={0.5}
              min={0}
              max={25}
              disabled={!config.windSpeed.enabled}
              onChange={(val) =>
                setConfig((prev) => ({ ...prev, windSpeed: { ...prev.windSpeed, sigmaMs: val } }))
              }
            />
          </div>

          {/* 2. Launch Angle */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.launchAngle.enabled}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    launchAngle: { ...prev.launchAngle, enabled: Boolean(v) },
                  }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Compass className="w-3 h-3 text-primary shrink-0" />
                  <span>{t.mc_mc_var_angle}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {t.mc_mc_var_angle_desc}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.launchAngle.sigmaDeg}
              unit="deg"
              step={0.25}
              min={0}
              max={15}
              disabled={!config.launchAngle.enabled}
              onChange={(val) =>
                setConfig((prev) => ({
                  ...prev,
                  launchAngle: { ...prev.launchAngle, sigmaDeg: val },
                }))
              }
            />
          </div>

          {/* 3. Drag Coefficient Cd */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.aeroCd.enabled}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    aeroCd: { ...prev.aeroCd, enabled: Boolean(v) },
                  }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Gauge className="w-3 h-3 text-primary shrink-0" />
                  <span>{t.mc_mc_var_cd}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {t.mc_mc_var_cd_desc}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.aeroCd.sigmaPct}
              unit="%"
              step={1}
              min={0}
              max={50}
              disabled={!config.aeroCd.enabled}
              onChange={(val) =>
                setConfig((prev) => ({ ...prev, aeroCd: { ...prev.aeroCd, sigmaPct: val } }))
              }
            />
          </div>

          {/* 4. Motor Thrust / Impulse */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.motorImpulse.enabled}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    motorImpulse: { ...prev.motorImpulse, enabled: Boolean(v) },
                  }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Flame className="w-3 h-3 text-primary shrink-0" />
                  <span>{t.mc_mc_var_thrust}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {t.mc_mc_var_thrust_desc}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.motorImpulse.sigmaPct}
              unit="%"
              step={0.5}
              min={0}
              max={35}
              disabled={!config.motorImpulse.enabled}
              onChange={(val) =>
                setConfig((prev) => ({
                  ...prev,
                  motorImpulse: { ...prev.motorImpulse, sigmaPct: val },
                }))
              }
            />
          </div>

          {/* 5. Dry Mass */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.dryMass.enabled}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    dryMass: { ...prev.dryMass, enabled: Boolean(v) },
                  }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Scale className="w-3 h-3 text-primary shrink-0" />
                  <span>{t.mc_mc_var_mass}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {t.mc_mc_var_mass_desc}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.dryMass.sigmaPct}
              unit="%"
              step={0.5}
              min={0}
              max={30}
              disabled={!config.dryMass.enabled}
              onChange={(val) =>
                setConfig((prev) => ({ ...prev, dryMass: { ...prev.dryMass, sigmaPct: val } }))
              }
            />
          </div>

          {/* 6. Recovery (Chute Cd & Main Deploy Alt) */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.recovery.enabled}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    recovery: { ...prev.recovery, enabled: Boolean(v) },
                  }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Umbrella className="w-3 h-3 text-primary shrink-0" />
                  <span>{t.mc_mc_var_recovery}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {t.mc_mc_var_recovery_desc}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1 shrink-0">
              <SigmaField
                value={config.recovery.sigmaChuteCdPct}
                unit="%Cd"
                step={1}
                min={0}
                max={50}
                disabled={!config.recovery.enabled || recoveryMode === 'none'}
                onChange={(val) =>
                  setConfig((prev) => ({
                    ...prev,
                    recovery: { ...prev.recovery, sigmaChuteCdPct: val },
                  }))
                }
              />
              {recoveryMode === 'dual' && (
                <SigmaField
                  value={config.recovery.sigmaDeployAltM}
                  unit="m"
                  step={5}
                  min={0}
                  max={300}
                  disabled={!config.recovery.enabled}
                  onChange={(val) =>
                    setConfig((prev) => ({
                      ...prev,
                      recovery: { ...prev.recovery, sigmaDeployAltM: val },
                    }))
                  }
                />
              )}
            </div>
          </div>

          {/* 7. Launch Site Atmosphere (Temp & Pressure) */}
          <div className="md:col-span-2 flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.atmosphere.enabled}
                onCheckedChange={(v) =>
                  setConfig((prev) => ({
                    ...prev,
                    atmosphere: { ...prev.atmosphere, enabled: Boolean(v) },
                  }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <CloudSun className="w-3 h-3 text-primary shrink-0" />
                  <span>{t.mc_mc_var_atmo}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {t.mc_mc_var_atmo_desc}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <SigmaField
                value={config.atmosphere.sigmaTempC}
                unit="°C"
                step={0.5}
                min={0}
                max={25}
                disabled={!config.atmosphere.enabled}
                onChange={(val) =>
                  setConfig((prev) => ({
                    ...prev,
                    atmosphere: { ...prev.atmosphere, sigmaTempC: val },
                  }))
                }
              />
              <SigmaField
                value={config.atmosphere.sigmaPressHpa}
                unit="hPa"
                step={1}
                min={0}
                max={50}
                disabled={!config.atmosphere.enabled}
                onChange={(val) =>
                  setConfig((prev) => ({
                    ...prev,
                    atmosphere: { ...prev.atmosphere, sigmaPressHpa: val },
                  }))
                }
              />
            </div>
          </div>
        </div>

        {/* Monte Carlo Results */}
        {!results ? (
          <div className="p-3 rounded-md bg-muted/30 border border-border text-xs font-mono text-muted-foreground text-center">
            {t.mc_mc_need_sim}
          </div>
        ) : !summary ? (
          <div className="p-3 rounded-md bg-muted/30 border border-border text-xs font-mono text-muted-foreground text-center">
            {t.mc_mc_prompt}
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            {/* Percentile KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 font-mono tabular-nums">
              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">{t.mc_mc_apogee_p50}</p>
                <p className="text-lg font-bold text-foreground mt-0.5">
                  {summary.apogeeStats.p50.toFixed(1)}{' '}
                  <span className="text-[11px] font-normal text-muted-foreground">m</span>
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  {t.mc_mc_p10_p90_band}:{' '}
                  <strong className="text-foreground">
                    {summary.apogeeStats.p10.toFixed(0)}–{summary.apogeeStats.p90.toFixed(0)} m
                  </strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  {t.mc_mc_mean_sigma}: {summary.apogeeStats.mean.toFixed(0)} ±{' '}
                  {summary.apogeeStats.stdDev.toFixed(1)} m
                </p>
              </div>

              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">{t.mc_mc_max_vel_p50}</p>
                <p className="text-lg font-bold text-foreground mt-0.5">
                  {summary.maxVelStats.p50.toFixed(1)}{' '}
                  <span className="text-[11px] font-normal text-muted-foreground">m/s</span>
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  {t.mc_mc_p10_p90_band}:{' '}
                  <strong className="text-foreground">
                    {summary.maxVelStats.p10.toFixed(1)}–{summary.maxVelStats.p90.toFixed(1)}
                  </strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  Min/Max: {summary.maxVelStats.min.toFixed(0)} / {summary.maxVelStats.max.toFixed(0)} m/s
                </p>
              </div>

              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">{t.mc_mc_rail_safe_pct}</p>
                <p
                  className={`text-lg font-bold mt-0.5 ${
                    summary.safeRailPct >= 95
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : summary.safeRailPct >= 80
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-500'
                  }`}
                >
                  {summary.safeRailPct.toFixed(0)}%
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  Vrail P10–P90:{' '}
                  <strong className="text-foreground">
                    {summary.railExitVelStats.p10.toFixed(1)}–{summary.railExitVelStats.p90.toFixed(1)} m/s
                  </strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  {summary.safeRailCount} / {summary.numRuns} {t.mc_mc_runs}
                </p>
              </div>

              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">{t.mc_mc_mean_downrange}</p>
                <p className="text-lg font-bold text-foreground mt-0.5">
                  {summary.groundDispersion.meanDownrangeM.toFixed(0)}{' '}
                  <span className="text-[11px] font-normal text-muted-foreground">m</span>
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  P50 / P90:{' '}
                  <strong className="text-foreground">
                    {summary.landingDriftStats.p50.toFixed(0)} / {summary.landingDriftStats.p90.toFixed(0)} m
                  </strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  Max: {summary.landingDriftStats.max.toFixed(0)} m
                </p>
              </div>

              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">{t.mc_mc_descent_rate}</p>
                {summary.descentRateStats ? (
                  <>
                    <p className="text-lg font-bold text-foreground mt-0.5">
                      {summary.descentRateStats.p50.toFixed(1)}{' '}
                      <span className="text-[11px] font-normal text-muted-foreground">m/s</span>
                    </p>
                    <p className="text-[9.5px] text-muted-foreground mt-0.5">
                      {t.mc_mc_p10_p90_band}:{' '}
                      <strong className="text-foreground">
                        {summary.descentRateStats.p10.toFixed(1)}–{summary.descentRateStats.p90.toFixed(1)}
                      </strong>
                    </p>
                    <p className="text-[9.5px] text-muted-foreground">
                      Max: {summary.descentRateStats.max.toFixed(1)} m/s
                    </p>
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground mt-2">
                    {t.mc_recovery_none || 'Ascent Only'}
                  </p>
                )}
              </div>
            </div>

            {/* Gaussian & Quantile Probability Table */}
            <MonteCarloGaussianTable rows={flightGaussianRows} lang={lang} />

            {/* Two Dual Plots: Left = Altitude vs Time Envelope | Right = Ground Plane XY Dispersion */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <MonteCarloTrajectoryCanvas
                summary={summary}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                t={t}
              />
              <MonteCarloGroundXYCanvas
                summary={summary}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                t={t}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
