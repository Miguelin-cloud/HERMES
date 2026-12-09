/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-03
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import { jsPDF } from 'jspdf';
import { Language } from './i18n';
import {
  ChamberEnvelopePoint,
  ChamberMonteCarloConfig,
  ChamberMonteCarloSummary,
} from './chamberMonteCarlo';
import {
  MonteCarloConfig,
  MonteCarloHistogramBin,
  MonteCarloStatSummary,
  MonteCarloSummary,
} from './monteCarlo';
import {
  LoadedImageAsset,
  PdfChromeLabels,
  createCanvas,
  decorateAllPagesWithChromeAndWatermark,
  drawSectionHeading,
  loadCoheterosLogoAsset,
  sanitizePdfText,
} from './pdfReport';
import { getProjectLegalLabels } from './projectMetadata';

export interface GaussianTableRowInput {
  label: string;
  nominal: number | null;
  stats: MonteCarloStatSummary;
  decimals: number;
  floorZero?: boolean;
}

interface McPdfLabels extends PdfChromeLabels {
  chamberTitle: string;
  flightTitle: string;
  secOverview: string;
  secVars: string;
  secGaussian: string;
  secCurvesChamber: string;
  secHistChamber: string;
  secCurvesFlight: string;
  secHistFlight: string;
  activeWord: string;
  disabledWord: string;
  colVar: string;
  colStatus: string;
  colSigma: string;
  colBasis: string;
  colMetric: string;
  colNom: string;
  colMean: string;
  colStd: string;
  colP50: string;
  colBand: string;
  colMinMax: string;
  gaussianNote: string;
  runsLabel: string;
  elapsedLabel: string;
  cancelledTag: string;
  motorSpecsLabel: string;
  safetyTitleChamber: string;
  safetyTitleFlight: string;
  padmPassLabel: string;
  boltPassLabel: string;
  classConsistLabel: string;
  railPassLabel: string;
  downrangeCovLabel: string;
  pChartTitle: string;
  fChartTitle: string;
  pYLabel: string;
  fYLabel: string;
  xTimeLabel: string;
  trajChartTitle: string;
  trajYLabel: string;
  xyChartTitle: string;
  histPmaxTitle: string;
  histItTitle: string;
  histApogeeTitle: string;
  histCountLabel: string;
  legendRuns: string;
  legendMean: string;
  legendNominal: string;
  legend1Sigma: string;
  legend2Sigma: string;
  legend3Sigma: string;
  legendEnv68: string;
  legendEnv95: string;
  legendEnvMinMax: string;
  legendGaussianFit: string;
  legendPadm: string;
  legendPad: string;
  legend50: string;
  legend90: string;
  downrangeSummaryTitle: string;
}

function getMcPdfLabels(lang: Language): McPdfLabels {
  if (lang === 'es') {
    return {
      reportHeader: 'INFORME DE ANÁLISIS ESTOCÁSTICO MONTE CARLO',
      docControlPrefix: 'REF MC',
      exportedLabel: 'Fecha exportación',
      pageWord: 'Página',
      ofWord: 'de',
      footerDept: 'Departamento de Propulsión COHETEROS',
      disclaimerLine: getProjectLegalLabels('es').pdfDisclaimerLine,
      chamberTitle: 'Análisis Monte Carlo — Cámara de Combustión P0(t) y Empuje F(t)',
      flightTitle: 'Análisis Monte Carlo — Trayectoria de Vuelo, Apogeo y Dispersión',
      secOverview: '1. RESUMEN EJECUTIVO Y PROBABILIDADES DE SEGURIDAD',
      secVars: '2. VARIABLES ESTOCÁSTICAS Y TOLERANCIAS CONFIGURADAS (±1σ)',
      secGaussian: '3. TABLA DE PROBABILIDADES GAUSSIANAS Y CUANTILES',
      secCurvesChamber: '4. ENVOLVENTES DE PRESIÓN P0(t) Y EMPUJE F(t) EN CÁMARA',
      secHistChamber: '5. DISTRIBUCIÓN HISTOGRAMA Y AJUSTE NORMAL (Pmax e It)',
      secCurvesFlight: '4. ENVOLVENTE DE TRAYECTORIA h(t) Y MAPA DE DISPERSIÓN XY',
      secHistFlight: '5. HISTOGRAMA DE APOGEO AGL Y COVARIANZA DE IMPACTO',
      activeWord: 'Activa',
      disabledWord: 'Inactiva',
      colVar: 'Variable estocástica',
      colStatus: 'Estado',
      colSigma: '±1σ aplicado',
      colBasis: 'Justificación técnica y rango de referencia',
      colMetric: 'Variable / Magnitud',
      colNom: 'Nominal',
      colMean: 'Media (μ)',
      colStd: 'σ',
      colP50: 'P50',
      colBand: 'P10–P90',
      colMinMax: 'Min / Max',
      gaussianNote:
        'Intervalos normales teóricos sobre μ±k·σ: ±1σ (~68.3% central), ±2σ (~95.4% central), ±3σ (~99.7% central). P10–P90 representa el 80% central empírico.',
      runsLabel: 'Simulaciones',
      elapsedLabel: 'Tiempo cálculo',
      cancelledTag: '(Interrumpido por usuario)',
      motorSpecsLabel: 'Configuración Motor',
      safetyTitleChamber: 'Probabilidad Estructural y Consistencia',
      safetyTitleFlight: 'Probabilidad de Vuelo Seguro y Dispersión',
      padmPassLabel: 'Pmax <= Padm carcasa',
      boltPassLabel: 'Cierre atornillado seguro',
      classConsistLabel: 'Clase nominal conservada',
      railPassLabel: 'Salida de rampa estable',
      downrangeCovLabel: 'Elipse 1σ / Zona 90%',
      pChartTitle: 'Presión Manométrica en Cámara P0(t) — Dispersión Monte Carlo',
      fChartTitle: 'Empuje Ideal F(t) — Dispersión Monte Carlo',
      pYLabel: 'Presión Manométrica [MPa]',
      fYLabel: 'Empuje [N]',
      xTimeLabel: 'Tiempo [s]',
      trajChartTitle: 'Altitud sobre Rampa h(t) — Envolvente Monte Carlo',
      trajYLabel: 'Altitud AGL [m]',
      xyChartTitle: 'Plano Horizontal XY — Dispersión de Aterrizaje respecto a Rampa (0,0)',
      histPmaxTitle: 'Distribución de Presión Máxima Pmax [MPa]',
      histItTitle: 'Distribución de Impulso Total It [N·s]',
      histApogeeTitle: 'Distribución de Apogeo AGL [m]',
      histCountLabel: 'Frecuencia [simulaciones]',
      legendRuns: 'Simulaciones',
      legendMean: 'Media (μ)',
      legendNominal: 'Nominal',
      legend1Sigma: '±1σ (68%)',
      legend2Sigma: '±2σ (95%)',
      legend3Sigma: '±3σ (99.7%)',
      legendEnv68: '68% (≈±1σ)',
      legendEnv95: '95% (≈±2σ)',
      legendEnvMinMax: 'Min–Max',
      legendGaussianFit: 'Curva Normal N(μ,σ)',
      legendPadm: 'Límite Padm',
      legendPad: 'Rampa (0,0)',
      legend50: 'Zona 50%',
      legend90: 'Zona 90%',
      downrangeSummaryTitle: 'Resumen Estadístico de Dispersión en Suelo (Plano E-N)',
    };
  }
  if (lang === 'fr') {
    return {
      reportHeader: "RAPPORT D'ANALYSE STOCHASTIQUE MONTE CARLO",
      docControlPrefix: 'REF MC',
      exportedLabel: "Date d'exportation",
      pageWord: 'Page',
      ofWord: 'sur',
      footerDept: 'Département de Propulsion COHETEROS',
      disclaimerLine: getProjectLegalLabels('fr').pdfDisclaimerLine,
      chamberTitle: 'Analyse Monte Carlo — Chambre de Combustion P0(t) & Poussée F(t)',
      flightTitle: 'Analyse Monte Carlo — Trajectoire de Vol, Apogée & Dispersion',
      secOverview: '1. SYNTHÈSE EXÉCUTIVE ET PROBABILITÉS DE SÉCURITÉ',
      secVars: '2. VARIABLES STOCHASTIQUES ET TOLÉRANCES (±1σ)',
      secGaussian: '3. TABLEAU DES PROBABILITÉS GAUSSIENNES ET QUANTILES',
      secCurvesChamber: '4. ENVELOPPES DE PRESSION P0(t) ET POUSSÉE F(t)',
      secHistChamber: '5. HISTOGRAMMES ET AJUSTEMENT NORMAL (Pmax & It)',
      secCurvesFlight: '4. ENVELOPPE D’ALTITUDE h(t) ET CARTE DE DISPERSION XY',
      secHistFlight: '5. HISTOGRAMME D’APOGÉE AGL ET COVARIANCE D’IMPACT',
      activeWord: 'Active',
      disabledWord: 'Inactive',
      colVar: 'Variable stochastique',
      colStatus: 'État',
      colSigma: '±1σ appliqué',
      colBasis: 'Justification technique et plage de référence',
      colMetric: 'Grandeur',
      colNom: 'Nominal',
      colMean: 'Moyenne (μ)',
      colStd: 'σ',
      colP50: 'P50',
      colBand: 'P10–P90',
      colMinMax: 'Min / Max',
      gaussianNote:
        'Intervalles gaussiens théoriques μ±k·σ : ±1σ (~68.3%), ±2σ (~95.4%), ±3σ (~99.7%). P10–P90 donne les 80% centraux empiriques.',
      runsLabel: 'Simulations',
      elapsedLabel: 'Durée calcul',
      cancelledTag: '(Interrompu)',
      motorSpecsLabel: 'Configuration Moteur',
      safetyTitleChamber: 'Fiabilité Structurelle & Classe',
      safetyTitleFlight: 'Sécurité Rampe & Dispersion',
      padmPassLabel: 'Pmax <= Padm enveloppe',
      boltPassLabel: 'Fermeture boulonnée sûre',
      classConsistLabel: 'Classe nominale conservée',
      railPassLabel: 'Sortie rampe stable',
      downrangeCovLabel: 'Ellipse 1σ / Zone 90%',
      pChartTitle: 'Pression Manométrique P0(t) — Dispersion Monte Carlo',
      fChartTitle: 'Poussée Idéale F(t) — Dispersion Monte Carlo',
      pYLabel: 'Pression Manométrique [MPa]',
      fYLabel: 'Poussée [N]',
      xTimeLabel: 'Temps [s]',
      trajChartTitle: 'Altitude AGL h(t) — Enveloppe Monte Carlo',
      trajYLabel: 'Altitude AGL [m]',
      xyChartTitle: 'Plan Sol XY — Dispersion d’Atterrissage (0,0)',
      histPmaxTitle: 'Distribution de Pression Max Pmax [MPa]',
      histItTitle: "Distribution d'Impulsion Totale It [N·s]",
      histApogeeTitle: "Distribution d'Apogée AGL [m]",
      histCountLabel: 'Fréquence [vols]',
      legendRuns: 'Simulations',
      legendMean: 'Moyenne (μ)',
      legendNominal: 'Nominal',
      legend1Sigma: '±1σ (68%)',
      legend2Sigma: '±2σ (95%)',
      legend3Sigma: '±3σ (99.7%)',
      legendEnv68: '68% (≈±1σ)',
      legendEnv95: '95% (≈±2σ)',
      legendEnvMinMax: 'Min–Max',
      legendGaussianFit: 'Loi Normale N(μ,σ)',
      legendPadm: 'Limite Padm',
      legendPad: 'Rampe (0,0)',
      legend50: 'Zone 50%',
      legend90: 'Zone 90%',
      downrangeSummaryTitle: 'Synthèse Statistique de Dispersion au Sol (E-N)',
    };
  }
  if (lang === 'it') {
    return {
      reportHeader: 'RAPPORTO DI ANALISI STOCASTICA MONTE CARLO',
      docControlPrefix: 'REF MC',
      exportedLabel: 'Data esportazione',
      pageWord: 'Pagina',
      ofWord: 'di',
      footerDept: 'Dipartimento Propulsione COHETEROS',
      disclaimerLine: getProjectLegalLabels('it').pdfDisclaimerLine,
      chamberTitle: 'Analisi Monte Carlo — Camera di Combustione P0(t) e Spinta F(t)',
      flightTitle: 'Analisi Monte Carlo — Traiettoria di Volo, Apogeo e Dispersione',
      secOverview: '1. RIEPILOGO ESECUTIVO E PROBABILITÀ DI SICUREZZA',
      secVars: '2. VARIABILI STOCASTICHE E TOLLERANZE APPLICATE (±1σ)',
      secGaussian: '3. TABELLA PROBABILITÀ GAUSSIANE E QUANTILI',
      secCurvesChamber: '4. INVILUPPI DI PRESSIONE P0(t) E SPINTA F(t) IN CAMERA',
      secHistChamber: '5. ISTOGRAMMI E ADATTAMENTO NORMALE (Pmax e It)',
      secCurvesFlight: '4. INVILUPPO DI QUOTA h(t) E MAPPA DI DISPERSIONE XY',
      secHistFlight: '5. ISTOGRAMMA APOGEO AGL E COVARIANZA IMPATTO',
      activeWord: 'Attiva',
      disabledWord: 'Disattiva',
      colVar: 'Variabile stocastica',
      colStatus: 'Stato',
      colSigma: '±1σ applicato',
      colBasis: 'Motivazione tecnica e riferimento tipico',
      colMetric: 'Grandezza',
      colNom: 'Nominale',
      colMean: 'Media (μ)',
      colStd: 'σ',
      colP50: 'P50',
      colBand: 'P10–P90',
      colMinMax: 'Min / Max',
      gaussianNote:
        'Intervalli gaussiani teorici μ±k·σ: ±1σ (~68.3%), ±2σ (~95.4%), ±3σ (~99.7%). P10–P90 indica la banda centrale 80% empirica.',
      runsLabel: 'Simulazioni',
      elapsedLabel: 'Tempo calcolo',
      cancelledTag: '(Interrotto)',
      motorSpecsLabel: 'Configurazione Motore',
      safetyTitleChamber: 'Sicurezza Strutturale e Classe',
      safetyTitleFlight: 'Sicurezza Rampa e Dispersione',
      padmPassLabel: 'Pmax <= Padm involucro',
      boltPassLabel: 'Chiusura bullonata sicura',
      classConsistLabel: 'Classe nominale mantenuta',
      railPassLabel: 'Uscita rampa stabile',
      downrangeCovLabel: 'Ellisse 1σ / Zona 90%',
      pChartTitle: 'Pressione Manometrica Camera P0(t) — Dispersione Monte Carlo',
      fChartTitle: 'Spinta Ideale F(t) — Dispersione Monte Carlo',
      pYLabel: 'Pressione Manometrica [MPa]',
      fYLabel: 'Spinta [N]',
      xTimeLabel: 'Tempo [s]',
      trajChartTitle: 'Quota AGL h(t) — Inviluppo Monte Carlo',
      trajYLabel: 'Quota AGL [m]',
      xyChartTitle: 'Piano Suolo XY — Dispersione Atterraggio da Rampa (0,0)',
      histPmaxTitle: 'Distribuzione Pressione Max Pmax [MPa]',
      histItTitle: 'Distribuzione Impulso Totale It [N·s]',
      histApogeeTitle: 'Distribuzione Apogeo AGL [m]',
      histCountLabel: 'Frequenza [simulazioni]',
      legendRuns: 'Simulazioni',
      legendMean: 'Media (μ)',
      legendNominal: 'Nominale',
      legend1Sigma: '±1σ (68%)',
      legend2Sigma: '±2σ (95%)',
      legend3Sigma: '±3σ (99.7%)',
      legendEnv68: '68% (≈±1σ)',
      legendEnv95: '95% (≈±2σ)',
      legendEnvMinMax: 'Min–Max',
      legendGaussianFit: 'Curva Normale N(μ,σ)',
      legendPadm: 'Limite Padm',
      legendPad: 'Rampa (0,0)',
      legend50: 'Zona 50%',
      legend90: 'Zona 90%',
      downrangeSummaryTitle: 'Riepilogo Statistico Dispersione al Suolo (Piano E-N)',
    };
  }
  return {
    reportHeader: 'STOCHASTIC MONTE CARLO DISPERSION REPORT',
    docControlPrefix: 'MC REF',
    exportedLabel: 'Exported',
    pageWord: 'Page',
    ofWord: 'of',
    footerDept: 'COHETEROS Propulsion Department',
    disclaimerLine: getProjectLegalLabels('en').pdfDisclaimerLine,
    chamberTitle: 'Monte Carlo Analysis — Combustion Chamber P0(t) & Thrust F(t)',
    flightTitle: 'Monte Carlo Analysis — Flight Trajectory, Apogee & Landing Dispersion',
    secOverview: '1. EXECUTIVE SUMMARY & SAFETY PROBABILITIES',
    secVars: '2. STOCHASTIC UNCERTAINTIES & APPLIED TOLERANCES (±1σ)',
    secGaussian: '3. GAUSSIAN PROBABILITY & QUANTILE DISTRIBUTION TABLE',
    secCurvesChamber: '4. CHAMBER PRESSURE P0(t) & THRUST F(t) DISPERSION ENVELOPES',
    secHistChamber: '5. DISTRIBUTION HISTOGRAMS & NORMAL FIT (Pmax & It)',
    secCurvesFlight: '4. ALTITUDE TRAJECTORY ENVELOPE h(t) & XY LANDING MAP',
    secHistFlight: '5. APOGEE AGL HISTOGRAM & IMPACT COVARIANCE SUMMARY',
    activeWord: 'Active',
    disabledWord: 'Inactive',
    colVar: 'Stochastic variable',
    colStatus: 'State',
    colSigma: '±1σ applied',
    colBasis: 'Engineering rationale & typical reference',
    colMetric: 'Metric',
    colNom: 'Nominal',
    colMean: 'Mean (μ)',
    colStd: 'σ',
    colP50: 'P50',
    colBand: 'P10–P90',
    colMinMax: 'Min / Max',
    gaussianNote:
      'Theoretical Normal intervals μ±k·σ: ±1σ (~68.3%), ±2σ (~95.4%), ±3σ (~99.7%). P10–P90 spans the empirical 80% central band.',
    runsLabel: 'Simulations',
    elapsedLabel: 'Elapsed time',
    cancelledTag: '(Cancelled)',
    motorSpecsLabel: 'Motor Configuration',
    safetyTitleChamber: 'Structural Reliability & Class',
    safetyTitleFlight: 'Rail Safety & Ground Scatter',
    padmPassLabel: 'Pmax <= Casing Padm',
    boltPassLabel: 'Bolted closure safe',
    classConsistLabel: 'Nominal class retained',
    railPassLabel: 'Stable rail exit',
    downrangeCovLabel: '1σ Ellipse / 90% Zone',
    pChartTitle: 'Chamber Gage Pressure P0(t) — Monte Carlo Dispersion',
    fChartTitle: 'Ideal Thrust F(t) — Monte Carlo Dispersion',
    pYLabel: 'Gage Pressure [MPa]',
    fYLabel: 'Thrust [N]',
    xTimeLabel: 'Time [s]',
    trajChartTitle: 'Altitude AGL h(t) — Monte Carlo Trajectory Envelope',
    trajYLabel: 'Altitude AGL [m]',
    xyChartTitle: 'Ground Plane XY — Landing Dispersion vs Launchpad (0,0)',
    histPmaxTitle: 'Peak Pressure Pmax Distribution [MPa]',
    histItTitle: 'Total Impulse It Distribution [N·s]',
    histApogeeTitle: 'Apogee AGL Distribution [m]',
    histCountLabel: 'Frequency [runs]',
    legendRuns: 'Simulated runs',
    legendMean: 'Mean (μ)',
    legendNominal: 'Nominal',
    legend1Sigma: '±1σ (68%)',
    legend2Sigma: '±2σ (95%)',
    legend3Sigma: '±3σ (99.7%)',
    legendEnv68: '68% (≈±1σ)',
    legendEnv95: '95% (≈±2σ)',
    legendEnvMinMax: 'Min–Max',
    legendGaussianFit: 'Normal Fit N(μ,σ)',
    legendPadm: 'Padm Limit',
    legendPad: 'Launchpad (0,0)',
    legend50: '50% Zone',
    legend90: '90% Zone',
    downrangeSummaryTitle: 'Ground Plane Dispersion & Principal Covariance Summary (E-N)',
  };
}

function niceStep(approx: number): number {
  if (!Number.isFinite(approx) || approx <= 0) return 1;
  const exp = Math.floor(Math.log10(approx));
  const pow10 = Math.pow(10, exp);
  const f = approx / pow10;
  if (f <= 1.2) return 1 * pow10;
  if (f <= 2.5) return 2 * pow10;
  if (f <= 5.5) return 5 * pow10;
  return 10 * pow10;
}

function fmtTick(val: number, step: number): string {
  if (Math.abs(val) < 1e-9) return '0';
  if (step >= 10) return String(Math.round(val));
  if (step >= 1) return Number(val.toFixed(1)).toString();
  if (step >= 0.1) return val.toFixed(1);
  return val.toFixed(2);
}

function fmtMetric(val: number, decimals: number): string {
  if (!Number.isFinite(val)) return '-';
  return val.toFixed(decimals);
}

function drawGaussianStatsTable(
  doc: jsPDF,
  rows: GaussianTableRowInput[],
  labels: McPdfLabels,
  startY: number
): number {
  let y = startY;
  const cols = [
    { label: labels.colMetric, x: 14, w: 31, align: 'left' as const },
    { label: labels.colNom, x: 45, w: 12.5, align: 'right' as const },
    { label: labels.colMean, x: 57.5, w: 13.5, align: 'right' as const },
    { label: labels.colStd, x: 71, w: 11, align: 'right' as const },
    { label: '-3σ', x: 82, w: 11.5, align: 'right' as const },
    { label: '-2σ', x: 93.5, w: 11.5, align: 'right' as const },
    { label: '-1σ', x: 105, w: 11.5, align: 'right' as const },
    { label: labels.colP50, x: 116.5, w: 12, align: 'right' as const },
    { label: '+1σ', x: 128.5, w: 11.5, align: 'right' as const },
    { label: '+2σ', x: 140, w: 11.5, align: 'right' as const },
    { label: '+3σ', x: 151.5, w: 11.5, align: 'right' as const },
    { label: labels.colBand, x: 163, w: 16.5, align: 'right' as const },
    { label: labels.colMinMax, x: 179.5, w: 16.5, align: 'right' as const },
  ];

  // Header
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  doc.rect(14, y, 182, 6.4, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.15);
  doc.setTextColor(15, 23, 42);
  cols.forEach((c) => {
    const tx = c.align === 'right' ? c.x + c.w - 1.1 : c.x + 1.3;
    doc.text(sanitizePdfText(c.label), tx, y + 4.3, { align: c.align });
  });
  y += 6.4;

  rows.forEach((row, idx) => {
    const rowH = 5.7;
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, y, 182, rowH, 'FD');

    const mu = row.stats.mean;
    const sd = row.stats.stdDev;
    const clampVal = (v: number) => (row.floorZero ? Math.max(0, v) : v);
    const d = row.decimals;
    const bandDec = Math.min(d, 1);

    const cells: Array<{ val: string; bold?: boolean }> = [
      { val: row.label, bold: true },
      { val: row.nominal !== null ? fmtMetric(row.nominal, d) : '-' },
      { val: fmtMetric(mu, d), bold: true },
      { val: fmtMetric(sd, d) },
      { val: fmtMetric(clampVal(mu - 3 * sd), d) },
      { val: fmtMetric(clampVal(mu - 2 * sd), d) },
      { val: fmtMetric(clampVal(mu - sd), d) },
      { val: fmtMetric(row.stats.p50, d), bold: true },
      { val: fmtMetric(mu + sd, d) },
      { val: fmtMetric(mu + 2 * sd, d) },
      { val: fmtMetric(mu + 3 * sd, d) },
      { val: `${row.stats.p10.toFixed(bandDec)}–${row.stats.p90.toFixed(bandDec)}` },
      { val: `${row.stats.min.toFixed(bandDec)}/${row.stats.max.toFixed(bandDec)}` },
    ];

    cols.forEach((c, ci) => {
      const cell = cells[ci];
      doc.setFont(ci === 0 ? 'helvetica' : 'courier', cell.bold ? 'bold' : 'normal');
      doc.setFontSize(ci === 0 ? 6.15 : 5.85);
      doc.setTextColor(15, 23, 42);
      const tx = c.align === 'right' ? c.x + c.w - 1.1 : c.x + 1.3;
      doc.text(sanitizePdfText(cell.val), tx, y + 4.0, { align: c.align });
    });

    y += rowH;
  });

  y += 3.5;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.6);
  doc.setTextColor(71, 85, 105);
  doc.text(sanitizePdfText(labels.gaussianNote), 14, y);
  return y + 4.5;
}

function drawVariablesConfigTable(
  doc: jsPDF,
  rows: Array<{ name: string; active: boolean; sigma: string; rationale: string }>,
  labels: McPdfLabels,
  startY: number
): number {
  let y = startY;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.25);
  doc.rect(14, y, 182, 5.8, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.6);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(labels.colVar), 15.5, y + 4.0);
  doc.text(sanitizePdfText(labels.colStatus), 66, y + 4.0);
  doc.text(sanitizePdfText(labels.colSigma), 84, y + 4.0);
  doc.text(sanitizePdfText(labels.colBasis), 107, y + 4.0);
  y += 5.8;

  rows.forEach((r, idx) => {
    const rowH = 5.1;
    doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
    doc.setDrawColor(226, 232, 240);
    doc.rect(14, y, 182, rowH, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.35);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(r.name), 15.5, y + 3.6);

    doc.setFont('courier', 'bold');
    doc.setTextColor(r.active ? 5 : 148, r.active ? 150 : 163, r.active ? 105 : 184);
    doc.text(sanitizePdfText(r.active ? labels.activeWord : labels.disabledWord), 66, y + 3.6);

    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(r.active ? r.sigma : '—'), 84, y + 3.6);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    const trimmed = r.rationale.length > 68 ? `${r.rationale.slice(0, 66)}..` : r.rationale;
    doc.text(sanitizePdfText(trimmed), 107, y + 3.6);
    y += rowH;
  });
  return y + 4.5;
}

/* =========================================================================
 * HIGH-RESOLUTION CANVAS RENDERERS FOR PDF EMBEDDING
 * ========================================================================= */

function renderEnvelopePdfChart(opts: {
  title: string;
  xLabel: string;
  yLabel: string;
  runsXY: Array<{ x: number[]; y: number[] }>;
  envelope: ChamberEnvelopePoint[];
  nominalXY: { x: number[]; y: number[] };
  maxT: number;
  maxY: number;
  horizontalLimit?: { value: number; label: string; color: string };
  legend: {
    runs: string;
    mean: string;
    nominal: string;
    s1: string;
    s2: string;
    s3: string;
  };
  primaryColor?: string;
  meanColor?: string;
}): string | null {
  const W = 1800;
  const H = 860;
  const c = createCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const padL = 148;
  const padR = 54;
  const padT = 108;
  const padB = 108;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxT = Math.max(0.2, opts.maxT);
  const maxY = Math.max(1e-3, opts.maxY);

  const mapX = (x: number) => padL + (x / maxT) * plotW;
  const mapY = (y: number) => padT + plotH - (y / maxY) * plotH;

  // Title
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 31px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.title, padL, 20);

  // Legend row
  const legendItems: Array<{ label: string; color: string; dash: number[]; width: number }> = [
    { label: opts.legend.runs, color: opts.primaryColor || '#2563EB', dash: [], width: 4 },
    { label: opts.legend.mean, color: opts.meanColor || '#EA580C', dash: [], width: 6 },
    { label: opts.legend.nominal, color: '#0F172A', dash: [12, 8], width: 4 },
    { label: opts.legend.s1, color: '#DC2626', dash: [12, 6], width: 4 },
    { label: opts.legend.s2, color: '#EF4444', dash: [8, 6], width: 3 },
    { label: opts.legend.s3, color: '#F87171', dash: [4, 7], width: 2.5 },
  ];
  ctx.font = 'bold 20px monospace';
  let lx = padL;
  const ly = 72;
  for (const item of legendItems) {
    ctx.save();
    ctx.strokeStyle = item.color;
    ctx.lineWidth = item.width;
    if (item.dash.length) ctx.setLineDash(item.dash);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 32, ly);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#1E293B';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, lx + 40, ly);
    lx += 40 + ctx.measureText(item.label).width + 26;
  }

  // Grid & Ticks
  const yStep = niceStep(maxY / 5);
  const xStep = niceStep(maxT / 6);

  ctx.font = '21px monospace';
  for (let yv = 0; yv <= maxY * 1.001; yv += yStep) {
    const py = mapY(yv);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(padL + plotW, py);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(fmtTick(yv, yStep), padL - 14, py);
  }

  for (let xv = 0; xv <= maxT * 1.001; xv += xStep) {
    const px = mapX(xv);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + plotH);
    ctx.stroke();

    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${fmtTick(xv, xStep)}s`, px, padT + plotH + 14);
  }

  // Frame
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(padL, padT, plotW, plotH);

  // Clip plot curves
  ctx.save();
  ctx.beginPath();
  ctx.rect(padL, padT, plotW, plotH);
  ctx.clip();

  // 1. All simulated runs
  const nRuns = Math.max(1, opts.runsXY.length);
  const alpha = Math.max(0.06, Math.min(0.28, 16 / nRuns));
  ctx.strokeStyle = `rgba(37, 99, 235, ${alpha})`;
  ctx.lineWidth = nRuns > 200 ? 1.8 : 2.2;
  for (const r of opts.runsXY) {
    if (r.x.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(mapX(r.x[0]), mapY(r.y[0]));
    for (let i = 1; i < r.x.length; i++) ctx.lineTo(mapX(r.x[i]), mapY(r.y[i]));
    ctx.stroke();
  }

  // 2. Envelope ±1σ fill & ±1σ / ±2σ / ±3σ lines
  const env = opts.envelope.filter((pt) => pt.t <= maxT * 1.02);
  if (env.length > 1) {
    ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
    ctx.beginPath();
    ctx.moveTo(mapX(env[0].t), mapY(env[0].plus1Sigma));
    for (let i = 1; i < env.length; i++) ctx.lineTo(mapX(env[i].t), mapY(env[i].plus1Sigma));
    for (let i = env.length - 1; i >= 0; i--) ctx.lineTo(mapX(env[i].t), mapY(env[i].minus1Sigma));
    ctx.closePath();
    ctx.fill();

    const drawPair = (
      upper: 'plus1Sigma' | 'plus2Sigma' | 'plus3Sigma',
      lower: 'minus1Sigma' | 'minus2Sigma' | 'minus3Sigma',
      color: string,
      lw: number,
      dash: number[]
    ) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(mapX(env[0].t), mapY(env[0][upper]));
      for (let i = 1; i < env.length; i++) ctx.lineTo(mapX(env[i].t), mapY(env[i][upper]));
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(mapX(env[0].t), mapY(env[0][lower]));
      for (let i = 1; i < env.length; i++) ctx.lineTo(mapX(env[i].t), mapY(env[i][lower]));
      ctx.stroke();
      ctx.restore();
    };

    drawPair('plus3Sigma', 'minus3Sigma', 'rgba(248, 113, 113, 0.72)', 2.4, [5, 9]);
    drawPair('plus2Sigma', 'minus2Sigma', 'rgba(239, 68, 68, 0.85)', 3.0, [10, 7]);
    drawPair('plus1Sigma', 'minus1Sigma', 'rgba(220, 38, 38, 0.96)', 3.8, [15, 7]);

    // Mean μ(t)
    ctx.strokeStyle = opts.meanColor || '#EA580C';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.moveTo(mapX(env[0].t), mapY(env[0].mean));
    for (let i = 1; i < env.length; i++) ctx.lineTo(mapX(env[i].t), mapY(env[i].mean));
    ctx.stroke();
  }

  // 3. Nominal curve
  if (opts.nominalXY.x.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4.0;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.moveTo(mapX(opts.nominalXY.x[0]), mapY(opts.nominalXY.y[0]));
    for (let i = 1; i < opts.nominalXY.x.length; i++) {
      ctx.lineTo(mapX(opts.nominalXY.x[i]), mapY(opts.nominalXY.y[i]));
    }
    ctx.stroke();
    ctx.restore();
  }

  // 4. Optional horizontal limit line (Padm)
  if (opts.horizontalLimit && opts.horizontalLimit.value > 0 && opts.horizontalLimit.value <= maxY * 1.1) {
    const py = mapY(opts.horizontalLimit.value);
    ctx.save();
    ctx.strokeStyle = opts.horizontalLimit.color;
    ctx.lineWidth = 4.2;
    ctx.setLineDash([18, 9]);
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(padL + plotW, py);
    ctx.stroke();
    ctx.restore();

    ctx.font = 'bold 21px monospace';
    const tw = ctx.measureText(opts.horizontalLimit.label).width;
    const bx = padL + plotW - tw - 32;
    const by = Math.max(padT + 10, py - 34);
    ctx.fillStyle = 'rgba(254, 242, 242, 0.94)';
    ctx.fillRect(bx, by, tw + 20, 28);
    ctx.strokeStyle = opts.horizontalLimit.color;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(bx, by, tw + 20, 28);
    ctx.fillStyle = opts.horizontalLimit.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.horizontalLimit.label, bx + 10, by + 14);
  }

  ctx.restore();

  // Axis Titles
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.xLabel, padL + plotW / 2, H - 46);

  ctx.save();
  ctx.translate(40, padT + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.yLabel, 0, 0);
  ctx.restore();

  return c.toDataURL('image/png');
}

function renderHistogramPdfChart(opts: {
  title: string;
  xLabel: string;
  yLabel: string;
  bins: MonteCarloHistogramBin[];
  stats: MonteCarloStatSummary;
  nominalVal: number;
  unit: string;
  decimals: number;
  legendFit: string;
  legendMean: string;
  legendNominal: string;
}): string | null {
  const W = 1800;
  const H = 760;
  const c = createCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  if (opts.bins.length === 0) return c.toDataURL('image/png');

  const padL = 138;
  const padR = 54;
  const padT = 104;
  const padB = 104;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const minX = opts.bins[0].binMin;
  const maxX = Math.max(minX + 1e-6, opts.bins[opts.bins.length - 1].binMax);
  const maxCount = Math.max(1, ...opts.bins.map((b) => b.count)) * 1.15;

  const mapX = (v: number) => padL + ((v - minX) / (maxX - minX)) * plotW;
  const mapY = (cnt: number) => padT + plotH - (cnt / maxCount) * plotH;

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.title, padL, 18);

  // Legend
  ctx.font = 'bold 20px monospace';
  const items = [
    { label: `${opts.legendMean}: ${opts.stats.mean.toFixed(opts.decimals)} ${opts.unit}`, color: '#EA580C', dash: [] },
    { label: `${opts.legendNominal}: ${opts.nominalVal.toFixed(opts.decimals)} ${opts.unit}`, color: '#0F172A', dash: [10, 6] },
    { label: opts.legendFit, color: '#DC2626', dash: [] },
  ];
  let lx = padL;
  const ly = 68;
  for (const it of items) {
    ctx.save();
    ctx.strokeStyle = it.color;
    ctx.lineWidth = 4.5;
    if (it.dash.length) ctx.setLineDash(it.dash);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 30, ly);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#1E293B';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(it.label, lx + 38, ly);
    lx += 38 + ctx.measureText(it.label).width + 26;
  }

  // Horizontal grid
  const yStep = Math.max(1, Math.round(niceStep(maxCount / 4)));
  ctx.font = '20px monospace';
  for (let yv = 0; yv <= maxCount * 1.001; yv += yStep) {
    const py = mapY(yv);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(padL + plotW, py);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(Math.round(yv)), padL - 12, py);
  }

  // Bars
  const barGap = 4;
  for (const b of opts.bins) {
    const x0 = mapX(b.binMin) + barGap * 0.5;
    const x1 = mapX(b.binMax) - barGap * 0.5;
    const bw = Math.max(4, x1 - x0);
    const yTop = mapY(b.count);
    const bh = padT + plotH - yTop;
    ctx.fillStyle = 'rgba(37, 99, 235, 0.72)';
    ctx.fillRect(x0, yTop, bw, bh);
    ctx.strokeStyle = '#1D4ED8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x0, yTop, bw, bh);

    // Count above bar
    if (b.count > 0) {
      ctx.fillStyle = '#1E293B';
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(String(b.count), x0 + bw / 2, yTop - 4);
    }

    // X tick label below bar
    ctx.fillStyle = '#334155';
    ctx.font = '18px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(b.mid.toFixed(opts.decimals), x0 + bw / 2, padT + plotH + 12);
  }

  // Normal Gaussian Bell Curve Overlay scaled to total area = N * binWidth
  if (opts.stats.stdDev > 1e-9 && opts.bins.length > 0) {
    const binW = opts.bins[0].binMax - opts.bins[0].binMin;
    const totalN = opts.bins.reduce((s, b) => s + b.count, 0);
    const sd = opts.stats.stdDev;
    const mu = opts.stats.mean;
    ctx.save();
    ctx.beginPath();
    ctx.rect(padL, padT, plotW, plotH);
    ctx.clip();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const xv = minX + (i / 140) * (maxX - minX);
      const pdf = (1 / (sd * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * Math.pow((xv - mu) / sd, 2));
      const expectedCount = pdf * totalN * binW;
      const px = mapX(xv);
      const py = mapY(expectedCount);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Mean & Nominal vertical markers
  const drawVert = (val: number, color: string, dash: number[]) => {
    if (val < minX || val > maxX) return;
    const px = mapX(val);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    if (dash.length) ctx.setLineDash(dash);
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + plotH);
    ctx.stroke();
    ctx.restore();
  };
  drawVert(opts.stats.mean, '#EA580C', []);
  drawVert(opts.nominalVal, '#0F172A', [12, 8]);

  // Frame
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(padL, padT, plotW, plotH);

  // Axis Titles
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 25px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(opts.xLabel, padL + plotW / 2, H - 44);

  ctx.save();
  ctx.translate(40, padT + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.yLabel, 0, 0);
  ctx.restore();

  return c.toDataURL('image/png');
}

function renderFlightGroundMapPdfChart(
  summary: MonteCarloSummary,
  labels: McPdfLabels
): string | null {
  const W = 1800;
  const H = 1040;
  const c = createCanvas(W, H);
  if (!c) return null;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, W, H);

  const padL = 136;
  const padR = 54;
  const padT = 106;
  const padB = 108;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const gd = summary.groundDispersion;
  const cosA = Math.cos(gd.angleRad);
  const sinA = Math.sin(gd.angleRad);

  const sampleEllipseExtents = (cx: number, cy: number, rx: number, ry: number) => {
    let minEx = Infinity;
    let maxEx = -Infinity;
    let minEy = Infinity;
    let maxEy = -Infinity;
    for (let k = 0; k < 24; k++) {
      const phi = (k / 24) * Math.PI * 2;
      const u = rx * Math.cos(phi);
      const v = ry * Math.sin(phi);
      const wx = cx + u * cosA - v * sinA;
      const wy = cy + u * sinA + v * cosA;
      if (wx < minEx) minEx = wx;
      if (wx > maxEx) maxEx = wx;
      if (wy < minEy) minEy = wy;
      if (wy > maxEy) maxEy = wy;
    }
    return { minEx, maxEx, minEy, maxEy };
  };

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
  const e90 = sampleEllipseExtents(gd.meanXM, gd.meanYM, gd.rx90, gd.ry90);
  minX = Math.min(minX, e90.minEx);
  maxX = Math.max(maxX, e90.maxEx);
  minY = Math.min(minY, e90.minEy);
  maxY = Math.max(maxY, e90.maxEy);

  const cxWorld = 0.5 * (minX + maxX);
  const cyWorld = 0.5 * (minY + maxY);
  const spanX = Math.max(10, (maxX - minX) * 1.18);
  const spanY = Math.max(10, (maxY - minY) * 1.18);
  const metersPerPx = Math.max(spanX / plotW, spanY / plotH);
  const halfSpanX = 0.5 * plotW * metersPerPx;
  const halfSpanY = 0.5 * plotH * metersPerPx;

  const toX = (mx: number) => padL + ((mx - (cxWorld - halfSpanX)) / (2 * halfSpanX)) * plotW;
  const toY = (my: number) => padT + plotH - ((my - (cyWorld - halfSpanY)) / (2 * halfSpanY)) * plotH;

  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 31px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(labels.xyChartTitle, padL, 18);

  // Legend row
  ctx.font = 'bold 20px monospace';
  const legItems = [
    { label: labels.legendPad, color: '#059669' },
    { label: `${labels.legendMean} (${Math.round(gd.meanXM)}, ${Math.round(gd.meanYM)})`, color: '#EA580C' },
    { label: labels.legendNominal, color: '#0F172A' },
    { label: `1σ (${gd.sigmaMajorM.toFixed(0)}×${gd.sigmaMinorM.toFixed(0)}m)`, color: '#EA580C' },
    { label: labels.legend50, color: '#2563EB' },
    { label: labels.legend90, color: '#DC2626' },
  ];
  let lx = padL;
  const ly = 70;
  for (const li of legItems) {
    ctx.fillStyle = li.color;
    ctx.beginPath();
    ctx.arc(lx + 10, ly, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(li.label, lx + 26, ly);
    lx += 26 + ctx.measureText(li.label).width + 22;
  }

  // Grid lines
  const step = niceStep(Math.max(2 * halfSpanX, 2 * halfSpanY) / 6);
  const xMinGrid = Math.ceil((cxWorld - halfSpanX) / step) * step;
  const xMaxGrid = Math.floor((cxWorld + halfSpanX) / step) * step;
  const yMinGrid = Math.ceil((cyWorld - halfSpanY) / step) * step;
  const yMaxGrid = Math.floor((cyWorld + halfSpanY) / step) * step;

  ctx.font = '20px monospace';
  for (let gx = xMinGrid; gx <= xMaxGrid + 1e-6; gx += step) {
    const px = toX(gx);
    ctx.strokeStyle = Math.abs(gx) < 1e-6 ? '#94A3B8' : '#E2E8F0';
    ctx.lineWidth = Math.abs(gx) < 1e-6 ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + plotH);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`${Math.round(gx)}m`, px, padT + plotH + 12);
  }
  for (let gy = yMinGrid; gy <= yMaxGrid + 1e-6; gy += step) {
    const py = toY(gy);
    ctx.strokeStyle = Math.abs(gy) < 1e-6 ? '#94A3B8' : '#E2E8F0';
    ctx.lineWidth = Math.abs(gy) < 1e-6 ? 2.2 : 1.5;
    ctx.beginPath();
    ctx.moveTo(padL, py);
    ctx.lineTo(padL + plotW, py);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${Math.round(gy)}m`, padL - 12, py);
  }

  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(padL, padT, plotW, plotH);

  // Clip plot contents
  ctx.save();
  ctx.beginPath();
  ctx.rect(padL, padT, plotW, plotH);
  ctx.clip();

  const padPx = toX(0);
  const padPy = toY(0);
  const meanPx = toX(gd.meanXM);
  const meanPy = toY(gd.meanYM);
  const rxPx = (rMeters: number) => Math.max(4, rMeters / metersPerPx);

  // 90% ellipse
  ctx.save();
  ctx.translate(meanPx, meanPy);
  ctx.rotate(-gd.angleRad);
  ctx.fillStyle = 'rgba(239, 68, 68, 0.08)';
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.ellipse(0, 0, rxPx(gd.rx90), rxPx(gd.ry90), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 50% ellipse
  ctx.fillStyle = 'rgba(37, 99, 235, 0.12)';
  ctx.strokeStyle = '#2563EB';
  ctx.lineWidth = 3.0;
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.ellipse(0, 0, rxPx(gd.rx50), rxPx(gd.ry50), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 1σ ellipse + variance principal axes
  const r1x = rxPx(gd.rx1Sigma);
  const r1y = rxPx(gd.ry1Sigma);
  ctx.strokeStyle = '#EA580C';
  ctx.lineWidth = 3.2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.ellipse(0, 0, r1x, r1y, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(234, 88, 12, 0.72)';
  ctx.lineWidth = 2.0;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(-r1x, 0);
  ctx.lineTo(r1x, 0);
  ctx.moveTo(0, -r1y);
  ctx.lineTo(0, r1y);
  ctx.stroke();
  ctx.restore();

  // Simulated landing dots
  const ptAlpha = Math.max(0.28, Math.min(0.75, 42 / Math.max(1, summary.runs.length)));
  ctx.fillStyle = `rgba(37, 99, 235, ${ptAlpha})`;
  for (const r of summary.runs) {
    ctx.beginPath();
    ctx.arc(toX(r.landingXM), toY(r.landingYM), 5.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rail heading vector from Launchpad
  const azRad = ((90 - summary.railAzimuth) * Math.PI) / 180;
  const vecLen = 78;
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(padPx, padPy);
  ctx.lineTo(padPx + vecLen * Math.cos(azRad), padPy - vecLen * Math.sin(azRad));
  ctx.stroke();

  // Launchpad (0,0)
  ctx.fillStyle = '#059669';
  ctx.beginPath();
  ctx.arc(padPx, padPy, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Nominal marker
  const nomPx = toX(gd.nominalXM);
  const nomPy = toY(gd.nominalYM);
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.moveTo(nomPx, nomPy - 12);
  ctx.lineTo(nomPx + 12, nomPy);
  ctx.lineTo(nomPx, nomPy + 12);
  ctx.lineTo(nomPx - 12, nomPy);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Mean centroid marker
  ctx.fillStyle = '#EA580C';
  ctx.beginPath();
  ctx.arc(meanPx, meanPy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Compass rose top-right
  const compX = padL + plotW - 64;
  const compY = padT + 64;
  ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
  ctx.beginPath();
  ctx.arc(compX, compY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('N', compX, compY - 26);
  ctx.fillText('S', compX, compY + 26);
  ctx.fillText('E', compX + 26, compY);
  ctx.fillText('W', compX - 26, compY);

  ctx.restore();

  // Axis Titles
  ctx.fillStyle = '#0F172A';
  ctx.font = 'bold 25px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('East / Este X [m]', padL + plotW / 2, H - 46);

  ctx.save();
  ctx.translate(40, padT + plotH / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('North / Norte Y [m]', 0, 0);
  ctx.restore();

  return c.toDataURL('image/png');
}

/* =========================================================================
 * CHAMBER MONTE CARLO PDF BUILDER & EXPORTER
 * ========================================================================= */

export interface ChamberMcPdfOptions {
  summary: ChamberMonteCarloSummary;
  config: ChamberMonteCarloConfig;
  motorDesc: string;
  propellantDesc: string;
  lang?: Language;
  filename?: string;
}

export function buildChamberMonteCarloPdfDocument(
  opts: ChamberMcPdfOptions,
  logoAsset: LoadedImageAsset | null = null
): jsPDF {
  const lang = opts.lang || 'es';
  const labels = getMcPdfLabels(lang);
  const { summary, config } = opts;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const now = new Date();
  const exportedStr = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
  const docRef = `MC-CH-${now.toISOString().slice(2, 10).replace(/-/g, '')}`;

  let y = 27;

  // Title Banner
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.rect(14, y, 182, 14, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(labels.chamberTitle), 17, y + 5.6);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(71, 85, 105);
  const subInfo = `${opts.motorDesc}  |  ${opts.propellantDesc}  |  ${labels.runsLabel}: ${summary.numRuns}/${summary.requestedRuns}${summary.cancelled ? ` ${labels.cancelledTag}` : ''}  |  ${labels.elapsedLabel}: ${(summary.elapsedMs / 1000).toFixed(2)}s`;
  doc.text(sanitizePdfText(subInfo.length > 108 ? `${subInfo.slice(0, 106)}..` : subInfo), 17, y + 10.8);
  y += 17.5;

  // 1. Overview KPI Cards + Safety Probabilities
  y = drawSectionHeading(doc, labels.secOverview, y);
  const kpis = [
    { label: 'Pmax (P50 / μ)', val: `${summary.pMaxStats.p50.toFixed(2)} MPa`, sub: `μ ${summary.pMaxStats.mean.toFixed(2)} ± ${summary.pMaxStats.stdDev.toFixed(2)}` },
    { label: 'Fmax (P50 / μ)', val: `${summary.fMaxStats.p50.toFixed(0)} N`, sub: `μ ${summary.fMaxStats.mean.toFixed(0)} ± ${summary.fMaxStats.stdDev.toFixed(0)}` },
    { label: 'It (P50 / P10–P90)', val: `${summary.itStats.p50.toFixed(0)} N·s`, sub: `${summary.itStats.p10.toFixed(0)}–${summary.itStats.p90.toFixed(0)} N·s` },
    { label: 'Isp (P50 / μ)', val: `${summary.ispStats.p50.toFixed(1)} s`, sub: `μ ${summary.ispStats.mean.toFixed(1)} ± ${summary.ispStats.stdDev.toFixed(1)} s` },
    { label: 'tb (P50 / μ)', val: `${summary.burnTimeStats.p50.toFixed(2)} s`, sub: `μ ${summary.burnTimeStats.mean.toFixed(2)} ± ${summary.burnTimeStats.stdDev.toFixed(2)} s` },
  ];
  const cardW = 34.8;
  const gap = 2.0;
  kpis.forEach((k, idx) => {
    const cx = 14 + idx * (cardW + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(cx, y, cardW, 16, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(k.label), cx + 2.2, y + 4.3);
    doc.setFont('courier', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(k.val), cx + 2.2, y + 10.0);
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.3);
    doc.setTextColor(71, 85, 105);
    doc.text(sanitizePdfText(k.sub), cx + 2.2, y + 14.1);
  });
  y += 18.5;

  // Safety strip
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.rect(14, y, 182, 8.2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  doc.setTextColor(15, 23, 42);
  const classList = summary.classBreakdown.slice(0, 3).map((c) => `${c.motorClass}: ${c.pct.toFixed(0)}%`).join(' · ');
  const safetyLine = `${labels.padmPassLabel} (${summary.padmMPa.toFixed(2)} MPa): ${summary.safePressurePct.toFixed(1)}% (${summary.safePressureCount}/${summary.numRuns})   |   ${summary.motorStruct.hasBoltedClosure ? `${labels.boltPassLabel}: ${summary.safeBoltPct.toFixed(1)}%   |   ` : ''}${labels.classConsistLabel} (${summary.nominalClass}): ${summary.sameClassPct.toFixed(1)}% [${classList}]`;
  doc.text(sanitizePdfText(safetyLine), 16.5, y + 5.2);
  y += 11.5;

  // 2. Stochastic variables table
  y = drawSectionHeading(doc, labels.secVars, y);
  const varRows =
    lang === 'es'
      ? [
          { name: 'Coeficiente quemado (a)', active: config.burnRateA.enabled, sigma: `±${config.burnRateA.sigmaPct.toFixed(1)} %`, rationale: 'Dispersión de lote / mezcla y propelentes poco caracterizados (ref. 3–8%).' },
          { name: 'Exponente de presión (n)', active: config.burnRateN.enabled, sigma: `±${config.burnRateN.sigmaVal.toFixed(3)}`, rationale: 'Sensibilidad de r(P) a la presión en cámara (ref. 0.015–0.040).' },
          { name: 'Densidad grano (rhorat)', active: config.densityRhorat.enabled, sigma: `±${config.densityRhorat.sigmaPct.toFixed(1)} %`, rationale: 'Porosidad de colada y compactación real respecto a teórica (ref. 1–2.5%).' },
          { name: 'Temperatura de llama (T0)', active: config.flameTempT0.enabled, sigma: `±${config.flameTempT0.sigmaPct.toFixed(1)} %`, rationale: 'Variación estequiométrica y humedad de reactivos (ref. 1.5–3%).' },
          { name: 'Eficiencia combustión (ηc)', active: config.combustionEtaC.enabled, sigma: `±${config.combustionEtaC.sigmaPct.toFixed(1)} %`, rationale: 'Pérdidas térmicas a paredes e incompleta atomización (ref. 1.5–3%).' },
          { name: 'Diámetro exterior (D0)', active: config.grainOuterDiaD0.enabled, sigma: `±${config.grainOuterDiaD0.sigmaMm.toFixed(2)} mm`, rationale: 'Tolerancia dimensional de moldeo o mecanizado externo (ref. 0.3–1.0 mm).' },
          { name: 'Diámetro port interior (d0)', active: config.grainInnerDiaD0.enabled, sigma: `±${config.grainInnerDiaD0.sigmaMm.toFixed(2)} mm`, rationale: 'Tolerancia de mandril / núcleo central; altera Kn inicial (ref. 0.3–1.0 mm).' },
          { name: 'Longitud de grano (L0)', active: config.grainLengthL0.enabled, sigma: `±${config.grainLengthL0.sigmaMm.toFixed(2)} mm`, rationale: 'Tolerancia de corte axial por segmento BATES/estrella (ref. 0.5–2.0 mm).' },
          { name: 'Diámetro garganta (Dt0)', active: config.nozzleThroatDt0.enabled, sigma: `±${config.nozzleThroatDt0.sigmaMm.toFixed(2)} mm`, rationale: 'Tolerancia de torneado de tobera; impacto directo en Kn=Ab/At (ref. 0.1–0.3 mm).' },
          { name: 'Erosión / escoria garganta (e)', active: config.throatErosionE.enabled, sigma: `±${config.throatErosionE.sigmaMm.toFixed(2)} mm`, rationale: 'Desgaste térmico en grafito/fenólico o deposición de slag (ref. 0.15–0.5 mm).' },
        ]
      : [
          { name: 'Burn rate coeff (a)', active: config.burnRateA.enabled, sigma: `±${config.burnRateA.sigmaPct.toFixed(1)} %`, rationale: 'Propellant batch scatter & uncharacterized formulations (ref. 3–8%).' },
          { name: 'Pressure exponent (n)', active: config.burnRateN.enabled, sigma: `±${config.burnRateN.sigmaVal.toFixed(3)}`, rationale: 'Sensitivity of Saint-Robert slope to chamber pressure (ref. 0.015–0.04).' },
          { name: 'Grain density ratio (rhorat)', active: config.densityRhorat.enabled, sigma: `±${config.densityRhorat.sigmaPct.toFixed(1)} %`, rationale: 'Casting voids & packing scatter vs theoretical TMD (ref. 1–2.5%).' },
          { name: 'Flame temperature (T0)', active: config.flameTempT0.enabled, sigma: `±${config.flameTempT0.sigmaPct.toFixed(1)} %`, rationale: 'Stoichiometry & moisture drift affecting c* (ref. 1.5–3%).' },
          { name: 'Combustion eff. (ηc)', active: config.combustionEtaC.enabled, sigma: `±${config.combustionEtaC.sigmaPct.toFixed(1)} %`, rationale: 'Heat losses & incomplete mixing scatter (ref. 1.5–3%).' },
          { name: 'Grain outer dia (D0)', active: config.grainOuterDiaD0.enabled, sigma: `±${config.grainOuterDiaD0.sigmaMm.toFixed(2)} mm`, rationale: 'Casting sleeve / machining outer tolerance (ref. 0.3–1.0 mm).' },
          { name: 'Grain core port (d0)', active: config.grainInnerDiaD0.enabled, sigma: `±${config.grainInnerDiaD0.sigmaMm.toFixed(2)} mm`, rationale: 'Mandrel concentricity/removal tolerance affecting initial Kn (ref. 0.3–1.0 mm).' },
          { name: 'Grain segment length (L0)', active: config.grainLengthL0.enabled, sigma: `±${config.grainLengthL0.sigmaMm.toFixed(2)} mm`, rationale: 'Axial facing / trim tolerance per segment (ref. 0.5–2.0 mm).' },
          { name: 'Throat diameter (Dt0)', active: config.nozzleThroatDt0.enabled, sigma: `±${config.nozzleThroatDt0.sigmaMm.toFixed(2)} mm`, rationale: 'Nozzle machining tolerance; strong effect on Kn=Ab/At (ref. 0.1–0.3 mm).' },
          { name: 'Throat erosion / slag (e)', active: config.throatErosionE.enabled, sigma: `±${config.throatErosionE.sigmaMm.toFixed(2)} mm`, rationale: 'Graphite/phenolic ablation or slag constriction scatter (ref. 0.15–0.5 mm).' },
        ];
  y = drawVariablesConfigTable(doc, varRows, labels, y);

  // 3. Gaussian Probability Table
  y = drawSectionHeading(doc, labels.secGaussian, y);
  const gRows: GaussianTableRowInput[] = [
    { label: 'Pmax [MPa]', nominal: summary.nominalPmaxMPa, stats: summary.pMaxStats, decimals: 2, floorZero: true },
    { label: 'Pmed [MPa]', nominal: summary.nominalPmedMPa, stats: summary.pMedStats, decimals: 2, floorZero: true },
    { label: 'Fmax [N]', nominal: summary.nominalFmaxN, stats: summary.fMaxStats, decimals: 0, floorZero: true },
    { label: 'Fmed [N]', nominal: summary.nominalFmedN, stats: summary.fMedStats, decimals: 0, floorZero: true },
    { label: 'It [N·s]', nominal: summary.nominalItNs, stats: summary.itStats, decimals: 0, floorZero: true },
    { label: 'Isp [s]', nominal: summary.nominalIspS, stats: summary.ispStats, decimals: 1, floorZero: true },
    { label: 'tb [s]', nominal: summary.nominalBurnTimeS, stats: summary.burnTimeStats, decimals: 2, floorZero: true },
    { label: 'm_prop [kg]', nominal: summary.nominalPropMassKg, stats: summary.propMassStats, decimals: 3, floorZero: true },
  ];
  drawGaussianStatsTable(doc, gRows, labels, y);

  // PAGE 2: P0(t) & F(t) ENVELOPES
  doc.addPage();
  y = 27;
  y = drawSectionHeading(doc, labels.secCurvesChamber, y);

  const pMaxT = Math.max(0.2, summary.pressureEnvelope[summary.pressureEnvelope.length - 1]?.t ?? summary.nominalBurnTimeS * 1.15);
  let pMaxY = Math.max(summary.pMaxStats.max, summary.nominalPmaxMPa);
  for (const pt of summary.pressureEnvelope) {
    if (pt.plus3Sigma > pMaxY) pMaxY = pt.plus3Sigma;
  }
  const pImg = renderEnvelopePdfChart({
    title: labels.pChartTitle,
    xLabel: labels.xTimeLabel,
    yLabel: labels.pYLabel,
    runsXY: summary.runs.map((r) => ({ x: r.curve.map((p) => p.t), y: r.curve.map((p) => p.pGageMPa) })),
    envelope: summary.pressureEnvelope,
    nominalXY: { x: summary.nominalCurve.map((p) => p.t), y: summary.nominalCurve.map((p) => p.pGageMPa) },
    maxT: pMaxT * 1.03,
    maxY: pMaxY * 1.08,
    legend: {
      runs: labels.legendRuns,
      mean: labels.legendMean,
      nominal: labels.legendNominal,
      s1: labels.legendEnv68,
      s2: labels.legendEnv95,
      s3: labels.legendEnvMinMax,
    },
  });
  if (pImg) {
    doc.addImage(pImg, 'PNG', 14, y, 182, 92);
    y += 98;
  }

  let fMaxY = Math.max(summary.fMaxStats.max, summary.nominalFmaxN);
  for (const pt of summary.thrustEnvelope) {
    if (pt.plus3Sigma > fMaxY) fMaxY = pt.plus3Sigma;
  }
  const fImg = renderEnvelopePdfChart({
    title: labels.fChartTitle,
    xLabel: labels.xTimeLabel,
    yLabel: labels.fYLabel,
    runsXY: summary.runs.map((r) => ({ x: r.curve.map((p) => p.t), y: r.curve.map((p) => p.fN) })),
    envelope: summary.thrustEnvelope,
    nominalXY: { x: summary.nominalCurve.map((p) => p.t), y: summary.nominalCurve.map((p) => p.fN) },
    maxT: pMaxT * 1.03,
    maxY: fMaxY * 1.08,
    legend: {
      runs: labels.legendRuns,
      mean: labels.legendMean,
      nominal: labels.legendNominal,
      s1: labels.legendEnv68,
      s2: labels.legendEnv95,
      s3: labels.legendEnvMinMax,
    },
  });
  if (fImg) {
    doc.addImage(fImg, 'PNG', 14, y, 182, 92);
  }

  // PAGE 3: HISTOGRAMS
  doc.addPage();
  y = 27;
  y = drawSectionHeading(doc, labels.secHistChamber, y);

  const pHistImg = renderHistogramPdfChart({
    title: labels.histPmaxTitle,
    xLabel: 'Pmax [MPa]',
    yLabel: labels.histCountLabel,
    bins: summary.pMaxHistogram,
    stats: summary.pMaxStats,
    nominalVal: summary.nominalPmaxMPa,
    unit: 'MPa',
    decimals: 2,
    legendFit: labels.legendGaussianFit,
    legendMean: labels.legendMean,
    legendNominal: labels.legendNominal,
  });
  if (pHistImg) {
    doc.addImage(pHistImg, 'PNG', 14, y, 182, 86);
    y += 92;
  }

  const itHistImg = renderHistogramPdfChart({
    title: labels.histItTitle,
    xLabel: 'It [N·s]',
    yLabel: labels.histCountLabel,
    bins: summary.itHistogram,
    stats: summary.itStats,
    nominalVal: summary.nominalItNs,
    unit: 'N·s',
    decimals: 0,
    legendFit: labels.legendGaussianFit,
    legendMean: labels.legendMean,
    legendNominal: labels.legendNominal,
  });
  if (itHistImg) {
    doc.addImage(itHistImg, 'PNG', 14, y, 182, 86);
  }

  decorateAllPagesWithChromeAndWatermark(doc, labels, labels.chamberTitle, docRef, exportedStr, logoAsset);
  return doc;
}

/* =========================================================================
 * FLIGHT & APOGEE MONTE CARLO PDF BUILDER & EXPORTER
 * ========================================================================= */

export interface FlightMcPdfOptions {
  summary: MonteCarloSummary;
  config: MonteCarloConfig;
  vehicleDesc: string;
  padDesc: string;
  lang?: Language;
  filename?: string;
}

export function buildFlightMonteCarloPdfDocument(
  opts: FlightMcPdfOptions,
  logoAsset: LoadedImageAsset | null = null
): jsPDF {
  const lang = opts.lang || 'es';
  const labels = getMcPdfLabels(lang);
  const { summary, config } = opts;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const now = new Date();
  const exportedStr = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
  const docRef = `MC-FL-${now.toISOString().slice(2, 10).replace(/-/g, '')}`;

  let y = 27;

  // Title Banner
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.rect(14, y, 182, 14, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(labels.flightTitle), 17, y + 5.6);

  doc.setFont('courier', 'normal');
  doc.setFontSize(7.4);
  doc.setTextColor(71, 85, 105);
  const subInfo = `${opts.vehicleDesc}  |  ${opts.padDesc}  |  ${labels.runsLabel}: ${summary.numRuns}  |  ${labels.elapsedLabel}: ${(summary.elapsedMs / 1000).toFixed(2)}s`;
  doc.text(sanitizePdfText(subInfo.length > 108 ? `${subInfo.slice(0, 106)}..` : subInfo), 17, y + 10.8);
  y += 17.5;

  // 1. Overview KPI Cards
  y = drawSectionHeading(doc, labels.secOverview, y);
  const kpis = [
    { label: 'Apogeo (P50 / μ)', val: `${summary.apogeeStats.p50.toFixed(0)} m`, sub: `P10–90: ${summary.apogeeStats.p10.toFixed(0)}–${summary.apogeeStats.p90.toFixed(0)} m` },
    { label: 'Vmax (P50 / μ)', val: `${summary.maxVelStats.p50.toFixed(1)} m/s`, sub: `μ ${summary.maxVelStats.mean.toFixed(1)} ± ${summary.maxVelStats.stdDev.toFixed(1)}` },
    { label: labels.railPassLabel, val: `${summary.safeRailPct.toFixed(1)}%`, sub: `${summary.safeRailCount}/${summary.numRuns} · Vrail ${summary.railExitVelStats.p50.toFixed(1)} m/s` },
    { label: 'Downrange (P50)', val: `${summary.landingDriftStats.p50.toFixed(0)} m`, sub: `P90: ${summary.landingDriftStats.p90.toFixed(0)} m · Max ${summary.landingDriftStats.max.toFixed(0)}` },
    { label: 'Descenso (P50)', val: summary.descentRateStats ? `${summary.descentRateStats.p50.toFixed(1)} m/s` : 'Balístico', sub: summary.descentRateStats ? `P10–90: ${summary.descentRateStats.p10.toFixed(1)}–${summary.descentRateStats.p90.toFixed(1)}` : 'Sin paracaídas' },
  ];
  const cardW = 34.8;
  const gap = 2.0;
  kpis.forEach((k, idx) => {
    const cx = 14 + idx * (cardW + gap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(203, 213, 225);
    doc.rect(cx, y, cardW, 16, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(k.label), cx + 2.2, y + 4.3);
    doc.setFont('courier', 'bold');
    doc.setFontSize(9.0);
    doc.setTextColor(15, 23, 42);
    doc.text(sanitizePdfText(k.val), cx + 2.2, y + 10.0);
    doc.setFont('courier', 'normal');
    doc.setFontSize(6.2);
    doc.setTextColor(71, 85, 105);
    doc.text(sanitizePdfText(k.sub), cx + 2.2, y + 14.1);
  });
  y += 18.5;

  // Ground Dispersion Strip
  const gd = summary.groundDispersion;
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(148, 163, 184);
  doc.rect(14, y, 182, 8.2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.1);
  doc.setTextColor(15, 23, 42);
  const gdLine = `Centroide μ(E,N): (${gd.meanXM.toFixed(0)}m, ${gd.meanYM.toFixed(0)}m)   |   1σ (σ1×σ2): ${gd.sigmaMajorM.toFixed(1)} × ${gd.sigmaMinorM.toFixed(1)} m   |   σ²: ${gd.totalVarM2.toFixed(0)} m²   |   50% CEP: ${gd.rx50.toFixed(0)}×${gd.ry50.toFixed(0)}m   |   90% ${gd.isNearCircular ? 'Círculo' : 'Elipse'}: ${gd.rx90.toFixed(0)}×${gd.ry90.toFixed(0)}m`;
  doc.text(sanitizePdfText(gdLine), 16.5, y + 5.2);
  y += 11.5;

  // 2. Stochastic Variables Table
  y = drawSectionHeading(doc, labels.secVars, y);
  const fVarRows =
    lang === 'es'
      ? [
          { name: 'Velocidad viento en rampa', active: config.windSpeed.enabled, sigma: `±${config.windSpeed.sigmaMs.toFixed(1)} m/s`, rationale: 'Ráfagas superficiales, weathercocking y deriva bajo vela (ref. 1.5–3.0 m/s).' },
          { name: 'Inclinación de rampa', active: config.launchAngle.enabled, sigma: `±${config.launchAngle.sigmaDeg.toFixed(2)} °`, rationale: 'Holgura en guías, flexión estructural y nivelación (ref. 0.5–1.5°).' },
          { name: 'Coeficiente arrastre (Cd)', active: config.aeroCd.enabled, sigma: `±${config.aeroCd.sigmaPct.toFixed(1)} %`, rationale: 'Acabado superficial, desalineación de aletas y transónico (ref. 5–10%).' },
          { name: 'Empuje / Impulso motor', active: config.motorImpulse.enabled, sigma: `±${config.motorImpulse.sigmaPct.toFixed(1)} %`, rationale: 'Variabilidad entre lotes de propelente y eficiencias (ref. 3–5%).' },
          { name: 'Masa en seco del cohete', active: config.dryMass.enabled, sigma: `±${config.dryMass.sigmaPct.toFixed(1)} %`, rationale: 'Tolerancia real de pesaje tras integración completa (ref. 1–3%).' },
          { name: 'Recuperación (Cd & apertura)', active: config.recovery.enabled, sigma: `±${config.recovery.sigmaChuteCdPct.toFixed(0)}% / ±${config.recovery.sigmaDeployAltM.toFixed(0)}m`, rationale: 'Porosidad/inflado del paracaídas y disparo altimétrico dual.' },
          { name: 'Atmósfera local (T y P)', active: config.atmosphere.enabled, sigma: `±${config.atmosphere.sigmaTempC.toFixed(1)}°C / ±${config.atmosphere.sigmaPressHpa.toFixed(0)}hPa`, rationale: 'Variación diurna de densidad del aire en rampa.' },
        ]
      : [
          { name: 'Pad wind speed', active: config.windSpeed.enabled, sigma: `±${config.windSpeed.sigmaMs.toFixed(1)} m/s`, rationale: 'Surface gusts, weathercocking & chute drift (ref. 1.5–3.0 m/s).' },
          { name: 'Launch rail tilt', active: config.launchAngle.enabled, sigma: `±${config.launchAngle.sigmaDeg.toFixed(2)} °`, rationale: 'Rail clearance, guide whip & pad leveling error (ref. 0.5–1.5°).' },
          { name: 'Drag coefficient (Cd)', active: config.aeroCd.enabled, sigma: `±${config.aeroCd.sigmaPct.toFixed(1)} %`, rationale: 'Surface finish, fin alignment & transonic drag (ref. 5–10%).' },
          { name: 'Motor impulse / thrust', active: config.motorImpulse.enabled, sigma: `±${config.motorImpulse.sigmaPct.toFixed(1)} %`, rationale: 'Propellant batch & nozzle efficiency scatter (ref. 3–5%).' },
          { name: 'Dry rocket mass', active: config.dryMass.enabled, sigma: `±${config.dryMass.sigmaPct.toFixed(1)} %`, rationale: 'Post-assembly weighing uncertainty (ref. 1–3%).' },
          { name: 'Recovery (Chute Cd & Alt)', active: config.recovery.enabled, sigma: `±${config.recovery.sigmaChuteCdPct.toFixed(0)}% / ±${config.recovery.sigmaDeployAltM.toFixed(0)}m`, rationale: 'Canopy inflation scatter & barometric dual-deploy jitter.' },
          { name: 'Launch atmosphere (T & P)', active: config.atmosphere.enabled, sigma: `±${config.atmosphere.sigmaTempC.toFixed(1)}°C / ±${config.atmosphere.sigmaPressHpa.toFixed(0)}hPa`, rationale: 'Diurnal ambient air density shifts at launch pad.' },
        ];
  y = drawVariablesConfigTable(doc, fVarRows, labels, y);

  // 3. Gaussian Probability Table
  y = drawSectionHeading(doc, labels.secGaussian, y);
  const fgRows: GaussianTableRowInput[] = [
    { label: 'Apogeo AGL [m]', nominal: summary.nominalApogeeM, stats: summary.apogeeStats, decimals: 1, floorZero: true },
    { label: 'T. Apogeo [s]', nominal: summary.nominalApogeeTimeS, stats: summary.apogeeTimeStats, decimals: 2, floorZero: true },
    { label: 'Vel. Máx [m/s]', nominal: null, stats: summary.maxVelStats, decimals: 1, floorZero: true },
    { label: 'Vel. Rampa [m/s]', nominal: null, stats: summary.railExitVelStats, decimals: 1, floorZero: true },
    { label: 'Deriva |r| [m]', nominal: summary.nominalDownrangeM, stats: summary.landingDriftStats, decimals: 1, floorZero: true },
  ];
  if (summary.descentRateStats) {
    fgRows.push({
      label: 'Tasa Desc. [m/s]',
      nominal: null,
      stats: summary.descentRateStats,
      decimals: 2,
      floorZero: true,
    });
  }
  drawGaussianStatsTable(doc, fgRows, labels, y);

  // PAGE 2: TRAJECTORY ENVELOPE + XY GROUND DISPERSION MAP
  doc.addPage();
  y = 27;
  y = drawSectionHeading(doc, labels.secCurvesFlight, y);

  const envT = summary.trajectoryEnvelope.map((pt) => ({
    ...pt,
    t: pt.t,
    p10: pt.p10,
    p50: pt.p50,
    p90: pt.p90,
    mean: pt.mean,
    stdDev: pt.stdDev,
    minus1Sigma: pt.minus1Sigma,
    plus1Sigma: pt.plus1Sigma,
    minus2Sigma: pt.minus2Sigma,
    plus2Sigma: pt.plus2Sigma,
    minus3Sigma: pt.minus3Sigma,
    plus3Sigma: pt.plus3Sigma,
    nominal: pt.nominal,
  }));
  const fMaxT = Math.max(1, envT[envT.length - 1]?.t ?? summary.apogeeTimeStats.max * 1.15);
  let fMaxAlt = Math.max(10, summary.apogeeStats.max, summary.nominalApogeeM);
  for (const pt of envT) {
    if (pt.plus3Sigma > fMaxAlt) fMaxAlt = pt.plus3Sigma;
  }

  const trajImg = renderEnvelopePdfChart({
    title: labels.trajChartTitle,
    xLabel: labels.xTimeLabel,
    yLabel: labels.trajYLabel,
    runsXY: summary.runs.map((r) => ({ x: r.trajectory.map((p) => p.t), y: r.trajectory.map((p) => p.h) })),
    envelope: envT,
    nominalXY: { x: summary.nominalTrace.map((p) => p.t), y: summary.nominalTrace.map((p) => p.h) },
    maxT: fMaxT * 1.03,
    maxY: fMaxAlt * 1.08,
    legend: {
      runs: labels.legendRuns,
      mean: labels.legendMean,
      nominal: labels.legendNominal,
      s1: labels.legend1Sigma,
      s2: labels.legend2Sigma,
      s3: labels.legend3Sigma,
    },
  });
  if (trajImg) {
    doc.addImage(trajImg, 'PNG', 14, y, 182, 88);
    y += 94;
  }

  const xyImg = renderFlightGroundMapPdfChart(summary, labels);
  if (xyImg) {
    doc.addImage(xyImg, 'PNG', 14, y, 182, 105);
  }

  // PAGE 3: APOGEE HISTOGRAM + COVARIANCE TABLE
  doc.addPage();
  y = 27;
  y = drawSectionHeading(doc, labels.secHistFlight, y);

  const apoHistImg = renderHistogramPdfChart({
    title: labels.histApogeeTitle,
    xLabel: 'Apogee AGL [m]',
    yLabel: labels.histCountLabel,
    bins: summary.histogramBins,
    stats: summary.apogeeStats,
    nominalVal: summary.nominalApogeeM,
    unit: 'm',
    decimals: 0,
    legendFit: labels.legendGaussianFit,
    legendMean: labels.legendMean,
    legendNominal: labels.legendNominal,
  });
  if (apoHistImg) {
    doc.addImage(apoHistImg, 'PNG', 14, y, 182, 86);
    y += 94;
  }

  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(148, 163, 184);
  doc.rect(14, y, 182, 34, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(sanitizePdfText(labels.downrangeSummaryTitle), 17, y + 6.5);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.6);
  doc.setTextColor(51, 65, 85);
  doc.text(sanitizePdfText(`Centroide Medio μ(E, N): (${gd.meanXM.toFixed(1)} m, ${gd.meanYM.toFixed(1)} m)   |   Nominal: (${gd.nominalXM.toFixed(1)} m, ${gd.nominalYM.toFixed(1)} m)`), 17, y + 13.5);
  doc.text(sanitizePdfText(`Ejes Principales Covarianza 1σ: σ1 = ${gd.sigmaMajorM.toFixed(1)} m  ×  σ2 = ${gd.sigmaMinorM.toFixed(1)} m   (Azimut eje mayor: ${((90 - (gd.angleRad * 180) / Math.PI + 360) % 360).toFixed(0)}°)`), 17, y + 19.8);
  doc.text(sanitizePdfText(`Varianza Total σ² = σ1² + σ2² = ${gd.totalVarM2.toFixed(0)} m²   (σ_total = ${gd.totalStdDevM.toFixed(1)} m)   |   Forma: ${gd.isNearCircular ? 'Circular isotrópica' : 'Elíptica anisotrópica'}`), 17, y + 26.1);
  doc.text(sanitizePdfText(`Zona 50% (CEP): ±${gd.rx50.toFixed(1)} × ±${gd.ry50.toFixed(1)} m   |   Zona 90%: ±${gd.rx90.toFixed(1)} × ±${gd.ry90.toFixed(1)} m`), 17, y + 31.5);

  decorateAllPagesWithChromeAndWatermark(doc, labels, labels.flightTitle, docRef, exportedStr, logoAsset);
  return doc;
}

function triggerPdfDownload(doc: jsPDF, rawFilename: string) {
  const cleaned = rawFilename
    .replace(/\.(pdf)$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\.+$/, '')
    .trim();
  const safeName = `${cleaned || 'HERMES_MonteCarlo'}.pdf`;
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export async function exportChamberMonteCarloPdf(opts: ChamberMcPdfOptions): Promise<void> {
  const logoAsset = await loadCoheterosLogoAsset();
  const doc = buildChamberMonteCarloPdfDocument(opts, logoAsset);
  triggerPdfDownload(doc, opts.filename || `HERMES_Chamber_MonteCarlo_${opts.summary.numRuns}runs`);
}

export async function exportFlightMonteCarloPdf(opts: FlightMcPdfOptions): Promise<void> {
  const logoAsset = await loadCoheterosLogoAsset();
  const doc = buildFlightMonteCarloPdfDocument(opts, logoAsset);
  triggerPdfDownload(doc, opts.filename || `HERMES_Flight_MonteCarlo_${opts.summary.numRuns}runs`);
}
