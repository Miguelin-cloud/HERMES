/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-03
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import React, { useId, useMemo, useRef, useState, useEffect } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export interface ScientificSeriesDef {
  id: string;
  values: number[];
  color: string;
  strokeWidth?: number;
  dashArray?: string;
  fillArea?: boolean;
  latexSymbol: string;
  plainLabel: string;
  unit: string;
  valueDecimals: number;
}

export interface ScientificTimeSeriesChartProps {
  times: number[];
  series: ScientificSeriesDef[];
  xAxisLatex: string;
  yAxisLatex: string;
  theme: 'dark' | 'light';
  burnoutTime?: number;
  burnoutLatex?: string;
  peakLatexSymbol?: string;
  yHeadroomFactor?: number;
  minYMax?: number;
}

const KATEX_OPTS = {
  throwOnError: false,
  strict: false,
  trust: false,
} as const;

function renderLatex(tex: string): string {
  try {
    return katex.renderToString(tex, KATEX_OPTS);
  } catch {
    return tex;
  }
}

interface NiceAxis {
  min: number;
  max: number;
  step: number;
  decimals: number;
  majorTicks: number[];
  minorTicks: number[];
}

export function computeNiceAxis(
  dataMax: number,
  targetMajorCount = 5,
  headroomFactor = 1.09,
  minBoundMax = 1e-3,
): NiceAxis {
  const safeDataMax = Number.isFinite(dataMax) && dataMax > 0 ? dataMax : minBoundMax;
  const rawMax = Math.max(minBoundMax, safeDataMax * headroomFactor);
  const rawStep = rawMax / Math.max(3, targetMajorCount);

  const exp = Math.floor(Math.log10(rawStep));
  const pow10 = Math.pow(10, exp);
  const maxIntervals = Math.max(4, targetMajorCount + 1);

  const candidates: Array<{ mantissa: number; step: number; minors: number }> = [
    { mantissa: 1, step: 1 * pow10, minors: 5 },
    { mantissa: 2, step: 2 * pow10, minors: 4 },
    { mantissa: 2.5, step: 2.5 * pow10, minors: 5 },
    { mantissa: 5, step: 5 * pow10, minors: 5 },
    { mantissa: 10, step: 10 * pow10, minors: 5 },
  ];

  let chosen = candidates[candidates.length - 1];
  for (const cand of candidates) {
    const count = Math.ceil((rawMax - cand.step * 1e-9) / cand.step);
    if (count <= maxIntervals) {
      chosen = cand;
      break;
    }
  }

  const step = chosen.step;
  const minorSubdivisions = chosen.minors;
  const numIntervals = Math.max(3, Math.ceil((rawMax - step * 1e-9) / step));
  const max = Number((numIntervals * step).toPrecision(12));

  // Determine consistent decimal precision from step
  let decimals = 0;
  if (step < 1) {
    const stepStr = step.toFixed(8).replace(/0+$/, '');
    const dotIdx = stepStr.indexOf('.');
    decimals = dotIdx >= 0 ? stepStr.length - dotIdx - 1 : 0;
  } else if (chosen.mantissa === 2.5 && exp === 0) {
    decimals = 1;
  }

  const majorTicks: number[] = [];
  for (let i = 0; i <= numIntervals; i++) {
    const val = Number((i * step).toPrecision(12));
    majorTicks.push(val === 0 ? 0 : val);
  }

  const minorTicks: number[] = [];
  const minorStep = step / minorSubdivisions;
  for (let i = 0; i < numIntervals; i++) {
    for (let m = 1; m < minorSubdivisions; m++) {
      const val = Number((i * step + m * minorStep).toPrecision(12));
      if (val > 0 && val < max - minorStep * 0.05) {
        minorTicks.push(val);
      }
    }
  }

  return { min: 0, max, step, decimals, majorTicks, minorTicks };
}

/**
 * Peak-preserving min/max decimation for smooth, sharp SVG polylines on long arrays.
 */
function sampleIndicesPeakPreserving(
  times: number[],
  series: ScientificSeriesDef[],
  maxPoints = 900,
  importantIndices: number[] = [],
): number[] {
  const n = times.length;
  if (n <= 0) return [];
  if (n <= maxPoints) {
    const all = new Array<number>(n);
    for (let i = 0; i < n; i++) all[i] = i;
    return all;
  }

  const indexSet = new Set<number>([0, n - 1]);
  for (const idx of importantIndices) {
    if (idx >= 0 && idx < n) indexSet.add(idx);
  }

  const primary = series[0]?.values ?? [];
  const bucketCount = Math.max(60, Math.floor((maxPoints - indexSet.size) / 2));
  const bucketSize = n / bucketCount;

  for (let b = 0; b < bucketCount; b++) {
    const start = Math.floor(b * bucketSize);
    const end = Math.min(n - 1, Math.floor((b + 1) * bucketSize));
    if (start > end) continue;
    let minIdx = start;
    let maxIdx = start;
    let minVal = primary[start] ?? 0;
    let maxVal = minVal;
    for (let i = start + 1; i <= end; i++) {
      const v = primary[i] ?? 0;
      if (v < minVal) {
        minVal = v;
        minIdx = i;
      }
      if (v > maxVal) {
        maxVal = v;
        maxIdx = i;
      }
    }
    indexSet.add(minIdx);
    indexSet.add(maxIdx);
  }

  return Array.from(indexSet).sort((a, b) => a - b);
}

function findNearestTimeIndex(times: number[], targetT: number): number {
  const n = times.length;
  if (n === 0) return -1;
  if (targetT <= times[0]) return 0;
  if (targetT >= times[n - 1]) return n - 1;

  let lo = 0;
  let hi = n - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (times[mid] <= targetT) lo = mid;
    else hi = mid;
  }
  return Math.abs(targetT - times[lo]) <= Math.abs(times[hi] - targetT) ? lo : hi;
}

export const ScientificTimeSeriesChart: React.FC<ScientificTimeSeriesChartProps> = ({
  times,
  series,
  xAxisLatex,
  yAxisLatex,
  theme,
  burnoutTime,
  burnoutLatex = 't_b',
  peakLatexSymbol,
  yHeadroomFactor = 1.1,
  minYMax = 1e-2,
}) => {
  const uid = useId().replace(/:/g, '');
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number }>({ width: 580, height: 360 });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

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

  const xLabelHtml = useMemo(() => renderLatex(xAxisLatex), [xAxisLatex]);
  const yLabelHtml = useMemo(() => renderLatex(yAxisLatex), [yAxisLatex]);
  const burnoutHtml = useMemo(() => renderLatex(burnoutLatex), [burnoutLatex]);

  const seriesHtml = useMemo(
    () => series.map((s) => ({ ...s, html: renderLatex(s.latexSymbol) })),
    [series],
  );

  // Peak detection on primary series & axis domains
  const analysis = useMemo(() => {
    const n = times.length;
    const tMaxData = n > 0 ? Math.max(0.05, times[n - 1] || 0) : 1;

    let yMaxData = 0;
    let peakVal = 0;
    let peakIdx = 0;

    series.forEach((s, sIdx) => {
      for (let i = 0; i < n; i++) {
        const v = Math.max(0, s.values[i] ?? 0);
        if (v > yMaxData) yMaxData = v;
        if (sIdx === 0 && v > peakVal) {
          peakVal = v;
          peakIdx = i;
        }
      }
    });

    const xTargetTicks = size.width < 430 ? 5 : 6;
    const yTargetTicks = size.height < 300 ? 4 : 5;

    const xAxis = computeNiceAxis(tMaxData, xTargetTicks, 1.03, 0.1);
    const yAxis = computeNiceAxis(yMaxData, yTargetTicks, yHeadroomFactor, minYMax);

    let burnoutIdx = -1;
    if (burnoutTime !== undefined && burnoutTime > 0 && burnoutTime <= tMaxData) {
      burnoutIdx = findNearestTimeIndex(times, burnoutTime);
    }

    const important: number[] = [peakIdx];
    if (burnoutIdx >= 0) important.push(burnoutIdx);
    if (burnoutIdx > 0) important.push(burnoutIdx - 1);
    if (burnoutIdx >= 0 && burnoutIdx + 1 < n) important.push(burnoutIdx + 1);

    const sampledIndices = sampleIndicesPeakPreserving(times, series, 850, important);

    return {
      tMaxData,
      yMaxData,
      peakVal,
      peakTime: times[peakIdx] ?? 0,
      peakIdx,
      xAxis,
      yAxis,
      sampledIndices,
    };
  }, [times, series, size.width, size.height, yHeadroomFactor, minYMax, burnoutTime]);

  const peakTagHtml = useMemo(() => {
    if (!peakLatexSymbol || series.length === 0) return '';
    const dec = series[0].valueDecimals;
    const unitTex = series[0].unit ? `\\,\\mathrm{${series[0].unit}}` : '';
    return renderLatex(`${peakLatexSymbol} = ${analysis.peakVal.toFixed(dec)}${unitTex}`);
  }, [peakLatexSymbol, series, analysis.peakVal]);

  // Compute plot box margins dynamically so Y-tick numerals never collide with rotated KaTeX Y label
  const maxYTickLabelLen = useMemo(() => {
    let maxLen = 1;
    for (const tick of analysis.yAxis.majorTicks) {
      const s = tick.toFixed(analysis.yAxis.decimals);
      if (s.length > maxLen) maxLen = s.length;
    }
    return maxLen;
  }, [analysis.yAxis]);

  const padLeft = Math.max(68, Math.round(38 + maxYTickLabelLen * 7.2));
  const padRight = 18;
  const padTop = 16;
  const padBottom = 54;

  const plotW = Math.max(120, size.width - padLeft - padRight);
  const plotH = Math.max(100, size.height - padTop - padBottom);

  const xMax = analysis.xAxis.max;
  const yMax = analysis.yAxis.max;
  const xToPx = (t: number) => padLeft + (t / xMax) * plotW;
  const yToPx = (v: number) => padTop + plotH - (Math.max(0, v) / yMax) * plotH;

  // Build SVG polylines and optional area fill path for primary curve
  const { polylineStrings, primaryAreaPath } = useMemo(() => {
    const idxs = analysis.sampledIndices;
    if (idxs.length === 0) {
      return { polylineStrings: series.map(() => ''), primaryAreaPath: '' };
    }

    const mapX = (t: number) => padLeft + (t / xMax) * plotW;
    const mapY = (v: number) => padTop + plotH - (Math.max(0, v) / yMax) * plotH;

    const lines = series.map((s) => {
      const pts: string[] = [];
      for (let k = 0; k < idxs.length; k++) {
        const i = idxs[k];
        const px = mapX(times[i] ?? 0).toFixed(2);
        const py = mapY(s.values[i] ?? 0).toFixed(2);
        pts.push(`${px},${py}`);
      }
      return pts.join(' ');
    });

    let area = '';
    if (series[0]?.fillArea !== false && idxs.length > 1) {
      const baseY = (padTop + plotH).toFixed(2);
      const firstX = mapX(times[idxs[0]] ?? 0).toFixed(2);
      const lastX = mapX(times[idxs[idxs.length - 1]] ?? 0).toFixed(2);
      const segs: string[] = [`M ${firstX} ${baseY}`];
      for (let k = 0; k < idxs.length; k++) {
        const i = idxs[k];
        const px = mapX(times[i] ?? 0).toFixed(2);
        const py = mapY(series[0].values[i] ?? 0).toFixed(2);
        segs.push(`L ${px} ${py}`);
      }
      segs.push(`L ${lastX} ${baseY} Z`);
      area = segs.join(' ');
    }

    return { polylineStrings: lines, primaryAreaPath: area };
  }, [analysis.sampledIndices, xMax, yMax, series, times, padLeft, padTop, plotW, plotH]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el || times.length === 0) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (x < padLeft - 4 || x > padLeft + plotW + 4 || y < padTop - 4 || y > padTop + plotH + 4) {
      setHoverIdx(null);
      return;
    }

    const clampedX = Math.max(padLeft, Math.min(padLeft + plotW, x));
    const targetT = ((clampedX - padLeft) / plotW) * xMax;
    const idx = findNearestTimeIndex(times, targetT);
    setHoverIdx(idx >= 0 ? idx : null);
  };

  const handlePointerLeave = () => {
    setHoverIdx(null);
  };

  const axisStroke = theme === 'dark' ? 'rgba(226, 232, 240, 0.46)' : 'rgba(15, 23, 42, 0.62)';
  const tickStroke = theme === 'dark' ? 'rgba(226, 232, 240, 0.52)' : 'rgba(15, 23, 42, 0.65)';
  const minorTickStroke = theme === 'dark' ? 'rgba(226, 232, 240, 0.28)' : 'rgba(15, 23, 42, 0.34)';
  const gridStroke = theme === 'dark' ? 'rgba(148, 163, 184, 0.13)' : 'rgba(15, 23, 42, 0.10)';
  const tickTextFill = theme === 'dark' ? 'rgba(226, 232, 240, 0.84)' : 'rgba(15, 23, 42, 0.84)';
  const burnoutStroke = theme === 'dark' ? 'rgba(148, 163, 184, 0.48)' : 'rgba(71, 85, 105, 0.45)';
  const crosshairStroke = theme === 'dark' ? 'rgba(226, 232, 240, 0.42)' : 'rgba(15, 23, 42, 0.36)';
  const haloFill = 'var(--card)';

  const primaryColor = series[0]?.color || '#2563eb';
  const peakPxX = xToPx(analysis.peakTime);
  const peakPxY = yToPx(analysis.peakVal);

  const showBurnoutLine =
    burnoutTime !== undefined &&
    Number.isFinite(burnoutTime) &&
    burnoutTime > xMax * 0.02 &&
    burnoutTime < xMax * 0.96;
  const burnoutPxX = showBurnoutLine ? xToPx(burnoutTime!) : 0;

  // Position peak callout away from edges & top-right legend
  const legendReservedLeft = padLeft + plotW - 185;
  const legendReservedBottom = padTop + 74;
  const placePeakLeft =
    peakPxX > padLeft + plotW * 0.56 ||
    (peakPxX + 125 > legendReservedLeft && peakPxY < legendReservedBottom + 18);
  const peakBadgeBelow = peakPxY < padTop + 34;

  // Crosshair coordinates when hovering
  const hoverTime = hoverIdx !== null ? (times[hoverIdx] ?? 0) : 0;
  const hoverX = hoverIdx !== null ? xToPx(hoverTime) : 0;
  const hoverPrimaryVal = hoverIdx !== null ? Math.max(0, series[0]?.values[hoverIdx] ?? 0) : 0;
  const hoverPrimaryY = hoverIdx !== null ? yToPx(hoverPrimaryVal) : 0;

  // Tooltip box positioning (auto-flip left/right so it never leaves plot box)
  const tooltipOnLeft = hoverX > padLeft + plotW * 0.58;
  const tooltipLeft = tooltipOnLeft
    ? Math.max(padLeft + 8, hoverX - 188)
    : Math.min(padLeft + plotW - 188, hoverX + 12);
  const tooltipTop = Math.max(
    padTop + 8,
    Math.min(padTop + plotH - (44 + series.length * 20), hoverPrimaryY - 22),
  );

  const serifTickFont = "'KaTeX_Main', 'Times New Roman', Times, Georgia, serif";

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-full h-full select-none cursor-crosshair overflow-hidden"
    >
      <svg
        width={size.width}
        height={size.height}
        viewBox={`0 0 ${size.width} ${size.height}`}
        className="block"
        role="img"
        aria-label={series.map((s) => s.plainLabel).join(', ')}
      >
        <defs>
          <clipPath id={`plot-clip-${uid}`}>
            <rect x={padLeft} y={padTop} width={plotW} height={plotH} />
          </clipPath>
          <linearGradient id={`area-grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={primaryColor} stopOpacity={theme === 'dark' ? 0.16 : 0.11} />
            <stop offset="85%" stopColor={primaryColor} stopOpacity={0.015} />
            <stop offset="100%" stopColor={primaryColor} stopOpacity={0} />
          </linearGradient>
        </defs>

        {/* Subtle Cartesian Grid inside Plot Box */}
        <g>
          {analysis.xAxis.majorTicks.slice(1, -1).map((tick) => {
            const tx = xToPx(tick);
            return (
              <line
                key={`gx-${tick}`}
                x1={tx}
                y1={padTop}
                x2={tx}
                y2={padTop + plotH}
                stroke={gridStroke}
                strokeWidth={0.9}
                strokeDasharray="2 3.5"
              />
            );
          })}
          {analysis.yAxis.majorTicks.slice(1, -1).map((tick) => {
            const ty = yToPx(tick);
            return (
              <line
                key={`gy-${tick}`}
                x1={padLeft}
                y1={ty}
                x2={padLeft + plotW}
                y2={ty}
                stroke={gridStroke}
                strokeWidth={0.9}
                strokeDasharray="2 3.5"
              />
            );
          })}
        </g>

        {/* Data Curves & Subtle Shading Clipped to Plot Box */}
        <g clipPath={`url(#plot-clip-${uid})`}>
          {primaryAreaPath && (
            <path d={primaryAreaPath} fill={`url(#area-grad-${uid})`} />
          )}

          {/* Burnout time hairline reference t_b */}
          {showBurnoutLine && (
            <line
              x1={burnoutPxX}
              y1={padTop}
              x2={burnoutPxX}
              y2={padTop + plotH}
              stroke={burnoutStroke}
              strokeWidth={1.05}
              strokeDasharray="4 3 1.2 3"
            />
          )}

          {/* Render secondary curves first, primary curve on top */}
          {series
            .map((s, idx) => ({ s, idx }))
            .reverse()
            .map(({ s, idx }) => (
              <polyline
                key={s.id}
                fill="none"
                stroke={s.color}
                strokeWidth={s.strokeWidth ?? (idx === 0 ? 2.0 : 1.7)}
                strokeDasharray={s.dashArray}
                strokeLinejoin="round"
                strokeLinecap="round"
                points={polylineStrings[idx]}
              />
            ))}

          {/* Calibrated peak marker dot on primary curve */}
          {times.length > 0 && analysis.peakVal > 0 && (
            <circle
              cx={peakPxX}
              cy={peakPxY}
              r={3.4}
              fill={primaryColor}
              stroke={haloFill}
              strokeWidth={1.6}
            />
          )}

          {/* Interactive Crosshair Hairlines & Point Rings */}
          {hoverIdx !== null && (
            <g>
              <line
                x1={hoverX}
                y1={padTop}
                x2={hoverX}
                y2={padTop + plotH}
                stroke={crosshairStroke}
                strokeWidth={0.95}
                strokeDasharray="3 3"
              />
              <line
                x1={padLeft}
                y1={hoverPrimaryY}
                x2={padLeft + plotW}
                y2={hoverPrimaryY}
                stroke={crosshairStroke}
                strokeWidth={0.85}
                strokeDasharray="3 3"
              />
              {series.map((s) => {
                const val = Math.max(0, s.values[hoverIdx] ?? 0);
                return (
                  <circle
                    key={`hover-${s.id}`}
                    cx={hoverX}
                    cy={yToPx(val)}
                    r={4}
                    fill={s.color}
                    stroke={haloFill}
                    strokeWidth={1.8}
                  />
                );
              })}
            </g>
          )}
        </g>

        {/* 4-Sided Scientific Plot Frame ("box on") */}
        <rect
          x={padLeft}
          y={padTop}
          width={plotW}
          height={plotH}
          fill="none"
          stroke={axisStroke}
          strokeWidth={1.15}
        />

        {/* Inward Major & Minor Ticks on all 4 Axes */}
        <g>
          {/* X-axis minor ticks (bottom + top inward) */}
          {analysis.xAxis.minorTicks.map((tick) => {
            const tx = xToPx(tick);
            return (
              <g key={`xmt-${tick}`}>
                <line x1={tx} y1={padTop + plotH} x2={tx} y2={padTop + plotH - 3.2} stroke={minorTickStroke} strokeWidth={0.85} />
                <line x1={tx} y1={padTop} x2={tx} y2={padTop + 2.8} stroke={minorTickStroke} strokeWidth={0.85} />
              </g>
            );
          })}

          {/* X-axis major ticks (bottom + top inward) & serif tick numerals */}
          {analysis.xAxis.majorTicks.map((tick) => {
            const tx = xToPx(tick);
            const isEdge = tick === 0 || tick === analysis.xAxis.max;
            return (
              <g key={`xt-${tick}`}>
                {!isEdge && (
                  <>
                    <line x1={tx} y1={padTop + plotH} x2={tx} y2={padTop + plotH - 6} stroke={tickStroke} strokeWidth={1.05} />
                    <line x1={tx} y1={padTop} x2={tx} y2={padTop + 4.8} stroke={tickStroke} strokeWidth={1.05} />
                  </>
                )}
                <text
                  x={tx}
                  y={padTop + plotH + 16}
                  textAnchor="middle"
                  fill={tickTextFill}
                  style={{
                    fontFamily: serifTickFont,
                    fontSize: '12px',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {tick.toFixed(analysis.xAxis.decimals)}
                </text>
              </g>
            );
          })}

          {/* Y-axis minor ticks (left + right inward) */}
          {analysis.yAxis.minorTicks.map((tick) => {
            const ty = yToPx(tick);
            return (
              <g key={`ymt-${tick}`}>
                <line x1={padLeft} y1={ty} x2={padLeft + 3.2} y2={ty} stroke={minorTickStroke} strokeWidth={0.85} />
                <line x1={padLeft + plotW} y1={ty} x2={padLeft + plotW - 2.8} y2={ty} stroke={minorTickStroke} strokeWidth={0.85} />
              </g>
            );
          })}

          {/* Y-axis major ticks (left + right inward) & serif tick numerals */}
          {analysis.yAxis.majorTicks.map((tick) => {
            const ty = yToPx(tick);
            const isEdge = tick === 0 || tick === analysis.yAxis.max;
            return (
              <g key={`yt-${tick}`}>
                {!isEdge && (
                  <>
                    <line x1={padLeft} y1={ty} x2={padLeft + 6} y2={ty} stroke={tickStroke} strokeWidth={1.05} />
                    <line x1={padLeft + plotW} y1={ty} x2={padLeft + plotW - 4.8} y2={ty} stroke={tickStroke} strokeWidth={1.05} />
                  </>
                )}
                <text
                  x={padLeft - 8}
                  y={ty + 4}
                  textAnchor="end"
                  fill={tickTextFill}
                  style={{
                    fontFamily: serifTickFont,
                    fontSize: '12px',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {tick.toFixed(analysis.yAxis.decimals)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* KaTeX X-Axis Label (centered beneath X tick numerals) */}
      <div
        className="pointer-events-none absolute flex items-center justify-center text-[12.5px] text-foreground/90 leading-none"
        style={{
          left: padLeft,
          width: plotW,
          bottom: 7,
          height: 22,
        }}
        dangerouslySetInnerHTML={{ __html: xLabelHtml }}
      />

      {/* KaTeX Y-Axis Label (rotated -90deg along left margin) */}
      <div
        className="pointer-events-none absolute flex items-center justify-center text-[12.5px] text-foreground/90 leading-none whitespace-nowrap"
        style={{
          left: 16,
          top: padTop + plotH / 2,
          transform: 'translate(-50%, -50%) rotate(-90deg)',
          transformOrigin: 'center center',
        }}
        dangerouslySetInnerHTML={{ __html: yLabelHtml }}
      />

      {/* Burnout t_b KaTeX tag (placed clear of legend & top border) */}
      {showBurnoutLine && (
        <div
          className="pointer-events-none absolute px-1 py-0.5 rounded-[2px] text-[11px] text-muted-foreground leading-none"
          style={{
            left: Math.min(padLeft + plotW - 28, Math.max(padLeft + 4, burnoutPxX + 4)),
            top:
              burnoutPxX > legendReservedLeft - 24
                ? Math.min(padTop + plotH - 22, legendReservedBottom + 4)
                : padTop + 5,
            backgroundColor: 'color-mix(in srgb, var(--card) 82%, transparent)',
          }}
          dangerouslySetInnerHTML={{ __html: burnoutHtml }}
        />
      )}

      {/* Subtle Peak Annotation near Peak Dot */}
      {peakTagHtml && times.length > 0 && analysis.peakVal > 0 && hoverIdx === null && (
        <div
          className="pointer-events-none absolute px-1.5 py-0.5 rounded-[3px] border text-[11px] text-foreground/90 leading-tight whitespace-nowrap shadow-2xs"
          style={{
            left: placePeakLeft ? Math.max(padLeft + 6, peakPxX - 8) : Math.min(padLeft + plotW - 12, peakPxX + 8),
            top: peakBadgeBelow ? peakPxY + 14 : Math.max(padTop + 14, peakPxY - 12),
            transform: placePeakLeft ? 'translate(-100%, -50%)' : 'translate(0, -50%)',
            backgroundColor: 'color-mix(in srgb, var(--card) 88%, transparent)',
            borderColor: 'color-mix(in srgb, var(--border) 90%, transparent)',
            backdropFilter: 'blur(3px)',
          }}
          dangerouslySetInnerHTML={{ __html: peakTagHtml }}
        />
      )}

      {/* Publication-Style Upper-Right Legend Frame with KaTeX Math Symbols */}
      <div
        className="pointer-events-none absolute flex flex-col gap-1 px-2.5 py-1.5 rounded-[4px] border text-[11.5px] text-foreground shadow-xs"
        style={{
          top: padTop + 8,
          right: padRight + 8,
          backgroundColor: 'color-mix(in srgb, var(--card) 88%, transparent)',
          borderColor: theme === 'dark' ? 'rgba(148, 163, 184, 0.28)' : 'rgba(15, 23, 42, 0.22)',
          backdropFilter: 'blur(4px)',
        }}
      >
        {seriesHtml.map((s) => (
          <div key={s.id} className="flex items-center gap-2 leading-none">
            <svg width="20" height="8" className="shrink-0">
              <line
                x1="0"
                y1="4"
                x2="20"
                y2="4"
                stroke={s.color}
                strokeWidth={s.strokeWidth ?? 2}
                strokeDasharray={s.dashArray}
                strokeLinecap="round"
              />
            </svg>
            <span dangerouslySetInnerHTML={{ __html: s.html }} />
          </div>
        ))}
      </div>

      {/* Interactive Crosshair Numeric Readout HUD */}
      {hoverIdx !== null && (
        <div
          className="pointer-events-none absolute z-10 w-[176px] rounded-[4px] border px-2.5 py-1.5 shadow-md text-[11px]"
          style={{
            left: tooltipLeft,
            top: tooltipTop,
            backgroundColor: 'color-mix(in srgb, var(--card) 94%, transparent)',
            borderColor: 'var(--border)',
            backdropFilter: 'blur(6px)',
            fontFamily: serifTickFont,
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <div className="flex items-center justify-between border-b border-border/70 pb-1 mb-1 text-muted-foreground">
            <span className="italic">t</span>
            <span className="font-semibold text-foreground">{hoverTime.toFixed(3)} s</span>
          </div>
          <div className="flex flex-col gap-0.5">
            {seriesHtml.map((s) => {
              const val = Math.max(0, s.values[hoverIdx] ?? 0);
              return (
                <div key={`tip-${s.id}`} className="flex items-center justify-between gap-2 leading-tight">
                  <span className="flex items-center gap-1.5 text-foreground/90">
                    <span className="w-2 h-0.5 rounded-full shrink-0" style={{ backgroundColor: s.color }} />
                    <span className="text-[10.5px]" dangerouslySetInnerHTML={{ __html: s.html }} />
                  </span>
                  <span className="font-semibold text-foreground">
                    {val.toFixed(s.valueDecimals)} {s.unit}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
