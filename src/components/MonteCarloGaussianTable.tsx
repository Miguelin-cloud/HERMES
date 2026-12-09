/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-03
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import React from 'react';
import { GaussianTableRowInput } from '../lib/monteCarloPdfReport';
import { Language } from '../lib/i18n';

interface MonteCarloGaussianTableProps {
  rows: GaussianTableRowInput[];
  lang: Language;
  title?: string;
}

export const MonteCarloGaussianTable: React.FC<MonteCarloGaussianTableProps> = ({
  rows,
  lang,
  title,
}) => {
  const isEs = lang === 'es';
  const isFr = lang === 'fr';
  const isIt = lang === 'it';

  const heading =
    title ||
    (isEs
      ? 'Tabla de Probabilidades Gaussianas (μ ± k·σ) y Cuantiles Empíricos'
      : isFr
        ? 'Tableau des Probabilités Gaussiennes (μ ± k·σ) et Quantiles'
        : isIt
          ? 'Tabella delle Probabilità Gaussiane (μ ± k·σ) e Quantili'
          : 'Gaussian Probability Distribution (μ ± k·σ) & Quantiles');

  const note = isEs
    ? 'Referencia Normal: ±1σ cubre ~68.3%, ±2σ ~95.4% y ±3σ ~99.7% de los casos. P10–P90 indica la banda central empírica del 80%.'
    : isFr
      ? 'Loi Normale : ±1σ couvre ~68.3%, ±2σ ~95.4% et ±3σ ~99.7%. P10–P90 indique la bande centrale empirique de 80%.'
      : isIt
        ? 'Riferimento Normale: ±1σ copre ~68.3%, ±2σ ~95.4% e ±3σ ~99.7%. P10–P90 indica la banda centrale empirica dell’80%.'
        : 'Normal intervals: ±1σ spans ~68.3%, ±2σ ~95.4%, and ±3σ ~99.7%. P10–P90 shows the empirical 80% central band.';

  const colMetric = isEs ? 'Variable' : isFr ? 'Grandeur' : isIt ? 'Grandezza' : 'Variable';
  const colNom = isEs || isIt ? 'Nominal' : isFr ? 'Nominal' : 'Nominal';
  const colMean = isEs || isIt ? 'Media (μ)' : isFr ? 'Moy. (μ)' : 'Mean (μ)';

  return (
    <div className="rounded-md border border-border bg-background/70 overflow-hidden">
      <div className="px-3 py-1.5 bg-muted/40 border-b border-border flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-foreground">{heading}</span>
        <span className="text-[9.5px] text-muted-foreground font-mono">
          ±1σ (68.3%) · ±2σ (95.4%) · ±3σ (99.7%)
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-[10.5px] font-mono tabular-nums border-collapse">
          <thead>
            <tr className="bg-muted/25 border-b border-border text-muted-foreground text-right">
              <th className="text-left py-1.5 px-2.5 font-semibold whitespace-nowrap">{colMetric}</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">{colNom}</th>
              <th className="py-1.5 px-2 font-semibold text-foreground whitespace-nowrap">{colMean}</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">σ</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">-3σ</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">-2σ</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">-1σ</th>
              <th className="py-1.5 px-2 font-semibold text-primary whitespace-nowrap">P50</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">+1σ</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">+2σ</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">+3σ</th>
              <th className="py-1.5 px-2 font-semibold whitespace-nowrap">P10–P90</th>
              <th className="py-1.5 px-2.5 font-semibold whitespace-nowrap">Min / Max</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const mu = r.stats.mean;
              const sd = r.stats.stdDev;
              const d = r.decimals;
              const bandD = Math.min(d, 1);
              const cl = (v: number) => (r.floorZero ? Math.max(0, v) : v);
              return (
                <tr
                  key={r.label}
                  className="border-b border-border/60 last:border-b-0 hover:bg-muted/20 text-right"
                >
                  <td className="text-left py-1.5 px-2.5 font-sans font-semibold text-foreground whitespace-nowrap">
                    {r.label}
                  </td>
                  <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">
                    {r.nominal !== null ? r.nominal.toFixed(d) : '—'}
                  </td>
                  <td className="py-1.5 px-2 font-bold text-foreground whitespace-nowrap">
                    {mu.toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">
                    {sd.toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">
                    {cl(mu - 3 * sd).toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">
                    {cl(mu - 2 * sd).toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 text-foreground/85 whitespace-nowrap">
                    {cl(mu - sd).toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 font-bold text-primary whitespace-nowrap">
                    {r.stats.p50.toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 text-foreground/85 whitespace-nowrap">
                    {(mu + sd).toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">
                    {(mu + 2 * sd).toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">
                    {(mu + 3 * sd).toFixed(d)}
                  </td>
                  <td className="py-1.5 px-2 text-foreground/90 whitespace-nowrap">
                    {r.stats.p10.toFixed(bandD)}–{r.stats.p90.toFixed(bandD)}
                  </td>
                  <td className="py-1.5 px-2.5 text-muted-foreground whitespace-nowrap">
                    {r.stats.min.toFixed(bandD)} / {r.stats.max.toFixed(bandD)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="px-3 py-1 bg-muted/20 border-t border-border/60 text-[9.5px] text-muted-foreground">
        {note}
      </div>
    </div>
  );
};
