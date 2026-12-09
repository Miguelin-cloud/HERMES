/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-03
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
  CircleDot,
  Database,
  Download,
  FileText,
  Flame,
  Gauge,
  Layers,
  Ruler,
  RotateCcw,
  ShieldCheck,
  Square,
  Thermometer,
  Zap,
} from 'lucide-react';
import {
  CustomGrainShape,
  CustomPropellant,
  GrainInput,
  MotorInput,
  NozzleInput,
  SimulationResults,
  TemperatureMode,
  getPropellantData,
} from '../lib/types';
import { MotorStructureResult } from '../lib/motorStructure';
import { Language } from '../lib/i18n';
import {
  ChamberEnvelopePoint,
  ChamberMonteCarloConfig,
  ChamberMonteCarloSummary,
  DEFAULT_CHAMBER_MC_CONFIG,
  buildChamberMonteCarloCsv,
  loadChamberMcConfig,
  runChamberMonteCarloAsync,
  saveChamberMcConfig,
} from '../lib/chamberMonteCarlo';
import { MonteCarloHistogramBin, MonteCarloStatSummary } from '../lib/monteCarlo';
import { exportChamberMonteCarloPdf } from '../lib/monteCarloPdfReport';
import { MonteCarloGaussianTable } from './MonteCarloGaussianTable';

interface ChamberMonteCarloPanelProps {
  motor: MotorInput;
  nozzle: NozzleInput;
  grains: GrainInput[];
  customPropellants: CustomPropellant[];
  customGrainShapes: CustomGrainShape[];
  motorStruct: MotorStructureResult;
  results: SimulationResults | null;
  temperatureMode: TemperatureMode;
  effectivePatmMPa?: number;
  hasBlockingError: boolean;
  primaryColor: string;
  secondaryColor: string;
  lang: Language;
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
      // ignore
    }
  }
  return `rgba(59, 130, 246, ${safeAlpha})`;
}

const SigmaField: React.FC<{
  value: number;
  unit: string;
  step?: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  onChange: (val: number) => void;
}> = ({ value, unit, step = 0.1, min = 0, max = 500, disabled, onChange }) => {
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
        className="w-[58px] h-6 px-1.5 text-right text-[11px] font-mono font-semibold bg-background border border-border rounded text-foreground focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-45"
      />
      <span className="text-[10px] font-mono text-muted-foreground w-[28px] shrink-0">{unit}</span>
    </div>
  );
};

/* ---------- DISPERSION CURVE CANVAS FOR P0(t) & F(t) ---------- */
const ChamberEnvelopeCanvas: React.FC<{
  title: string;
  unit: string;
  decimals: number;
  envelope: ChamberEnvelopePoint[];
  runsXY: Array<Array<{ x: number; y: number }>>;
  nominalXY: Array<{ x: number; y: number }>;
  horizontalLimit?: { value: number; label: string };
  primaryColor: string;
  secondaryColor: string;
  lang: Language;
}> = ({
  title,
  unit,
  decimals,
  envelope,
  runsXY,
  nominalXY,
  horizontalLimit,
  primaryColor,
  secondaryColor,
  lang,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 520, height: 270 });
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [mousePx, setMousePx] = useState<{ x: number; y: number } | null>(null);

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

  const pad = { top: 14, right: 16, bottom: 30, left: 52 };
  const plotW = Math.max(40, size.width - pad.left - pad.right);
  const plotH = Math.max(40, size.height - pad.top - pad.bottom);

  const bounds = useMemo(() => {
    const maxT = Math.max(
      0.2,
      envelope.length > 0 ? envelope[envelope.length - 1].t : 1
    ) * 1.03;
    let maxY = horizontalLimit && horizontalLimit.value > 0 ? horizontalLimit.value * 1.08 : 0.1;
    for (const pt of envelope) {
      if (pt.plus3Sigma > maxY) maxY = pt.plus3Sigma;
    }
    for (const run of runsXY) {
      for (const p of run) {
        if (p.y > maxY) maxY = p.y;
      }
    }
    for (const p of nominalXY) {
      if (p.y > maxY) maxY = p.y;
    }
    return { maxT, maxY: Math.max(0.05, maxY * 1.07) };
  }, [envelope, runsXY, nominalXY, horizontalLimit]);

  const hoverPt = useMemo(() => {
    if (hoverT === null || envelope.length === 0) return null;
    let best = envelope[0];
    let bestD = Infinity;
    for (const pt of envelope) {
      const d = Math.abs(pt.t - hoverT);
      if (d < bestD) {
        bestD = d;
        best = pt;
      }
    }
    return best;
  }, [hoverT, envelope]);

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

    const toX = (t: number) => pad.left + (t / bounds.maxT) * plotW;
    const toY = (y: number) => pad.top + plotH - (y / bounds.maxY) * plotH;

    const yStep = niceAxisStep(bounds.maxY / 5);
    const xStep = niceAxisStep(bounds.maxT / 6);

    ctx.font = '10px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.lineWidth = 1;

    for (let yv = 0; yv <= bounds.maxY * 1.001; yv += yStep) {
      const py = toY(yv);
      ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.55, ctx);
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.72, ctx);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(
        yStep >= 10 ? String(Math.round(yv)) : yv.toFixed(decimals > 1 ? 1 : 0),
        pad.left - 6,
        py
      );
    }

    for (let xv = 0; xv <= bounds.maxT * 1.001; xv += xStep) {
      const px = toX(xv);
      ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.45, ctx);
      ctx.setLineDash([2, 4]);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + plotH);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.72, ctx);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${xStep >= 1 ? xv.toFixed(1) : xv.toFixed(2)}s`, px, pad.top + plotH + 6);
    }

    ctx.setLineDash([]);
    ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.9, ctx);
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();

    ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.65, ctx);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(unit, pad.left + 4, pad.top + 2);

    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, plotW, plotH);
    ctx.clip();

    const nRuns = Math.max(1, runsXY.length);
    const traceAlpha = Math.max(0.055, Math.min(0.26, 15 / nRuns));
    ctx.strokeStyle = resolveColorWithAlpha(primaryColor, traceAlpha, ctx);
    ctx.lineWidth = nRuns > 250 ? 1.0 : 1.2;
    for (const run of runsXY) {
      if (run.length < 2) continue;
      ctx.beginPath();
      ctx.moveTo(toX(run[0].x), toY(run[0].y));
      for (let i = 1; i < run.length; i++) ctx.lineTo(toX(run[i].x), toY(run[i].y));
      ctx.stroke();
    }

    if (envelope.length > 1) {
      ctx.fillStyle = 'rgba(239, 68, 68, 0.055)';
      ctx.beginPath();
      ctx.moveTo(toX(envelope[0].t), toY(envelope[0].plus1Sigma));
      for (let i = 1; i < envelope.length; i++) ctx.lineTo(toX(envelope[i].t), toY(envelope[i].plus1Sigma));
      for (let i = envelope.length - 1; i >= 0; i--) ctx.lineTo(toX(envelope[i].t), toY(envelope[i].minus1Sigma));
      ctx.closePath();
      ctx.fill();

      const drawPair = (
        up: 'plus1Sigma' | 'plus2Sigma' | 'plus3Sigma',
        lo: 'minus1Sigma' | 'minus2Sigma' | 'minus3Sigma',
        alpha: number,
        width: number,
        dash: number[]
      ) => {
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha})`;
        ctx.lineWidth = width;
        ctx.setLineDash(dash);
        ctx.beginPath();
        ctx.moveTo(toX(envelope[0].t), toY(envelope[0][up]));
        for (let i = 1; i < envelope.length; i++) ctx.lineTo(toX(envelope[i].t), toY(envelope[i][up]));
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(toX(envelope[0].t), toY(envelope[0][lo]));
        for (let i = 1; i < envelope.length; i++) ctx.lineTo(toX(envelope[i].t), toY(envelope[i][lo]));
        ctx.stroke();
      };

      drawPair('plus3Sigma', 'minus3Sigma', 0.45, 1.05, [2, 4]);
      drawPair('plus2Sigma', 'minus2Sigma', 0.72, 1.25, [4, 3]);
      drawPair('plus1Sigma', 'minus1Sigma', 0.96, 1.65, [6, 3]);

      ctx.setLineDash([]);
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(toX(envelope[0].t), toY(envelope[0].mean));
      for (let i = 1; i < envelope.length; i++) ctx.lineTo(toX(envelope[i].t), toY(envelope[i].mean));
      ctx.stroke();
    }

    if (nominalXY.length > 1) {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = resolveColorWithAlpha(fgColor, 0.92, ctx);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(toX(nominalXY[0].x), toY(nominalXY[0].y));
      for (let i = 1; i < nominalXY.length; i++) ctx.lineTo(toX(nominalXY[i].x), toY(nominalXY[i].y));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (horizontalLimit && horizontalLimit.value > 0) {
      const py = toY(horizontalLimit.value);
      ctx.strokeStyle = 'rgba(220, 38, 38, 0.95)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = 'bold 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = 'rgba(220, 38, 38, 0.95)';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(horizontalLimit.label, pad.left + plotW - 4, Math.max(pad.top + 12, py - 3));
    }

    if (hoverPt) {
      const hx = toX(hoverPt.t);
      ctx.strokeStyle = resolveColorWithAlpha(fgColor, 0.45, ctx);
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(hx, pad.top);
      ctx.lineTo(hx, pad.top + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }, [size, bounds, envelope, runsXY, nominalXY, horizontalLimit, primaryColor, secondaryColor, hoverPt, unit, decimals]);

  const isEs = lang === 'es';
  const lblMean = isEs ? 'Media (μ)' : 'Mean (μ)';
  const lblNom = isEs ? 'Nominal' : 'Nominal';
  const lblRuns = isEs ? 'Simulaciones' : 'Runs';

  return (
    <div className="flex flex-col rounded-md border border-border bg-background/60 overflow-hidden">
      <div className="px-2.5 py-1.5 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-foreground">{title}</span>
        <div className="flex flex-wrap items-center gap-2.5 text-[9.5px] font-mono text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: primaryColor, opacity: 0.7 }} />
            {lblRuns} ({runsXY.length})
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: secondaryColor }} />
            {lblMean}
          </span>
          <span className="flex items-center gap-1">
            <span className="w-3 h-0.5 border-t border-dashed border-foreground/80 inline-block" />
            {lblNom}
          </span>
          <span className="flex items-center gap-1 text-red-500">
            <span className="w-3 h-0.5 border-t border-dashed border-red-500 inline-block" />
            68% / 95% / Min–Max
          </span>
        </div>
      </div>

      <div
        ref={containerRef}
        className="relative w-full h-[290px] cursor-crosshair select-none"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          if (x >= pad.left && x <= pad.left + plotW && y >= pad.top && y <= pad.top + plotH) {
            setHoverT(((x - pad.left) / plotW) * bounds.maxT);
            setMousePx({ x, y });
          } else {
            setHoverT(null);
            setMousePx(null);
          }
        }}
        onMouseLeave={() => {
          setHoverT(null);
          setMousePx(null);
        }}
      >
        <canvas ref={canvasRef} className="w-full h-full block text-foreground border-border" />
        {hoverPt && mousePx && (
          <div
            className="pointer-events-none absolute z-10 px-2.5 py-1.5 rounded border border-border bg-card/95 shadow-md text-[10px] font-mono leading-tight backdrop-blur-xs"
            style={{
              left: mousePx.x > size.width * 0.62 ? Math.max(8, mousePx.x - 175) : mousePx.x + 12,
              top: Math.max(8, Math.min(size.height - 108, mousePx.y - 20)),
            }}
          >
            <div className="font-bold text-foreground mb-0.5">t = {hoverPt.t.toFixed(3)} s</div>
            <div style={{ color: secondaryColor }}>
              μ: {hoverPt.mean.toFixed(decimals)} {unit} · P50: {hoverPt.p50.toFixed(decimals)}
            </div>
            {hoverPt.nominal !== null && (
              <div className="text-foreground/85">
                Nom: {hoverPt.nominal.toFixed(decimals)} {unit}
              </div>
            )}
            <div className="text-red-500">
              68% (≈±1σ): {hoverPt.minus1Sigma.toFixed(decimals)}–{hoverPt.plus1Sigma.toFixed(decimals)}
            </div>
            <div className="text-red-400">
              95% (≈±2σ): {hoverPt.minus2Sigma.toFixed(decimals)}–{hoverPt.plus2Sigma.toFixed(decimals)}
            </div>
            <div className="text-muted-foreground">
              Min–Max: {hoverPt.minus3Sigma.toFixed(decimals)}–{hoverPt.plus3Sigma.toFixed(decimals)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------- COMPACT INTERACTIVE HISTOGRAM + GAUSSIAN FIT ---------- */
const ChamberHistogramCard: React.FC<{
  title: string;
  bins: MonteCarloHistogramBin[];
  stats: MonteCarloStatSummary;
  nominalVal: number;
  unit: string;
  decimals: number;
  primaryColor: string;
  secondaryColor: string;
  lang: Language;
}> = ({ title, bins, stats, nominalVal, unit, decimals, primaryColor, secondaryColor, lang }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ width: 460, height: 195 });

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || bins.length === 0) return;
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

    const pad = { top: 14, right: 14, bottom: 26, left: 36 };
    const plotW = Math.max(40, size.width - pad.left - pad.right);
    const plotH = Math.max(40, size.height - pad.top - pad.bottom);

    const minX = bins[0].binMin;
    const maxX = Math.max(minX + 1e-6, bins[bins.length - 1].binMax);
    const maxCount = Math.max(1, ...bins.map((b) => b.count)) * 1.15;

    const toX = (v: number) => pad.left + ((v - minX) / (maxX - minX)) * plotW;
    const toY = (c: number) => pad.top + plotH - (c / maxCount) * plotH;

    // Grid
    ctx.font = '9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    const yStep = Math.max(1, Math.round(niceAxisStep(maxCount / 4)));
    for (let yv = 0; yv <= maxCount * 1.001; yv += yStep) {
      const py = toY(yv);
      ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.45, ctx);
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + plotW, py);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.68, ctx);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(yv), pad.left - 5, py);
    }

    // Bars
    for (let i = 0; i < bins.length; i++) {
      const b = bins[i];
      const x0 = toX(b.binMin) + 1.5;
      const x1 = toX(b.binMax) - 1.5;
      const bw = Math.max(3, x1 - x0);
      const yTop = toY(b.count);
      const bh = pad.top + plotH - yTop;
      ctx.fillStyle = resolveColorWithAlpha(primaryColor, 0.62, ctx);
      ctx.fillRect(x0, yTop, bw, bh);
      ctx.strokeStyle = resolveColorWithAlpha(primaryColor, 0.9, ctx);
      ctx.lineWidth = 1;
      ctx.strokeRect(x0, yTop, bw, bh);

      if (i % Math.max(1, Math.ceil(bins.length / 6)) === 0 || i === bins.length - 1) {
        ctx.fillStyle = resolveColorWithAlpha(fgColor, 0.72, ctx);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(b.mid.toFixed(decimals), x0 + bw / 2, pad.top + plotH + 5);
      }
    }

    // Gaussian bell overlay
    if (stats.stdDev > 1e-9) {
      const binW = bins[0].binMax - bins[0].binMin;
      const totalN = bins.reduce((s, b) => s + b.count, 0);
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad.left, pad.top, plotW, plotH);
      ctx.clip();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.92)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const xv = minX + (i / 90) * (maxX - minX);
        const pdf =
          (1 / (stats.stdDev * Math.sqrt(2 * Math.PI))) *
          Math.exp(-0.5 * Math.pow((xv - stats.mean) / stats.stdDev, 2));
        const px = toX(xv);
        const py = toY(pdf * totalN * binW);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Mean & Nominal lines
    if (stats.mean >= minX && stats.mean <= maxX) {
      const mx = toX(stats.mean);
      ctx.strokeStyle = secondaryColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(mx, pad.top);
      ctx.lineTo(mx, pad.top + plotH);
      ctx.stroke();
    }
    if (nominalVal >= minX && nominalVal <= maxX) {
      const nx = toX(nominalVal);
      ctx.strokeStyle = resolveColorWithAlpha(fgColor, 0.9, ctx);
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(nx, pad.top);
      ctx.lineTo(nx, pad.top + plotH);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = resolveColorWithAlpha(borderColor, 0.85, ctx);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, pad.top);
    ctx.lineTo(pad.left, pad.top + plotH);
    ctx.lineTo(pad.left + plotW, pad.top + plotH);
    ctx.stroke();
  }, [size, bins, stats, nominalVal, decimals, primaryColor, secondaryColor]);

  const isEs = lang === 'es';
  return (
    <div className="flex flex-col rounded-md border border-border bg-background/60 overflow-hidden">
      <div className="px-2.5 py-1.5 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-foreground">{title}</span>
        <span className="text-[9.5px] font-mono text-muted-foreground">
          μ: <strong className="text-foreground">{stats.mean.toFixed(decimals)} {unit}</strong> · Nom: {nominalVal.toFixed(decimals)} {unit} ·{' '}
          <span className="text-red-500">{isEs ? 'Normal' : 'Gaussian'}</span>
        </span>
      </div>
      <div ref={containerRef} className="w-full h-[195px]">
        <canvas ref={canvasRef} className="w-full h-full block text-foreground border-border" />
      </div>
    </div>
  );
};

export const ChamberMonteCarloPanel: React.FC<ChamberMonteCarloPanelProps> = ({
  motor,
  nozzle,
  grains,
  customPropellants,
  customGrainShapes,
  motorStruct,
  results,
  temperatureMode,
  effectivePatmMPa,
  hasBlockingError,
  primaryColor,
  secondaryColor,
  lang,
  t,
}) => {
  const [config, setConfig] = useState<ChamberMonteCarloConfig>(() => loadChamberMcConfig());
  const [summary, setSummary] = useState<ChamberMonteCarloSummary | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState<{ completed: number; total: number }>({ completed: 0, total: 0 });
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const cancelRequestedRef = useRef(false);

  useEffect(() => {
    saveChamberMcConfig(config);
  }, [config]);

  const isEs = lang === 'es';
  const isFr = lang === 'fr';
  const isIt = lang === 'it';

  const txt = {
    title: isEs
      ? 'Monte Carlo — Cámara de Combustión (P₀(t) y Empuje F(t))'
      : isFr
        ? 'Monte Carlo — Chambre de Combustion (P₀(t) & Poussée F(t))'
        : isIt
          ? 'Monte Carlo — Camera di Combustione (P₀(t) & Spinta F(t))'
          : 'Monte Carlo — Combustion Chamber (P₀(t) & Thrust F(t))',
    subtitle: isEs
      ? 'Simulación estocástica directa sobre el solver de balística interna HERMES (propelente a/n, termoquímica y tolerancias mecánicas de grano y tobera).'
      : isFr
        ? 'Simulation stochastique directe sur le solveur balistique HERMES (a/n, thermochimie et tolérances grain/tuyère).'
        : isIt
          ? 'Simulazione stocastica diretta sul solutore HERMES (a/n, termochimica e tolleranze grano/ugello).'
          : 'Direct stochastic evaluation using HERMES internal ballistics solver (a/n burn law, thermochemistry, and grain/nozzle tolerances).',
    runs: isEs ? 'Simulaciones (N)' : isFr ? 'Essais (N)' : isIt ? 'Prove (N)' : 'Runs (N)',
    runBtn: isEs ? 'Ejecutar Monte Carlo' : isFr ? 'Lancer Monte Carlo' : isIt ? 'Esegui Monte Carlo' : 'Run Monte Carlo',
    cancelBtn: isEs ? 'Cancelar' : isFr ? 'Annuler' : isIt ? 'Annulla' : 'Cancel',
    resetBtn: isEs ? 'Restaurar Refs.' : isFr ? 'Réinit. Réfs' : isIt ? 'Ripristina Rif.' : 'Reset Refs',
    exportCsv: isEs ? 'Exportar CSV' : isFr ? 'Exporter CSV' : isIt ? 'Esporta CSV' : 'Export CSV',
    exportPdf: isEs ? 'Exportar PDF' : isFr ? 'Exporter PDF' : isIt ? 'Esporta PDF' : 'Export PDF',
    progressLbl: isEs ? 'Simulando cámara' : isFr ? 'Simulation chambre' : isIt ? 'Simulazione camera' : 'Simulating chamber',
    prompt: isEs
      ? 'Selecciona y ajusta las incertidumbres (±1σ) del propelente, grano y tobera y pulsa Ejecutar Monte Carlo.'
      : isFr
        ? 'Ajustez les incertitudes (±1σ) du propergol, du grain et de la tuyère puis cliquez sur Lancer.'
        : isIt
          ? 'Regola le incertezze (±1σ) di propellente, grano e ugello e premi Esegui Monte Carlo.'
          : 'Configure propellant, grain, and nozzle tolerances (±1σ) and click Run Monte Carlo.',
    blockedWarn: isEs
      ? 'Corrige los errores bloqueantes en la pestaña Inputs antes de lanzar el Monte Carlo.'
      : 'Resolve blocking input errors in the Inputs tab before running Monte Carlo.',
  };

  const propellantDesc = useMemo(() => {
    const names = Array.from(
      new Set(grains.map((g) => getPropellantData(g.propellantType, customPropellants).name))
    );
    return names.join(' + ') || 'Propellant';
  }, [grains, customPropellants]);

  const motorDesc = useMemo(
    () => `Dc ${motor.Dc}×${motor.Lc}mm · Dt0 ${nozzle.Dt0}mm · ${grains.map((g) => `${g.N}×${g.L0}mm`).join('+')}`,
    [motor.Dc, motor.Lc, nozzle.Dt0, grains]
  );

  const handleRun = async () => {
    if (isRunning || hasBlockingError || grains.length === 0) return;
    cancelRequestedRef.current = false;
    setIsRunning(true);
    setProgress({ completed: 0, total: config.numRuns });

    try {
      const res = await runChamberMonteCarloAsync(
        {
          motor,
          nozzle,
          grains,
          customPropellants,
          customGrainShapes,
          temperatureMode,
          effectivePatmMPa,
          nominalResults: results,
          config,
        },
        {
          onProgress: (completed, total) => setProgress({ completed, total }),
          isCancelled: () => cancelRequestedRef.current,
        }
      );
      if (res.runs.length > 0) {
        setSummary(res);
      }
    } finally {
      setIsRunning(false);
    }
  };

  const handleCancel = () => {
    cancelRequestedRef.current = true;
  };

  const handleExportCsv = () => {
    if (!summary) return;
    const csv = buildChamberMonteCarloCsv(summary);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HERMES_Chamber_MonteCarlo_${summary.numRuns}runs.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportPdf = async () => {
    if (!summary || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportChamberMonteCarloPdf({
        summary,
        config,
        motorDesc,
        propellantDesc,
        lang,
        filename: `HERMES_Chamber_MonteCarlo_${motor.Dc}mm_${summary.numRuns}runs`,
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const gaussianRows = useMemo(() => {
    if (!summary) return [];
    return [
      { label: 'Pmax [MPa]', nominal: summary.nominalPmaxMPa, stats: summary.pMaxStats, decimals: 2, floorZero: true },
      { label: 'Pmed [MPa]', nominal: summary.nominalPmedMPa, stats: summary.pMedStats, decimals: 2, floorZero: true },
      { label: 'Fmax [N]', nominal: summary.nominalFmaxN, stats: summary.fMaxStats, decimals: 0, floorZero: true },
      { label: 'Fmed [N]', nominal: summary.nominalFmedN, stats: summary.fMedStats, decimals: 0, floorZero: true },
      { label: 'It [N·s]', nominal: summary.nominalItNs, stats: summary.itStats, decimals: 0, floorZero: true },
      { label: 'Isp [s]', nominal: summary.nominalIspS, stats: summary.ispStats, decimals: 1, floorZero: true },
      { label: 'tb [s]', nominal: summary.nominalBurnTimeS, stats: summary.burnTimeStats, decimals: 2, floorZero: true },
      { label: 'm_prop [kg]', nominal: summary.nominalPropMassKg, stats: summary.propMassStats, decimals: 3, floorZero: true },
    ];
  }, [summary]);

  const progressPct =
    progress.total > 0 ? Math.min(100, Math.round((progress.completed / progress.total) * 100)) : 0;

  return (
    <Card className="bg-card border-border rounded-lg overflow-hidden">
      <CardHeader className="py-2.5 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex flex-row flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5 min-w-0">
          <CardTitle className="text-[11.5px] uppercase tracking-wider text-card-header-foreground font-semibold flex items-center gap-2">
            <Flame className="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{txt.title}</span>
          </CardTitle>
          <p className="text-[10px] text-muted-foreground leading-tight">{txt.subtitle}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono text-muted-foreground">{txt.runs}:</span>
            <Select
              value={String(config.numRuns)}
              onValueChange={(v) => setConfig((prev) => ({ ...prev, numRuns: Number(v) }))}
              disabled={isRunning}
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
            disabled={isRunning}
            onClick={() => setConfig({ ...DEFAULT_CHAMBER_MC_CONFIG, numRuns: config.numRuns })}
            className="h-7 text-[10px] px-2 gap-1 border-border text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>{txt.resetBtn}</span>
          </Button>
          {summary && (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={isRunning}
                onClick={handleExportCsv}
                className="h-7 text-[10px] px-2 gap-1 border-border text-foreground hover:border-primary/60 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>{txt.exportCsv}</span>
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={isRunning || isExportingPdf}
                onClick={handleExportPdf}
                className="h-7 text-[10px] px-2.5 gap-1 border-primary/50 text-primary hover:bg-primary/10 cursor-pointer font-semibold"
              >
                <FileText className="w-3 h-3" />
                <span>{isExportingPdf ? '...' : txt.exportPdf}</span>
              </Button>
            </>
          )}
          {isRunning ? (
            <Button
              size="sm"
              variant="destructive"
              onClick={handleCancel}
              className="h-7 text-[11px] px-3 font-semibold gap-1.5 cursor-pointer"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>{txt.cancelBtn}</span>
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={handleRun}
              disabled={hasBlockingError || grains.length === 0}
              className="h-7 text-[11px] px-3 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer disabled:opacity-50"
            >
              {txt.runBtn} ▶
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-3.5 space-y-3">
        {/* Source Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-border/80 bg-muted/25 text-[10px] font-mono">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
            <span className="flex items-center gap-1.5 font-semibold text-foreground">
              <Database className="w-3 h-3 text-primary shrink-0" />
              {isEs ? 'Motor activo:' : 'Active motor:'}
            </span>
            <span>{propellantDesc}</span>
            <span>Dc×Lc: {motor.Dc}×{motor.Lc} mm</span>
            <span>Dt0: {nozzle.Dt0} mm (e={nozzle.e} mm)</span>
            <span>ηc: {(motor.etac * 100).toFixed(1)}%</span>
            <span>Padm: {motorStruct.maxAdmissiblePressureMPa.toFixed(2)} MPa</span>
            <span>T₀: {temperatureMode === 'variable' ? 'Kirchhoff T₀(t)' : 'Constante'}</span>
          </div>
          {summary && (
            <span className="text-[10px] text-muted-foreground">
              {summary.numRuns}/{summary.requestedRuns} {isEs ? 'completadas' : 'runs'} ·{' '}
              {(summary.elapsedMs / 1000).toFixed(2)} s
              {summary.cancelled ? ` · ${isEs ? 'Cancelada' : 'Cancelled'}` : ''}
            </span>
          )}
        </div>

        {/* Live Progress Bar during Simulation */}
        {isRunning && (
          <div className="p-2.5 rounded-md border border-primary/40 bg-primary/5 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="font-semibold text-primary">
                {txt.progressLbl}: {progress.completed} / {progress.total}
              </span>
              <span className="font-bold text-foreground">{progressPct}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* 10 Perturbation Variables with Descriptions & Reference Values */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {/* 1. Burn rate coefficient a */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.burnRateA.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, burnRateA: { ...p.burnRateA, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Flame className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Coeficiente de quemado (a)' : 'Burn Rate Coefficient (a)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Escala coherentemente todos los tramos de velocidad de quemado r=a·Pⁿ. Crítico en propelentes nuevos o variación entre lotes. Ref: ±3–8%.'
                    : 'Scales all Saint-Robert r=a·Pⁿ segments coherently. Critical for uncharacterized propellants & batch scatter. Ref: ±3–8%.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.burnRateA.sigmaPct}
              unit="%"
              step={0.5}
              min={0}
              max={50}
              disabled={!config.burnRateA.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, burnRateA: { ...p.burnRateA, sigmaPct: val } }))}
            />
          </div>

          {/* 2. Pressure exponent n */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.burnRateN.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, burnRateN: { ...p.burnRateN, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Gauge className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Exponente de presión (n)' : 'Pressure Exponent (n)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Incertidumbre en la pendiente logarítmica de Saint-Robert frente a presión. Pequeños cambios alteran picos de Pmax. Ref: ±0.015–0.04.'
                    : 'Uncertainty in Saint-Robert pressure slope. Small shifts strongly impact peak chamber pressure stability. Ref: ±0.015–0.04.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.burnRateN.sigmaVal}
              unit="adim"
              step={0.005}
              min={0}
              max={0.25}
              disabled={!config.burnRateN.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, burnRateN: { ...p.burnRateN, sigmaVal: val } }))}
            />
          </div>

          {/* 3. Grain density factor rhorat */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.densityRhorat.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, densityRhorat: { ...p.densityRhorat, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Layers className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Densidad efectiva del grano (rhorat)' : 'Grain Density Factor (rhorat)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Microburbujas de colada y grado de compactación respecto a la densidad teórica (TMD). Modifica masa total e impulso. Ref: ±1–2.5%.'
                    : 'Casting micro-voids and packing ratio vs theoretical density (TMD). Directly alters propellant mass & It. Ref: ±1–2.5%.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.densityRhorat.sigmaPct}
              unit="%"
              step={0.25}
              min={0}
              max={25}
              disabled={!config.densityRhorat.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, densityRhorat: { ...p.densityRhorat, sigmaPct: val } }))}
            />
          </div>

          {/* 4. Flame Temperature T0 */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.flameTempT0.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, flameTempT0: { ...p.flameTempT0, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Thermometer className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Temperatura de llama (T₀)' : 'Flame Temperature (T₀)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Desviación por pureza química, humedad o dosificación oxidante/combustible que afecta a c* e Isp. Ref: ±1.5–3.0%.'
                    : 'Chemical purity, moisture, and O/F ratio scatter altering characteristic velocity c* & Isp. Ref: ±1.5–3.0%.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.flameTempT0.sigmaPct}
              unit="%"
              step={0.25}
              min={0}
              max={30}
              disabled={!config.flameTempT0.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, flameTempT0: { ...p.flameTempT0, sigmaPct: val } }))}
            />
          </div>

          {/* 5. Combustion efficiency eta_c */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.combustionEtaC.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, combustionEtaC: { ...p.combustionEtaC, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Zap className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Eficiencia de combustión (ηc)' : 'Combustion Efficiency (ηc)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Variabilidad en pérdidas térmicas a pared, mezcla en cámara y combustión bifásica real. Ref: ±1.5–3.0%.'
                    : 'Scatter in wall heat losses, chamber residence mixing, and two-phase combustion losses. Ref: ±1.5–3.0%.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.combustionEtaC.sigmaPct}
              unit="%"
              step={0.25}
              min={0}
              max={25}
              disabled={!config.combustionEtaC.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, combustionEtaC: { ...p.combustionEtaC, sigmaPct: val } }))}
            />
          </div>

          {/* 6. Grain Outer Diameter D0 */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.grainOuterDiaD0.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, grainOuterDiaD0: { ...p.grainOuterDiaD0, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Ruler className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Tolerancia diámetro exterior (D₀)' : 'Grain Outer Diameter Tolerance (D₀)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Tolerancia de moldeo o torneado exterior del grano (acotada al diámetro libre de carcasa). Ref: ±0.3–1.0 mm.'
                    : 'Sleeve casting or machining outer diameter tolerance (bounded within casing liner/inhibitor ID). Ref: ±0.3–1.0 mm.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.grainOuterDiaD0.sigmaMm}
              unit="mm"
              step={0.1}
              min={0}
              max={10}
              disabled={!config.grainOuterDiaD0.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, grainOuterDiaD0: { ...p.grainOuterDiaD0, sigmaMm: val } }))}
            />
          </div>

          {/* 7. Grain Inner Port d0 */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.grainInnerDiaD0.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, grainInnerDiaD0: { ...p.grainInnerDiaD0, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <CircleDot className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Tolerancia diámetro interior / port (d₀)' : 'Grain Inner Port Tolerance (d₀)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Holgura de desmoldeo del mandril o taladrado del núcleo central. Altera espesor de alma y Kn inicial. Ref: ±0.3–1.0 mm.'
                    : 'Core mandrel extraction or boring tolerance. Alters web thickness and initial Kn ratio. Ref: ±0.3–1.0 mm.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.grainInnerDiaD0.sigmaMm}
              unit="mm"
              step={0.1}
              min={0}
              max={10}
              disabled={!config.grainInnerDiaD0.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, grainInnerDiaD0: { ...p.grainInnerDiaD0, sigmaMm: val } }))}
            />
          </div>

          {/* 8. Grain Segment Length L0 */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.grainLengthL0.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, grainLengthL0: { ...p.grainLengthL0, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <Ruler className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Tolerancia longitud de segmento (L₀)' : 'Grain Length Tolerance (L₀)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Error de corte y refrentado axial por cada bloque de grano. Impacta directamente en Ab y masa total. Ref: ±0.5–2.0 mm.'
                    : 'Axial facing and segment trim tolerance per grain block. Shifts total burning area Ab & mass. Ref: ±0.5–2.0 mm.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.grainLengthL0.sigmaMm}
              unit="mm"
              step={0.2}
              min={0}
              max={25}
              disabled={!config.grainLengthL0.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, grainLengthL0: { ...p.grainLengthL0, sigmaMm: val } }))}
            />
          </div>

          {/* 9. Nozzle Throat Diameter Dt0 */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.nozzleThroatDt0.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, nozzleThroatDt0: { ...p.nozzleThroatDt0, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <CircleDot className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Tolerancia garganta tobera (Dt₀)' : 'Nozzle Throat Tolerance (Dt₀)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Tolerancia de torneado en garganta crítica. Como At∝Dt², pequeñas décimas producen fuertes variaciones en P₀. Ref: ±0.1–0.3 mm.'
                    : 'Critical throat machining tolerance. Since At∝Dt², tenths of a mm noticeably shift P₀. Ref: ±0.1–0.3 mm.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.nozzleThroatDt0.sigmaMm}
              unit="mm"
              step={0.05}
              min={0}
              max={5}
              disabled={!config.nozzleThroatDt0.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, nozzleThroatDt0: { ...p.nozzleThroatDt0, sigmaMm: val } }))}
            />
          </div>

          {/* 10. Throat Erosion / Slag e */}
          <div className="flex items-start justify-between gap-2.5 p-2 rounded-md border border-border/75 bg-muted/20">
            <div className="flex items-start gap-2 min-w-0 flex-1">
              <Checkbox
                checked={config.throatErosionE.enabled}
                onCheckedChange={(v) =>
                  setConfig((p) => ({ ...p, throatErosionE: { ...p.throatErosionE, enabled: Boolean(v) } }))
                }
                className="mt-0.5 shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
                  <ShieldCheck className="w-3 h-3 text-primary shrink-0" />
                  <span>{isEs ? 'Dispersión de erosión / escoria (e)' : 'Throat Erosion / Slag Scatter (e)'}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">
                  {isEs
                    ? 'Incertidumbre en ablación térmica del grafito/fenólico o acumulación aleatoria de escoria durante la combustión. Ref: ±0.15–0.5 mm.'
                    : 'Uncertainty in graphite/phenolic throat ablation or random slag deposition during burn. Ref: ±0.15–0.5 mm.'}
                </p>
              </div>
            </div>
            <SigmaField
              value={config.throatErosionE.sigmaMm}
              unit="mm"
              step={0.05}
              min={0}
              max={5}
              disabled={!config.throatErosionE.enabled || isRunning}
              onChange={(val) => setConfig((p) => ({ ...p, throatErosionE: { ...p.throatErosionE, sigmaMm: val } }))}
            />
          </div>
        </div>

        {/* Status or Results */}
        {hasBlockingError ? (
          <div className="p-3 rounded-md bg-destructive/10 border border-destructive/40 text-xs font-mono text-destructive text-center">
            {txt.blockedWarn}
          </div>
        ) : !summary ? (
          <div className="p-3 rounded-md bg-muted/30 border border-border text-xs font-mono text-muted-foreground text-center">
            {txt.prompt}
          </div>
        ) : (
          <div className="space-y-3 pt-1">
            {/* KPI Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 font-mono tabular-nums">
              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">Pmax (P50)</p>
                <p className="text-lg font-bold text-foreground mt-0.5">
                  {summary.pMaxStats.p50.toFixed(2)}{' '}
                  <span className="text-[11px] font-normal text-muted-foreground">MPa</span>
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  P10–P90: <strong className="text-foreground">{summary.pMaxStats.p10.toFixed(2)}–{summary.pMaxStats.p90.toFixed(2)}</strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  μ±σ: {summary.pMaxStats.mean.toFixed(2)} ± {summary.pMaxStats.stdDev.toFixed(2)} MPa
                </p>
              </div>

              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">Fmax (P50)</p>
                <p className="text-lg font-bold text-foreground mt-0.5">
                  {summary.fMaxStats.p50.toFixed(0)}{' '}
                  <span className="text-[11px] font-normal text-muted-foreground">N</span>
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  P10–P90: <strong className="text-foreground">{summary.fMaxStats.p10.toFixed(0)}–{summary.fMaxStats.p90.toFixed(0)}</strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  μ±σ: {summary.fMaxStats.mean.toFixed(0)} ± {summary.fMaxStats.stdDev.toFixed(0)} N
                </p>
              </div>

              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">{isEs ? 'Impulso Total (P50)' : 'Total Impulse (P50)'}</p>
                <p className="text-lg font-bold text-foreground mt-0.5">
                  {summary.itStats.p50.toFixed(0)}{' '}
                  <span className="text-[11px] font-normal text-muted-foreground">N·s</span>
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  P10–P90: <strong className="text-foreground">{summary.itStats.p10.toFixed(0)}–{summary.itStats.p90.toFixed(0)}</strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  {isEs ? 'Clase' : 'Class'} {summary.nominalClass}: {summary.sameClassPct.toFixed(0)}%
                </p>
              </div>

              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">Isp / tb (P50)</p>
                <p className="text-lg font-bold text-foreground mt-0.5">
                  {summary.ispStats.p50.toFixed(1)}{' '}
                  <span className="text-[11px] font-normal text-muted-foreground">s</span>
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  tb P50: <strong className="text-foreground">{summary.burnTimeStats.p50.toFixed(2)} s</strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  tb P10–P90: {summary.burnTimeStats.p10.toFixed(2)}–{summary.burnTimeStats.p90.toFixed(2)} s
                </p>
              </div>

              <div className="p-2.5 rounded-md border border-border bg-background/70">
                <p className="text-[9.5px] uppercase text-muted-foreground">
                  {isEs ? `Seguridad Pmax ≤ Padm` : 'Safety Pmax ≤ Padm'}
                </p>
                <p
                  className={`text-lg font-bold mt-0.5 ${
                    summary.safePressurePct >= 95
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : summary.safePressurePct >= 80
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-500'
                  }`}
                >
                  {summary.safePressurePct.toFixed(1)}%
                </p>
                <p className="text-[9.5px] text-muted-foreground mt-0.5">
                  Padm: <strong className="text-foreground">{summary.padmMPa.toFixed(2)} MPa</strong>
                </p>
                <p className="text-[9.5px] text-muted-foreground">
                  {summary.safePressureCount}/{summary.numRuns} {isEs ? 'seguras' : 'safe'}
                  {summary.motorStruct.hasBoltedClosure ? ` · Torn: ${summary.safeBoltPct.toFixed(0)}%` : ''}
                </p>
              </div>
            </div>

            {/* Gaussian Probability Table */}
            <MonteCarloGaussianTable rows={gaussianRows} lang={lang} />

            {/* Dual Chamber Curves: Left = P0(t) zoomed | Right = Thrust F(t) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <ChamberEnvelopeCanvas
                title={isEs ? 'Presión Manométrica en Cámara P₀(t)' : 'Chamber Gage Pressure P₀(t)'}
                unit="MPa"
                decimals={2}
                envelope={summary.pressureEnvelope}
                runsXY={summary.runs.map((r) => r.curve.map((p) => ({ x: p.t, y: p.pGageMPa })))}
                nominalXY={summary.nominalCurve.map((p) => ({ x: p.t, y: p.pGageMPa }))}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                lang={lang}
              />
              <ChamberEnvelopeCanvas
                title={isEs ? 'Empuje en Banco F_TTI(t)' : 'Static Thrust F_TTI(t)'}
                unit="N"
                decimals={0}
                envelope={summary.thrustEnvelope}
                runsXY={summary.runs.map((r) => r.curve.map((p) => ({ x: p.t, y: p.fN })))}
                nominalXY={summary.nominalCurve.map((p) => ({ x: p.t, y: p.fN }))}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                lang={lang}
              />
            </div>

            {/* Dual Histograms: Pmax & Total Impulse */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <ChamberHistogramCard
                title={isEs ? 'Histograma de Presión Máxima Pmax' : 'Peak Pressure Pmax Histogram'}
                bins={summary.pMaxHistogram}
                stats={summary.pMaxStats}
                nominalVal={summary.nominalPmaxMPa}
                unit="MPa"
                decimals={2}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                lang={lang}
              />
              <ChamberHistogramCard
                title={isEs ? 'Histograma de Impulso Total It' : 'Total Impulse It Histogram'}
                bins={summary.itHistogram}
                stats={summary.itStats}
                nominalVal={summary.nominalItNs}
                unit="N·s"
                decimals={0}
                primaryColor={primaryColor}
                secondaryColor={secondaryColor}
                lang={lang}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
