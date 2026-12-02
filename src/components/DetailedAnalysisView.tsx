/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  SimulationResults, 
  MotorInput, 
  NozzleInput,
  CustomPropellant,
  getBurnRate,
  getPropellantData 
} from '../lib/types';
import { translations, Language } from '../lib/i18n';
import { getGrainShapeLabel } from '../lib/grains';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ReferenceLine,
  AreaChart,
  Area,
  Label as ChartLabel
} from 'recharts';
import { 
  Layers, 
  Activity, 
  Flame, 
  Weight, 
  Info, 
  AlertTriangle, 
  CheckCircle2, 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Sparkles,
  Gauge,
  Thermometer
} from 'lucide-react';

import { ThemeColors } from '../lib/theme';

interface DetailedAnalysisViewProps {
  results: SimulationResults;
  lang: Language;
  motor?: MotorInput;
  nozzle?: NozzleInput;
  customPropellants?: CustomPropellant[];
  themeColors?: ThemeColors;
}

type SubTab = 'areas' | 'kn' | 'burn_rate' | 'mass_flow' | 'temperature';

export const DetailedAnalysisView: React.FC<DetailedAnalysisViewProps> = ({
  results,
  lang,
  motor,
  nozzle,
  customPropellants,
  themeColors,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('areas');
  const [selectedGrainIdx, setSelectedGrainIdx] = useState<number | 'all'>('all');
  const [showTheoryInfo, setShowTheoryInfo] = useState<boolean>(false);

  useEffect(() => {
    const handler = (e: Event) => {
      const next = (e as CustomEvent)?.detail;
      if (next === 'areas' || next === 'kn' || next === 'burn_rate' || next === 'mass_flow' || next === 'temperature') {
        setActiveSubTab(next);
      }
    };
    window.addEventListener('hermes-analysis-set-subtab', handler);
    return () => window.removeEventListener('hermes-analysis-set-subtab', handler);
  }, []);

  const t = translations[lang] || translations.en;
  const chartPrimaryColor = themeColors?.primary || 'var(--primary)';
  const chartSecondaryColor = themeColors?.secondary || 'var(--secondary)';
  const chartPressureColor = themeColors?.chartPressure || '#f43f5e';

  const tooltipStyle = {
    backgroundColor: 'var(--card)',
    borderColor: 'var(--border)',
    borderRadius: '6px',
    color: 'var(--foreground)',
    fontSize: '12px',
    fontFamily: 'monospace',
  };

  // ── Preparación y estructuración de datos para gráficas (Optimizado con muestreo ágil) ────
  const timeSeriesData = useMemo(() => {
    if (!results || !results.t || results.t.length === 0) return [];
    
    const initialMass_kg = (results.summary.initial_mass_g || 0) / 1000 || (results.mgra_total?.[0] || 0.001);
    const at0_mm2 = (nozzle?.Dt0 ? (Math.PI / 4) * Math.pow(nozzle.Dt0, 2) : 1);

    const totalPoints = results.t.length;
    // Factor de muestreo si hay miles de pasos para garantizar 60 FPS y carga instantánea
    const stride = totalPoints > 350 ? Math.ceil(totalPoints / 300) : 1;

    const sampledIndices: number[] = [];
    for (let i = 0; i < totalPoints; i += stride) {
      sampledIndices.push(i);
    }
    // Asegurar que el último punto siempre esté presente
    if (sampledIndices[sampledIndices.length - 1] !== totalPoints - 1) {
      sampledIndices.push(totalPoints - 1);
    }

    return sampledIndices.map(i => {
      const time = results.t[i] ?? 0;
      const pGage = results.P0_gage?.[i] ?? 0;
      const pAbs = results.P0_MPa?.[i] ?? (pGage + 0.1013);
      
      const at_mm2 = results.At_mm2?.[i] || at0_mm2;
      
      // Cálculo robusto de Ab total y Kn con fallback garantizado
      let totalAb_mm2 = results.Ab_total?.[i];
      if (totalAb_mm2 === undefined || isNaN(totalAb_mm2)) {
        totalAb_mm2 = results.grains.reduce((acc, _, gIdx) => acc + (results.grains_Ab?.[gIdx]?.[i] ?? 0), 0);
      }
      
      let knVal = results.Kn?.[i];
      if (knVal === undefined || isNaN(knVal) || knVal === 0) {
        knVal = at_mm2 > 0 ? totalAb_mm2 / at_mm2 : 0;
      }

      const rVal = results.r_burn?.[i] ?? 0;
      const mdotGen_gs = (results.mdot_gen?.[i] ?? 0) * 1000; // Convert to g/s
      const mdotNoz_gs = (results.mdot_noz?.[i] ?? 0) * 1000; // Convert to g/s
      const currentMass_g = (results.mgra_total?.[i] ?? 0) * 1000; // g
      const massPercent = initialMass_kg > 0 ? Math.max(0, Math.min(100, ((results.mgra_total?.[i] ?? 0) / initialMass_kg) * 100)) : 0;
      const totalAb_cm2 = totalAb_mm2 / 100; // mm² to cm²

      const entry: Record<string, any> = {
        time: Number(time.toFixed(4)),
        P0_gage: Number(pGage.toFixed(3)),
        P0_MPa: Number(pAbs.toFixed(3)),
        Kn: Number(knVal.toFixed(1)),
        r_burn: Number(rVal.toFixed(2)),
        mdot_gen: Number(mdotGen_gs.toFixed(2)),
        mdot_noz: Number(mdotNoz_gs.toFixed(2)),
        mass_g: Number(currentMass_g.toFixed(1)),
        mass_percent: Number(massPercent.toFixed(1)),
        Ab_total: Number(totalAb_cm2.toFixed(2)),
        At_mm2: Number(at_mm2.toFixed(2)),
        T0_K: Number(Math.max(0, results.T0_K?.[i] ?? 0).toFixed(1)),
      };

      // Incluir áreas de cada grano individual
      results.grains.forEach((_, gIdx) => {
        entry[`g${gIdx}_Abc`] = Number(((results.grains_Abc?.[gIdx]?.[i] ?? 0) / 100).toFixed(2));
        entry[`g${gIdx}_Abe`] = Number(((results.grains_Abe?.[gIdx]?.[i] ?? 0) / 100).toFixed(2));
        entry[`g${gIdx}_Abs`] = Number(((results.grains_Abs?.[gIdx]?.[i] ?? 0) / 100).toFixed(2));
        entry[`g${gIdx}_Ab`] = Number(((results.grains_Ab?.[gIdx]?.[i] ?? 0) / 100).toFixed(2));
      });

      return entry;
    });
  }, [results, nozzle]);

  // ── Curva teórica de Saint-Robert / Vieille (r vs P) ─────────────────────────
  const saintRobertCurveData = useMemo(() => {
    const pType = results.propellantType || 1;
    const pMax = Math.max(7, Math.ceil(results.summary.Pmax_MPa * 1.25));
    const points: Array<{ pressure: number; r: number }> = [];
    
    for (let p = 0.1; p <= pMax; p += 0.2) {
      const { a, n } = getBurnRate(p, pType, results.customPropellants || customPropellants);
      const r = a * Math.pow(p, n);
      points.push({
        pressure: Number(p.toFixed(2)),
        r: Number(r.toFixed(2))
      });
    }
    return points;
  }, [results, customPropellants]);

  // ── Diagnóstico y clasificación de perfiles ─────────────────────────────────
  const knAnalysis = useMemo(() => {
    const knMax = results.summary.Kn_max ?? 0;
    const knAvg = results.summary.Kn_avg ?? 0;
    const knInit = results.summary.Kn_initial ?? 0;
    const knFinal = results.summary.Kn_final ?? 0;

    let regimeBadge = {
      label: t.kn_regime_optimal,
      color: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
      icon: CheckCircle2
    };

    if (knAvg < 150) {
      regimeBadge = {
        label: t.kn_regime_chuffing,
        color: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
        icon: AlertTriangle
      };
    } else if (knMax > 450) {
      regimeBadge = {
        label: t.kn_regime_critical,
        color: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30',
        icon: AlertTriangle
      };
    }

    return { knMax, knAvg, knInit, knFinal, regimeBadge };
  }, [results, t]);

  const burnRateAnalysis = useMemo(() => {
    const rMax = results.summary.r_max ?? 0;
    const rAvg = results.summary.r_avg ?? 0;
    const rInit = results.summary.r_initial ?? 0;
    
    const { a, n } = getBurnRate(Math.max(0.5, results.summary.Pmed_MPa || 3), results.propellantType || 1, results.customPropellants || customPropellants);

    // Determinar si es progresivo, regresivo o neutro
    let profileType = {
      label: t.neutral_burning,
      color: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
      icon: Minus
    };

    const delta = rMax - rInit;
    if (delta > 1.2) {
      profileType = {
        label: t.progressive_burning,
        color: 'bg-primary/12 text-primary border-primary/30',
        icon: TrendingUp
      };
    } else if (delta < -1.2) {
      profileType = {
        label: t.regressive_burning,
        color: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
        icon: TrendingDown
      };
    }

    const activePropellant = getPropellantData(results.propellantType || 1, results.customPropellants || customPropellants);

    return { rMax, rAvg, rInit, a, n, profileType, activePropellant };
  }, [results, t, customPropellants]);

  const massFlowAnalysis = useMemo(() => {
    const mdotMax_gs = (results.summary.mdot_max ?? 0) * 1000;
    const mdotAvg_gs = (results.summary.mdot_avg ?? 0) * 1000;
    const initialMass_g = results.summary.initial_mass_g ?? (results.mgra_total?.[0] || 0) * 1000;
    const finalMass_g =
      results.mgra_total && results.mgra_total.length > 0
        ? Math.max(0, (results.mgra_total[results.mgra_total.length - 1] || 0) * 1000)
        : 0;
    const consumedPct =
      initialMass_g > 1e-6
        ? Math.min(100, Math.max(0, ((initialMass_g - finalMass_g) / initialMass_g) * 100))
        : 0;

    return { mdotMax_gs, mdotAvg_gs, initialMass_g, consumedPct };
  }, [results]);

  const tempAnalysis = useMemo(() => {
    const t0Arr = results.T0_K || [];
    const activeVals = t0Arr.filter((v, idx) => (results.mgra_total?.[idx] ?? 0) > 0 || v > 350);
    const t0Max = results.summary.T0_max_K ?? (t0Arr.length > 0 ? Math.max(...t0Arr) : 0);
    const t0Avg =
      results.summary.T0_avg_K ??
      (activeVals.length > 0 ? activeVals.reduce((s, v) => s + v, 0) / activeVals.length : 0);
    const t0Init = t0Arr.length > 0 ? t0Arr[0] : 0;
    const t0Final = t0Arr.length > 0 ? t0Arr[t0Arr.length - 1] : 0;
    const t0Nominal = results.summary.T0_nominal_K ?? 0;
    const t0EndBurn = results.summary.T0_end_burn_K ?? t0Avg;
    const isVariable = results.effectiveTemperatureMode === 'variable';
    const isFallback =
      results.temperatureMode === 'variable' && results.effectiveTemperatureMode !== 'variable';
    return { t0Max, t0Avg, t0Init, t0Final, t0Nominal, t0EndBurn, isVariable, isFallback };
  }, [results]);

  return (
    <div id="detailed-analysis-container" className="flex flex-col h-full w-full gap-3 pb-8">
      {/* ── Sub-navigation Switcher Header ── */}
      <div id="detailed-subtabs-nav" data-tour="analysis-subtabs-nav" className="flex flex-wrap items-center justify-between gap-2 p-1.5 rounded-lg bg-card border border-border shrink-0">
        <div className="flex flex-wrap items-center gap-1">
          <button
            id="subtab-btn-areas"
            data-tour="subtab-btn-areas"
            onClick={() => setActiveSubTab('areas')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'areas'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <Layers size={14} />
            <span>{t.subtab_areas}</span>
          </button>

          <button
            id="subtab-btn-kn"
            data-tour="subtab-btn-kn"
            onClick={() => setActiveSubTab('kn')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'kn'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <Activity size={14} />
            <span>{t.subtab_kn}</span>
          </button>

          <button
            id="subtab-btn-burnrate"
            data-tour="subtab-btn-burnrate"
            onClick={() => setActiveSubTab('burn_rate')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'burn_rate'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <Flame size={14} />
            <span>{t.subtab_burn_rate}</span>
          </button>

          <button
            id="subtab-btn-massflow"
            data-tour="subtab-btn-massflow"
            onClick={() => setActiveSubTab('mass_flow')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'mass_flow'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <Weight size={14} />
            <span>{t.subtab_mass_flow}</span>
          </button>

          <button
            id="subtab-btn-temperature"
            data-tour="subtab-btn-temperature"
            onClick={() => setActiveSubTab('temperature')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
              activeSubTab === 'temperature'
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
            }`}
          >
            <Thermometer size={14} />
            <span>{t.subtab_temperature || 'Chamber Temp (T0)'}</span>
          </button>
        </div>

        <button
          id="theory-info-toggle-btn"
          data-tour="analysis-theory-btn"
          onClick={() => setShowTheoryInfo(!showTheoryInfo)}
          className={`flex items-center gap-1.5 px-3 py-1 text-[11px] font-mono rounded-md border transition-colors cursor-pointer ${
            showTheoryInfo
              ? 'bg-primary/15 text-primary border-primary/40'
              : 'bg-background text-muted-foreground border-border hover:text-foreground hover:bg-muted/50'
          }`}
        >
          <Info size={14} />
          <span>{t.more_info}</span>
        </button>
      </div>

      {/* ── Optional Theoretical Explanation Box ── */}
      {showTheoryInfo && (
        <div id="theory-info-banner" className="p-3.5 rounded-lg bg-card-header text-foreground text-xs leading-relaxed border border-border">
          <div className="flex items-center gap-2 font-semibold text-primary mb-1 text-sm">
            <Sparkles size={15} />
            <span>
              {activeSubTab === 'areas' && t.areas_title}
              {activeSubTab === 'kn' && t.kn_title}
              {activeSubTab === 'burn_rate' && t.burn_rate_title}
              {activeSubTab === 'mass_flow' && t.mass_flow_title}
              {activeSubTab === 'temperature' && (t.temp_title || 'Combustion Chamber Gas Temperature (T0)')}
            </span>
          </div>
          <p className="text-muted-foreground font-sans text-[12px] leading-relaxed">
            {activeSubTab === 'areas' && t.areas_desc}
            {activeSubTab === 'kn' && t.kn_desc}
            {activeSubTab === 'burn_rate' && t.burn_rate_desc}
            {activeSubTab === 'mass_flow' && t.mass_flow_desc}
            {activeSubTab === 'temperature' && (t.temp_desc || 'Stagnation gas temperature T0 inside the combustion chamber throughout burn and tail-off.')}
          </p>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SUB-TAB 1: BURNING AREAS (Ab)
      ────────────────────────────────────────────────────────────────────────── */}
      {activeSubTab === 'areas' && (
        <div id="subtab-content-areas" className="flex flex-col gap-4">
          {/* Controls: Grain selector filter */}
          <div className="flex items-center justify-between gap-3 bg-card p-2 px-3 rounded-lg border border-border">
            <span className="text-xs font-mono font-semibold text-muted-foreground uppercase tracking-wider">{t.grain_selector}:</span>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => setSelectedGrainIdx('all')}
                className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors cursor-pointer ${
                  selectedGrainIdx === 'all'
                    ? 'bg-primary text-primary-foreground border-primary font-semibold'
                    : 'bg-background text-muted-foreground border-border hover:text-foreground'
                }`}
              >
                {t.all_grains_sum}
              </button>
              {results.grains.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedGrainIdx(idx)}
                  className={`px-2.5 py-1 text-xs font-mono rounded-md border transition-colors cursor-pointer ${
                    selectedGrainIdx === idx
                      ? 'bg-primary text-primary-foreground border-primary font-semibold'
                      : 'bg-background text-muted-foreground border-border hover:text-foreground'
                  }`}
                >
                  {t.grains} {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Cards for Area Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Total Combined Area Chart */}
            {(selectedGrainIdx === 'all' || results.grains.length === 1) && (
              <div className="flex flex-col bg-card rounded-lg border border-border overflow-hidden min-h-[420px]">
                <div className="py-2 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers size={15} className="text-primary" />
                    <span className="text-xs font-mono font-semibold uppercase tracking-wider text-card-header-foreground">
                      {t.total_area} ({t.all_grains_sum})
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-muted-foreground">cm² vs Time</span>
                </div>
                <div className="p-2 pt-4 h-[380px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={timeSeriesData} margin={{ top: 15, right: 30, left: 20, bottom: 30 }}>
                      <defs>
                        <linearGradient id="areaGradientTotal" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor={chartPrimaryColor} stopOpacity={0.35}/>
                          <stop offset="95%" stopColor={chartPrimaryColor} stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                      <XAxis 
                        dataKey="time" 
                        type="number" 
                        domain={[0, 'dataMax']}
                        tickFormatter={(v) => Number(v).toFixed(2)}
                        tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                        height={40}
                      >
                        <ChartLabel value={t.axis_time} position="insideBottom" offset={-10} className="fill-muted-foreground font-mono text-[11px]" />
                      </XAxis>
                      <YAxis 
                        tickFormatter={(v) => Number(v).toFixed(0)}
                        tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                        width={55}
                      >
                        <ChartLabel value={t.axis_area} angle={-90} position="insideLeft" offset={10} className="fill-muted-foreground font-mono text-[11px]" />
                      </YAxis>
                      <Tooltip 
                        formatter={(val: any) => [`${val} cm²`, t.total_area]}
                        labelFormatter={(lbl) => `T+ ${Number(lbl).toFixed(3)}s`}
                        contentStyle={tooltipStyle}
                      />
                      <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingBottom: '8px' }} />
                      <Area isAnimationActive={false} type="monotone" dataKey="Ab_total" stroke={chartPrimaryColor} strokeWidth={2.2} fillOpacity={1} fill="url(#areaGradientTotal)" name={t.total_area} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            {/* Individual Grain Area Breakdown */}
            {results.grains.map((g, idx) => {
              if (selectedGrainIdx !== 'all' && selectedGrainIdx !== idx) return null;
              return (
                <div key={g.id || idx} className="flex flex-col bg-card rounded-lg border border-border overflow-hidden min-h-[420px]">
                  <div className="py-2 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers size={15} className="text-primary" />
                      <span className="text-xs font-mono font-semibold uppercase tracking-wider text-card-header-foreground">
                        {t.grains} {idx + 1} · {getGrainShapeLabel(g.shape, t)}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-muted-foreground">cm² vs Time</span>
                  </div>
                  <div className="p-2 pt-4 h-[380px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={timeSeriesData} margin={{ top: 15, right: 30, left: 20, bottom: 30 }}>
                        <CartesianGrid strokeDasharray="2 4" stroke="currentColor" className="text-border" vertical={false} />
                        <XAxis 
                          dataKey="time" 
                          type="number" 
                          domain={[0, 'dataMax']}
                          tickFormatter={(v) => Number(v).toFixed(2)}
                          tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'currentColor' }}
                          className="text-muted-foreground"
                          height={40}
                        >
                          <ChartLabel value={t.axis_time} position="insideBottom" offset={-10} className="fill-muted-foreground font-mono text-[11px]" />
                        </XAxis>
                        <YAxis 
                          tickFormatter={(v) => Number(v).toFixed(0)}
                          tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'currentColor' }}
                          className="text-muted-foreground"
                          width={55}
                        >
                          <ChartLabel value={t.axis_area} angle={-90} position="insideLeft" offset={10} className="fill-muted-foreground font-mono text-[11px]" />
                        </YAxis>
                        <Tooltip 
                          formatter={(val: any, name: any) => [`${val} cm²`, name]}
                          labelFormatter={(lbl) => `T+ ${Number(lbl).toFixed(3)}s`}
                          contentStyle={tooltipStyle}
                        />
                        <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingBottom: '8px' }} />
                        {g.ci === 1 && g.shape !== 3 && (
                          <Line isAnimationActive={false} type="monotone" dataKey={`g${idx}_Abc`} stroke="#ef4444" strokeWidth={2} dot={false} name={t.internal} />
                        )}
                        {g.ei === 1 && (
                          <Line isAnimationActive={false} type="monotone" dataKey={`g${idx}_Abe`} stroke="#3b82f6" strokeWidth={2} dot={false} name={t.ends} />
                        )}
                        {g.osi === 1 && (
                          <Line isAnimationActive={false} type="monotone" dataKey={`g${idx}_Abs`} stroke="#eab308" strokeWidth={2} dot={false} name={t.external} />
                        )}
                        <Line isAnimationActive={false} type="monotone" dataKey={`g${idx}_Ab`} stroke="#10b981" strokeWidth={2.5} strokeDasharray="3 3" dot={false} name={t.total_area} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SUB-TAB 2: Kn (KNUDSEN) & PRESSURE REGIME
      ────────────────────────────────────────────────────────────────────────── */}
      {activeSubTab === 'kn' && (
        <div id="subtab-content-kn" className="flex flex-col gap-4">
          {/* KPI Metric Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.kn_initial}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-primary">{knAnalysis.knInit.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">Ab/At</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.kn_max}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-foreground">{knAnalysis.knMax.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">Ab/At</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.kn_avg}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-foreground">{knAnalysis.knAvg.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">Ab/At</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col justify-between">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.burn_regime_type}</span>
              <div className={`mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold font-mono border ${knAnalysis.regimeBadge.color}`}>
                <knAnalysis.regimeBadge.icon size={14} />
                <span>{knAnalysis.regimeBadge.label}</span>
              </div>
            </div>
          </div>

          {/* Main Kn(t) and Pressure vs Time Synchronized Dual Chart */}
          <div className="flex flex-col bg-card rounded-lg border border-border overflow-hidden min-h-[460px]">
            <div className="py-2 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Gauge size={15} className="text-primary" />
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-card-header-foreground">
                  {t.kn_vs_time} & {t.pressure_vs_time}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] font-mono text-muted-foreground">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-1 rounded-xs" style={{ backgroundColor: chartPrimaryColor }}></span> Kn</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-1 rounded-xs" style={{ backgroundColor: chartPressureColor }}></span> P0 (MPa)</span>
              </div>
            </div>
            <div className="p-2 pt-4 h-[440px] w-full min-h-[440px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeriesData} margin={{ top: 20, right: 45, left: 20, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />

                  <XAxis 
                    dataKey="time" 
                    type="number" 
                    domain={[0, 'dataMax']}
                    tickFormatter={(v) => Number(v).toFixed(2)}
                    tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                    height={40}
                  >
                    <ChartLabel value={t.axis_time} position="insideBottom" offset={-10} className="fill-muted-foreground font-mono text-[11px]" />
                  </XAxis>
                  
                  {/* Left Y Axis: Kn */}
                  <YAxis 
                    yAxisId="left"
                    domain={[0, (dataMax: number) => Math.max(250, Math.ceil(dataMax * 1.15))]}
                    tickFormatter={(v) => Number(v).toFixed(0)}
                    tick={{ fontSize: 11, fontFamily: 'monospace', fill: chartPrimaryColor }}
                    width={55}
                  >
                    <ChartLabel value="Kn (Ab/At)" angle={-90} position="insideLeft" offset={10} fill={chartPrimaryColor} style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: 600, textAnchor: 'middle' }} />
                  </YAxis>

                  {/* Right Y Axis: Chamber Pressure P0 */}
                  <YAxis 
                    yAxisId="right"
                    orientation="right"
                    domain={[0, (dataMax: number) => Math.max(1, Number((dataMax * 1.2).toFixed(1)))]}
                    tickFormatter={(v) => Number(v).toFixed(1)}
                    tick={{ fontSize: 11, fontFamily: 'monospace', fill: chartPressureColor }}
                    width={55}
                  >
                    <ChartLabel value="P0 (MPa)" angle={90} position="insideRight" offset={10} fill={chartPressureColor} style={{ fontSize: '11px', fontFamily: 'monospace', fontWeight: 600, textAnchor: 'middle' }} />
                  </YAxis>

                  <Tooltip 
                    formatter={(val: any, name: any) => {
                      if (name === t.kn_legend_kn || name === 'Kn' || String(name).includes('Kn')) return [`${val} Ab/At`, t.kn_legend_kn];
                      return [`${val} MPa`, t.kn_legend_p];
                    }}
                    labelFormatter={(lbl) => `T+ ${Number(lbl).toFixed(3)}s`}
                    contentStyle={tooltipStyle}
                  />
                  
                  <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingBottom: '8px' }} />
                  
                  <Line isAnimationActive={false} yAxisId="left" type="monotone" dataKey="Kn" stroke={chartPrimaryColor} strokeWidth={2.2} dot={false} name={t.kn_legend_kn} />
                  <Line isAnimationActive={false} yAxisId="right" type="monotone" dataKey="P0_MPa" stroke={chartPressureColor} strokeWidth={2.2} dot={false} name={t.kn_legend_p} />
                  
                  {/* Reference Critical Line for Chuffing */}
                  <ReferenceLine yAxisId="left" y={150} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={1.5} label={{ value: 'Chuffing (150)', position: 'insideTopLeft', fill: '#f59e0b', fontSize: 10, fontFamily: 'monospace' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SUB-TAB 3: BURN RATE (r) & SAINT-ROBERT / VIEILLE'S LAW
      ────────────────────────────────────────────────────────────────────────── */}
      {activeSubTab === 'burn_rate' && (
        <div id="subtab-content-burnrate" className="flex flex-col gap-4">
          {/* KPI Metric Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.r_initial}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-amber-500">{burnRateAnalysis.rInit.toFixed(2)}</span>
                <span className="text-[10px] text-muted-foreground">{t.r_unit}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.r_max}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-foreground">{burnRateAnalysis.rMax.toFixed(2)}</span>
                <span className="text-[10px] text-muted-foreground">{t.r_unit}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.r_avg}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-foreground">{burnRateAnalysis.rAvg.toFixed(2)}</span>
                <span className="text-[10px] text-muted-foreground">{t.r_unit}</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col justify-between">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.burn_regime_type}</span>
              <div className={`mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold font-mono border ${burnRateAnalysis.profileType.color}`}>
                <burnRateAnalysis.profileType.icon size={14} />
                <span>{burnRateAnalysis.profileType.label}</span>
              </div>
            </div>
          </div>

          {/* Grid of 2 Charts: Burn Rate r(t) vs Time AND Saint-Robert Characteristic Law Curve r(P) */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Chart 1: r(t) vs Time */}
            <div className="flex flex-col bg-card rounded-lg border border-border overflow-hidden min-h-[420px]">
              <div className="py-2 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame size={15} className="text-amber-500" />
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-card-header-foreground">
                    {t.burn_rate_vs_time}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">mm/s vs Time</span>
              </div>
              <div className="p-2 pt-4 h-[380px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timeSeriesData} margin={{ top: 15, right: 30, left: 20, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                    <XAxis 
                      dataKey="time" 
                      type="number" 
                      domain={[0, 'dataMax']}
                      tickFormatter={(v) => Number(v).toFixed(2)}
                      tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                      height={40}
                    >
                      <ChartLabel value={t.axis_time} position="insideBottom" offset={-10} className="fill-muted-foreground font-mono text-[11px]" />
                    </XAxis>
                    <YAxis 
                      domain={[0, 'auto']}
                      tickFormatter={(v) => Number(v).toFixed(1)}
                      tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                      width={55}
                    >
                      <ChartLabel value="r (mm/s)" angle={-90} position="insideLeft" offset={10} className="fill-muted-foreground font-mono text-[11px]" />
                    </YAxis>
                    <Tooltip 
                      formatter={(val: any) => [`${val} mm/s`, t.subtab_burn_rate]}
                      labelFormatter={(lbl) => `T+ ${Number(lbl).toFixed(3)}s`}
                      contentStyle={tooltipStyle}
                    />
                    <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingBottom: '8px' }} />
                    <Line isAnimationActive={false} type="monotone" dataKey="r_burn" stroke="#f59e0b" strokeWidth={2.2} dot={false} name="r (mm/s)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Saint-Robert's Law Curve: r(P) = a * P^n */}
            <div className="flex flex-col bg-card rounded-lg border border-border overflow-hidden min-h-[420px]">
              <div className="py-2 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp size={15} className="text-amber-500" />
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-card-header-foreground">
                    {t.burn_rate_law_curve}
                  </span>
                </div>
                <span className="text-[11px] font-mono tabular-nums text-muted-foreground">
                  a={burnRateAnalysis.a.toFixed(3)}, n={burnRateAnalysis.n.toFixed(3)}
                </span>
              </div>
              <div className="p-2 pt-4 h-[380px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={saintRobertCurveData} margin={{ top: 15, right: 30, left: 20, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                    <XAxis 
                      dataKey="pressure" 
                      type="number" 
                      domain={[0, 'dataMax']}
                      tickFormatter={(v) => Number(v).toFixed(1)}
                      tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                      height={40}
                    >
                      <ChartLabel value="Chamber Pressure P0 (MPa)" position="insideBottom" offset={-10} className="fill-muted-foreground font-mono text-[11px]" />
                    </XAxis>
                    <YAxis 
                      domain={[0, 'auto']}
                      tickFormatter={(v) => Number(v).toFixed(1)}
                      tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                      width={55}
                    >
                      <ChartLabel value="Burn Rate r (mm/s)" angle={-90} position="insideLeft" offset={10} className="fill-muted-foreground font-mono text-[11px]" />
                    </YAxis>
                    <Tooltip 
                      formatter={(val: any) => [`${val} mm/s`, "r (Saint-Robert)"]}
                      labelFormatter={(lbl) => `P: ${Number(lbl).toFixed(2)} MPa`}
                      contentStyle={tooltipStyle}
                    />
                    <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingBottom: '8px' }} />
                    <Line isAnimationActive={false} type="monotone" dataKey="r" stroke={chartSecondaryColor} strokeWidth={2.2} dot={false} name="r = a · P^n" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Table of Burn Rate vs Pressure Ranges for the simulated propellant */}
          {burnRateAnalysis.activePropellant && (
            <div className="p-4 rounded-lg bg-card border border-border space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame size={16} className="text-amber-500" />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                    {lang === 'es' ? 'Tabla de Tasa de Quemado del Propulsor Seleccionado' : 'Selected Propellant Burn Rate Table'}: {burnRateAnalysis.activePropellant.name}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">
                  r = a · Pⁿ [mm/s] (P en MPa)
                </span>
              </div>

              <div className="rounded-lg border border-border overflow-hidden bg-background">
                <table className="w-full text-xs font-mono">
                  <thead>
                    <tr className="bg-muted/40 border-b border-border text-[11px] text-muted-foreground font-semibold">
                      <th className="py-2 px-3 text-left">{lang === 'es' ? 'Rango de Presión P [MPa]' : 'Pressure Range P [MPa]'}</th>
                      <th className="py-2 px-3 text-right">{lang === 'es' ? 'Coeficiente a' : 'Coefficient a'}</th>
                      <th className="py-2 px-3 text-right">{lang === 'es' ? 'Exponente n' : 'Exponent n'}</th>
                      <th className="py-2 px-3 text-right">{lang === 'es' ? 'Tasa a Pmed (mm/s)' : 'Rate at Pavg (mm/s)'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(burnRateAnalysis.activePropellant.pressureRanges && burnRateAnalysis.activePropellant.pressureRanges.length > 0) ? (
                      burnRateAnalysis.activePropellant.pressureRanges.map((range, rIdx) => {
                        const pSample = Math.max(0.5, results.summary.Pmed_MPa || 3.0);
                        const isInRange = pSample >= range.pMin && pSample <= range.pMax;
                        const rAtPmed = (range.a * Math.pow(pSample, range.n)).toFixed(2);
                        return (
                          <tr key={rIdx} className={`hover:bg-muted/30 transition-colors ${isInRange ? 'bg-amber-500/10 font-bold' : ''}`}>
                            <td className="py-1.5 px-3 text-foreground font-medium">
                              {range.pMin.toFixed(3)} – {range.pMax >= 90 ? '∞' : range.pMax.toFixed(3)} MPa
                              {isInRange && <span className="ml-2 text-[10px] text-amber-500 font-bold uppercase">{lang === 'es' ? '(Régimen Actual)' : '(Current Regime)'}</span>}
                            </td>
                            <td className="py-1.5 px-3 text-right text-primary font-bold">{range.a.toFixed(4).replace(/\.?0+$/, '')}</td>
                            <td className="py-1.5 px-3 text-right text-amber-500 font-bold">{range.n.toFixed(3)}</td>
                            <td className="py-1.5 px-3 text-right text-foreground">{rAtPmed} mm/s</td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr className="hover:bg-muted/30 transition-colors bg-amber-500/10 font-bold">
                        <td className="py-1.5 px-3 text-foreground font-medium">0.101 – ∞ MPa</td>
                        <td className="py-1.5 px-3 text-right text-primary font-bold">{burnRateAnalysis.activePropellant.a}</td>
                        <td className="py-1.5 px-3 text-right text-amber-500 font-bold">{burnRateAnalysis.activePropellant.n}</td>
                        <td className="py-1.5 px-3 text-right text-foreground">
                          {(burnRateAnalysis.activePropellant.a * Math.pow(Math.max(0.5, results.summary.Pmed_MPa || 3), burnRateAnalysis.activePropellant.n)).toFixed(2)} mm/s
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SUB-TAB 4: MASS FLOW (ṁ) & PROPELLANT CONSUMPTION
      ────────────────────────────────────────────────────────────────────────── */}
      {activeSubTab === 'mass_flow' && (
        <div id="subtab-content-massflow" className="flex flex-col gap-4">
          {/* KPI Metric Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.initial_propellant_mass}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-primary">{massFlowAnalysis.initialMass_g.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">g</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.mdot_max}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-foreground">{massFlowAnalysis.mdotMax_gs.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">g/s</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.mdot_avg}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-foreground">{massFlowAnalysis.mdotAvg_gs.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">g/s</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.consumed_mass}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  {massFlowAnalysis.consumedPct.toFixed(1)}
                </span>
                <span className="text-[10px] text-muted-foreground">%</span>
              </div>
            </div>
          </div>

          {/* Grid of 2 Charts: Dual Mass Flow (ṁ_gen vs ṁ_noz) and Propellant Consumption (%) */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Chart 1: Dual Mass Flow (ṁ_gen vs ṁ_noz) */}
            <div className="flex flex-col bg-card rounded-lg border border-border overflow-hidden min-h-[420px]">
              <div className="py-2 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Weight size={15} className="text-primary" />
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-card-header-foreground">
                    {t.mass_flow_vs_time}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">g/s vs Time</span>
              </div>
              <div className="p-2 pt-4 h-[380px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={timeSeriesData} margin={{ top: 15, right: 30, left: 20, bottom: 30 }}>
                    <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                    <XAxis 
                      dataKey="time" 
                      type="number" 
                      domain={[0, 'dataMax']}
                      tickFormatter={(v) => Number(v).toFixed(2)}
                      tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                      height={40}
                    >
                      <ChartLabel value={t.axis_time} position="insideBottom" offset={-10} className="fill-muted-foreground font-mono text-[11px]" />
                    </XAxis>
                    <YAxis 
                      domain={[0, 'auto']}
                      tickFormatter={(v) => Number(v).toFixed(0)}
                      tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                      width={55}
                    >
                      <ChartLabel value="ṁ (g/s)" angle={-90} position="insideLeft" offset={10} className="fill-muted-foreground font-mono text-[11px]" />
                    </YAxis>
                    <Tooltip 
                      formatter={(val: any, name: any) => [`${val} g/s`, name]}
                      labelFormatter={(lbl) => `T+ ${Number(lbl).toFixed(3)}s`}
                      contentStyle={tooltipStyle}
                    />
                    <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingBottom: '8px' }} />
                    <Line isAnimationActive={false} type="monotone" dataKey="mdot_gen" stroke={chartPrimaryColor} strokeWidth={2.2} dot={false} name={t.mdot_gen} />
                    <Line isAnimationActive={false} type="monotone" dataKey="mdot_noz" stroke={chartSecondaryColor} strokeWidth={2} strokeDasharray="4 4" dot={false} name={t.mdot_noz} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Chart 2: Propellant Mass Consumption vs Time (g & %) */}
            <div className="flex flex-col bg-card rounded-lg border border-border overflow-hidden min-h-[420px]">
              <div className="py-2 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Weight size={15} className="text-primary" />
                  <span className="text-xs font-mono font-semibold uppercase tracking-wider text-card-header-foreground">
                    {t.mass_consumption_vs_time}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted-foreground">g & % vs Time</span>
              </div>
              <div className="p-2 pt-4 h-[380px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeSeriesData} margin={{ top: 15, right: 30, left: 20, bottom: 30 }}>
                    <defs>
                      <linearGradient id="propellantMassGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={chartPrimaryColor} stopOpacity={0.35}/>
                        <stop offset="95%" stopColor={chartPrimaryColor} stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                    <XAxis 
                      dataKey="time" 
                      type="number" 
                      domain={[0, 'dataMax']}
                      tickFormatter={(v) => Number(v).toFixed(2)}
                      tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                      height={40}
                    >
                      <ChartLabel value={t.axis_time} position="insideBottom" offset={-10} className="fill-muted-foreground font-mono text-[11px]" />
                    </XAxis>
                    <YAxis 
                      domain={[0, 'auto']}
                      tickFormatter={(v) => Number(v).toFixed(0)}
                      tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                      width={55}
                    >
                      <ChartLabel value="Masa (g)" angle={-90} position="insideLeft" offset={10} className="fill-muted-foreground font-mono text-[11px]" />
                    </YAxis>
                    <Tooltip 
                      formatter={(val: any, name: any) => [name === t.mass_percentage ? `${val}%` : `${val} g`, name]}
                      labelFormatter={(lbl) => `T+ ${Number(lbl).toFixed(3)}s`}
                      contentStyle={tooltipStyle}
                    />
                    <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingBottom: '8px' }} />
                    <Area isAnimationActive={false} type="monotone" dataKey="mass_g" stroke={chartPrimaryColor} strokeWidth={2.2} fillOpacity={1} fill="url(#propellantMassGrad)" name={t.remaining_mass} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          SUB-TAB 5: CHAMBER GAS TEMPERATURE (T0)
      ────────────────────────────────────────────────────────────────────────── */}
      {activeSubTab === 'temperature' && (
        <div id="subtab-content-temperature" className="flex flex-col gap-4">
          {/* Active Temperature Model Status Banner */}
          <div
            className={`px-3.5 py-2.5 rounded-lg border text-xs font-mono flex flex-wrap items-center justify-between gap-2 ${
              tempAnalysis.isFallback
                ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                : tempAnalysis.isVariable
                  ? 'border-orange-500/45 bg-orange-500/10 text-orange-700 dark:text-orange-300'
                  : 'border-border bg-card text-muted-foreground'
            }`}
          >
            <span>
              {tempAnalysis.isFallback
                ? `▲ ${(t.temp_fallback_banner || 'Classic constant T₀ used (missing composition: {props})').replace(
                    '{props}',
                    (results.missingThermoPropellants || []).join(', ') || 'propellant'
                  )}`
                : tempAnalysis.isVariable
                  ? `● ${t.temp_mode_variable_label || 'Variable T₀(t) — Coupled Open-Chamber Energy Balance + Kirchhoff'}`
                  : `${t.temp_mode_constant_label || 'Classic Constant-T₀ Model'} (${tempAnalysis.t0Nominal > 0 ? `${tempAnalysis.t0Nominal.toFixed(1)} K` : `${tempAnalysis.t0Avg.toFixed(1)} K`})`}
            </span>
            {tempAnalysis.t0Nominal > 0 && (
              <span className="tabular-nums">
                {t.temp_nominal_ref || 'Classic Ref'}: <strong>{tempAnalysis.t0Nominal.toFixed(1)} K</strong>
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">T0 (t = 0)</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-primary">{tempAnalysis.t0Init.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">K</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground mt-0.5">
                {(tempAnalysis.t0Init - 273.15).toFixed(1)} °C
              </span>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.max_temp || 'Max Temp (T0)'}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-orange-500">{tempAnalysis.t0Max.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">K</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground mt-0.5">
                {(tempAnalysis.t0Max - 273.15).toFixed(1)} °C
              </span>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.avg_temp || 'Avg Temp (T0)'}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-foreground">{tempAnalysis.t0Avg.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">K</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground mt-0.5">
                {(tempAnalysis.t0Avg - 273.15).toFixed(1)} °C
              </span>
            </div>

            <div className="p-3 rounded-lg bg-card border border-border flex flex-col">
              <span className="text-[11px] font-mono text-muted-foreground uppercase">{t.temp_end_burn || 'Burnout T0'}</span>
              <div className="flex items-baseline gap-1 mt-1 font-mono tabular-nums">
                <span className="text-xl font-bold text-foreground">{tempAnalysis.t0EndBurn.toFixed(1)}</span>
                <span className="text-[10px] text-muted-foreground">K</span>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground mt-0.5">
                {(tempAnalysis.t0EndBurn - 273.15).toFixed(1)} °C
              </span>
            </div>
          </div>

          <div className="flex flex-col bg-card rounded-lg border border-border overflow-hidden min-h-[440px]">
            <div className="py-2 px-3.5 bg-card-header text-card-header-foreground border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Thermometer size={15} className="text-orange-500" />
                <span className="text-xs font-mono font-semibold uppercase tracking-wider text-card-header-foreground">
                  {t.temp_vs_time || 'Chamber Temp (T0) vs Time'}
                </span>
              </div>
              <span className="text-[11px] font-mono text-muted-foreground">K vs Time</span>
            </div>
            <div className="p-2 pt-4 h-[410px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timeSeriesData} margin={{ top: 15, right: 35, left: 25, bottom: 30 }}>
                  <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="time"
                    type="number"
                    domain={[0, 'dataMax']}
                    tickFormatter={(v) => Number(v).toFixed(2)}
                    tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                    height={40}
                  >
                    <ChartLabel value={t.axis_time} position="insideBottom" offset={-10} className="fill-muted-foreground font-mono text-[11px]" />
                  </XAxis>
                  <YAxis
                    domain={[0, (dataMax: number) => Math.max(400, Math.ceil(Math.max(dataMax, tempAnalysis.t0Nominal) * 1.1))]}
                    tickFormatter={(v) => Number(v).toFixed(0)}
                    tick={{ fontSize: 11, fontFamily: 'monospace', fill: 'var(--muted-foreground)' }}
                    width={60}
                  >
                    <ChartLabel value={t.axis_temp_k || 'Temperature (K)'} angle={-90} position="insideLeft" offset={10} className="fill-muted-foreground font-mono text-[11px]" />
                  </YAxis>
                  <Tooltip
                    formatter={(val: any) => [`${Number(val).toFixed(1)} K (${(Number(val) - 273.15).toFixed(1)} °C)`, 'T0']}
                    labelFormatter={(lbl) => `T+ ${Number(lbl).toFixed(3)}s`}
                    contentStyle={tooltipStyle}
                  />
                  <Legend verticalAlign="top" align="right" wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingBottom: '8px' }} />
                  {tempAnalysis.t0Nominal > 0 && (
                    <ReferenceLine
                      y={tempAnalysis.t0Nominal}
                      stroke="#64748b"
                      strokeDasharray="6 4"
                      strokeWidth={1.5}
                      label={{
                        value: `${t.temp_nominal_ref || 'Classic Ref'}: ${tempAnalysis.t0Nominal.toFixed(0)} K`,
                        position: 'insideTopLeft',
                        fill: '#64748b',
                        fontSize: 10,
                        fontFamily: 'monospace',
                      }}
                    />
                  )}
                  <Line isAnimationActive={false} type="monotone" dataKey="T0_K" stroke="#f97316" strokeWidth={2.2} dot={false} name="T0 (K)" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {results.thermochemistrySummary && results.thermochemistrySummary.length > 0 && (
            <div className="p-4 rounded-lg bg-card border border-border space-y-2.5">
              <div className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">
                {lang === 'es' ? 'Desglose Termoquímico por Grano' : 'Per-Grain Thermochemical Coverage'}
              </div>
              <div className="rounded-lg border border-border overflow-x-auto bg-background">
                <table className="w-full text-xs font-mono tabular-nums">
                  <thead>
                    <tr className="bg-muted/40 border-b border-border text-[11px] text-muted-foreground font-semibold">
                      <th className="py-2 px-3 text-left">{lang === 'es' ? 'Grano' : 'Grain'}</th>
                      <th className="py-2 px-3 text-left">{t.propellant || 'Propellant'}</th>
                      <th className="py-2 px-3 text-left">{lang === 'es' ? 'Fuente / Composición' : 'Source / Composition'}</th>
                      <th className="py-2 px-3 text-right">ΔH°r [MJ/kg]</th>
                      <th className="py-2 px-3 text-right">ΔCp [J/kg·K]</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {results.thermochemistrySummary.map((item) => (
                      <tr key={item.grainIndex}>
                        <td className="py-1.5 px-3 font-semibold">#{item.grainIndex}</td>
                        <td className="py-1.5 px-3">{item.propellantName}</td>
                        <td className="py-1.5 px-3 text-muted-foreground">{item.source}</td>
                        <td className="py-1.5 px-3 text-right">
                          {item.deltaHRefJKg !== undefined ? (item.deltaHRefJKg / 1e6).toFixed(3) : '—'}
                        </td>
                        <td className="py-1.5 px-3 text-right">
                          {item.deltaCpRefJKgK !== undefined ? item.deltaCpRefJKgK.toFixed(1) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
