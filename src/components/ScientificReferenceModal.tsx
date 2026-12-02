/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import {
  ArrowUp,
  BookMarked,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Search,
  X,
} from 'lucide-react';
import { Language } from '../lib/i18n';
import { SimulationMode, TemperatureMode } from '../lib/types';
import { MotorThermochemistryCoverage } from '../lib/thermochemistry';
import {
  CitationFormat,
  HERMES_ORGANIZATION,
  HERMES_SHORT_NAME,
  HERMES_VERSION,
  buildAcademicCitation,
  getProjectLegalLabels,
} from '../lib/projectMetadata';
import {
  ScientificChapterId,
  getScientificReferenceCatalog,
} from '../lib/scientificReference';

interface ScientificReferenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  initialChapterId?: ScientificChapterId;
  simulationMode?: SimulationMode;
  temperatureMode?: TemperatureMode;
  thermoCoverage?: MotorThermochemistryCoverage;
}

interface LatexMathProps {
  math: string;
  displayMode?: boolean;
  className?: string;
}

const LatexMath: React.FC<LatexMathProps> = React.memo(({ math, displayMode = false, className = '' }) => {
  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      return '';
    }
  }, [math, displayMode]);

  if (!html) {
    return <code className={`font-mono text-xs ${className}`}>{math}</code>;
  }

  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
});

LatexMath.displayName = 'LatexMath';

export const ScientificReferenceModal: React.FC<ScientificReferenceModalProps> = ({
  isOpen,
  onClose,
  lang,
  initialChapterId = 'numerical_core',
  simulationMode = 'static',
  temperatureMode = 'constant',
  thermoCoverage,
}) => {
  const catalog = useMemo(() => getScientificReferenceCatalog(lang), [lang]);
  const legal = useMemo(() => getProjectLegalLabels(lang), [lang]);

  const [searchQuery, setSearchQuery] = useState('');
  const [citationFormat, setCitationFormat] = useState<CitationFormat>('bibtex');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeChapterId, setActiveChapterId] = useState<ScientificChapterId>(initialChapterId);

  const folioScrollRef = useRef<HTMLDivElement | null>(null);

  const pick = useCallback(
    <T,>(es: T, en: T, fr: T, it: T): T => {
      if (lang === 'es') return es;
      if (lang === 'fr') return fr;
      if (lang === 'it') return it;
      return en;
    },
    [lang]
  );

  const scrollToTopOfFolio = useCallback(() => {
    setActiveChapterId('numerical_core');
    if (folioScrollRef.current) {
      folioScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const scrollToChapter = useCallback((chapterId: ScientificChapterId, instant = false) => {
    setActiveChapterId(chapterId);
    const el = document.getElementById(`hermes-folio-ch-${chapterId}`);
    if (el) {
      el.scrollIntoView({
        behavior: instant ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    if (initialChapterId && initialChapterId !== 'numerical_core') {
      setActiveChapterId(initialChapterId);
      const timer = window.setTimeout(() => scrollToChapter(initialChapterId, true), 40);
      return () => window.clearTimeout(timer);
    }
    setActiveChapterId('numerical_core');
    if (folioScrollRef.current) {
      folioScrollRef.current.scrollTop = 0;
    }
  }, [isOpen, initialChapterId, scrollToChapter]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog.chapters;
    return catalog.chapters.filter((ch) => {
      const hay = [
        ch.number,
        ch.shortLabel,
        ch.title,
        ch.subtitle,
        ch.overview,
        ch.solverModule,
        ...(ch.equations || []).map(
          (e) =>
            `${e.eqNumber} ${e.label} ${e.formula} ${e.variables} ${e.varList
              .map((v) => `${v.symbolLatex} ${v.unit} ${v.meaning}`)
              .join(' ')}`
        ),
        ...ch.assumptions,
        ...ch.limitations,
        ...(ch.id === 'nomenclature'
          ? catalog.nomenclature.map((n) => `${n.symbol} ${n.symbolLatex} ${n.name} ${n.unit} ${n.notes}`)
          : []),
        ...(ch.id === 'citations'
          ? catalog.bibliography.map((b) => `${b.authors} ${b.title} ${b.details}`)
          : []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [catalog.bibliography, catalog.chapters, catalog.nomenclature, searchQuery]);

  const activeCitationText = useMemo(
    () => buildAcademicCitation(citationFormat),
    [citationFormat]
  );

  const handleCopy = async (text: string, key: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  if (!isOpen) return null;

  const isTempVariable = temperatureMode === 'variable';
  const isTempFallback = isTempVariable && Boolean(thermoCoverage && !thermoCoverage.isComplete);
  const tempStatusText = !isTempVariable
    ? catalog.modeTempConst
    : isTempFallback
      ? catalog.modeTempFallback
      : catalog.modeTempVar;
  const patmStatusText =
    simulationMode === 'coupled' ? catalog.modePatmVar : catalog.modePatmConst;

  const nomenclaturePartA = catalog.nomenclature.filter((r) => r.group === 'chamber');
  const nomenclaturePartB = catalog.nomenclature.filter((r) => r.group === 'flight');

  const backToIndexLabel = pick('Índice', 'Index', 'Sommaire', 'Indice');
  const technicalReportLabel = pick(
    'INFORME TÉCNICO DE MODELADO Y VERIFICACIÓN',
    'TECHNICAL MODELING & VERIFICATION REPORT',
    'RAPPORT TECHNIQUE DE MODÉLISATION ET VÉRIFICATION',
    'RAPPORTO TECNICO DI MODELLAZIONE E VERIFICA'
  );
  const tocIntroLabel = pick(
    'Haz clic en cualquier capítulo para desplazarte directamente por el documento.',
    'Select any chapter below to jump directly within the continuous report.',
    'Cliquez sur un chapitre pour accéder directement à la section dans le rapport.',
    'Fai clic su un capitolo per raggiungere direttamente la sezione nel documento.'
  );
  const backToTopFullLabel = pick(
    'Volver al índice inicial',
    'Back to initial table of contents',
    'Revenir au sommaire initial',
    'Torna all’indice iniziale'
  );

  return (
    <div className="fixed inset-0 z-[75] flex flex-col bg-[#161920]">
      {/* Dark PDF-Viewer Top Bar */}
      <header className="h-13 px-3 sm:px-6 bg-[#1F2430] text-[#F4F4F5] border-b border-[#2E3443] flex items-center justify-between gap-3 shrink-0 shadow-md">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileText className="w-4 h-4 text-[#60A5FA] shrink-0" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#9CA3AF] leading-none">
              <span className="font-semibold text-[#F4F4F5]">
                {HERMES_SHORT_NAME} v{HERMES_VERSION}
              </span>
              <span aria-hidden="true">·</span>
              <span>{HERMES_ORGANIZATION}</span>
              <span aria-hidden="true" className="hidden md:inline">·</span>
              <span className="hidden md:inline truncate text-[#CBD5E1]">
                {activeChapterId
                  ? `${catalog.chapters.find((c) => c.id === activeChapterId)?.number ?? '01'}. ${
                      catalog.chapters.find((c) => c.id === activeChapterId)?.shortLabel ?? ''
                    }`
                  : ''}
              </span>
            </div>
            <h2 className="text-xs sm:text-sm font-semibold tracking-tight text-white truncate mt-0.5">
              {catalog.docTitle}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={scrollToTopOfFolio}
            className="h-8 px-2.5 sm:px-3 rounded border border-[#3B4252] bg-[#282E3D] hover:bg-[#32394B] text-xs font-medium text-[#E5E7EB] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowUp className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
            <span>{backToIndexLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => handleCopy(buildAcademicCitation('bibtex'), 'quick-bib')}
            className="h-8 px-2.5 sm:px-3 rounded border border-[#3B4252] bg-[#282E3D] hover:bg-[#32394B] text-xs font-medium text-[#E5E7EB] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            {copiedKey === 'quick-bib' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{catalog.copySuccessLabel}</span>
              </>
            ) : (
              <>
                <BookMarked className="w-3.5 h-3.5 text-[#60A5FA] shrink-0" />
                <span className="hidden sm:inline">{catalog.quickBibtexLabel}</span>
                <span className="sm:hidden">BibTeX</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded border border-[#3B4252] bg-[#282E3D] hover:bg-[#32394B] text-[#CBD5E1] hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Continuous Single-Folio Scrollable PDF Sheet */}
      <div
        ref={folioScrollRef}
        className="flex-1 min-h-0 overflow-y-auto px-2 sm:px-6 lg:px-10 py-5 sm:py-8"
      >
        <article
          role="document"
          aria-label={catalog.docTitle}
          className="w-full max-w-[850px] mx-auto bg-white text-[#18181B] px-6 sm:px-12 md:px-16 py-8 sm:py-12 rounded-[3px] shadow-[0_24px_64px_rgba(0,0,0,0.65)] border border-[#E4E4E7]"
        >
          {/* ================= REPORT COVER HEADER ================= */}
          <header className="pb-6 mb-7 border-b-2 border-[#18181B]">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tracking-wider text-[#52525B] uppercase mb-2.5">
              <span>{technicalReportLabel}</span>
              <span>
                {HERMES_SHORT_NAME} v{HERMES_VERSION} · {HERMES_ORGANIZATION}
              </span>
            </div>

            <h1 className="font-serif text-2xl sm:text-[31px] font-bold leading-tight text-[#09090B] tracking-tight">
              {catalog.docTitle}
            </h1>
            <p className="mt-2 text-sm text-[#52525B] leading-relaxed">
              {catalog.docSubtitle}
            </p>

            {/* Unboxed active workspace physics summary line */}
            <div className="mt-4 pt-3 border-t border-[#E4E4E7] flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#3F3F46]">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#71717A]">
                {catalog.activeContextTitle}:
              </span>
              <span>
                <span className="text-[#52525B]">{catalog.modeTempLabel}: </span>
                <strong
                  className={`font-mono font-semibold ${
                    isTempFallback
                      ? 'text-[#B45309]'
                      : isTempVariable
                        ? 'text-[#1D4ED8]'
                        : 'text-[#18181B]'
                  }`}
                >
                  {tempStatusText}
                </strong>
              </span>
              <span>
                <span className="text-[#52525B]">{catalog.modePatmLabel}: </span>
                <strong
                  className={`font-mono font-semibold ${
                    simulationMode === 'coupled' ? 'text-[#1D4ED8]' : 'text-[#18181B]'
                  }`}
                >
                  {patmStatusText}
                </strong>
              </span>
            </div>
          </header>

          {/* ================= INITIAL TABLE OF CONTENTS (ÍNDICE) ================= */}
          <section aria-labelledby="hermes-toc-heading" className="mb-11 pb-8 border-b border-[#D4D4D8]">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-4">
              <div>
                <h2
                  id="hermes-toc-heading"
                  className="font-serif text-lg sm:text-xl font-bold text-[#09090B]"
                >
                  {catalog.tocLabel}
                </h2>
                <p className="text-xs text-[#52525B] mt-0.5">{tocIntroLabel}</p>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={catalog.searchPlaceholder}
                  className="w-full h-8 pl-8 pr-7 border-b border-[#D4D4D8] focus:border-[#1D4ED8] bg-transparent text-xs text-[#18181B] placeholder:text-[#A1A1AA] focus:outline-none transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear filter"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[11px] text-[#71717A] hover:text-[#18181B] px-1 cursor-pointer"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            <nav aria-label={catalog.tocLabel} className="space-y-1.5">
              {filteredChapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => scrollToChapter(ch.id)}
                  className="group w-full flex items-baseline gap-2.5 py-1 text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
                >
                  <span className="font-mono text-xs font-bold text-[#1D4ED8] w-6 shrink-0 tabular-nums">
                    {ch.number}.
                  </span>
                  <span className="text-[13.5px] font-medium text-[#18181B] group-hover:text-[#1D4ED8] truncate">
                    {ch.title}
                  </span>
                  <span
                    aria-hidden="true"
                    className="flex-1 border-b border-dotted border-[#D4D4D8] mb-1 min-w-[16px]"
                  />
                  <span className="hidden sm:inline font-mono text-[11px] text-[#71717A] shrink-0">
                    {ch.solverModule}
                  </span>
                </button>
              ))}
              {filteredChapters.length === 0 && (
                <p className="py-3 text-xs text-[#71717A] italic">
                  {pick(
                    'No hay capítulos que coincidan con ese término.',
                    'No chapters match your filter.',
                    'Aucun chapitre ne correspond à ce filtre.',
                    'Nessun capitolo corrisponde al filtro.'
                  )}
                </p>
              )}
            </nav>
          </section>

          {/* ================= CONTINUOUS CHAPTERS 01–09 ================= */}
          <div className="space-y-12">
            {catalog.chapters.map((chapter) => (
              <section
                key={chapter.id}
                id={`hermes-folio-ch-${chapter.id}`}
                className="scroll-mt-6 pb-9 border-b border-[#E4E4E7] last:border-b-0 last:pb-2"
              >
                {/* Chapter Heading */}
                <div className="mb-4 pb-2.5 border-b border-[#D4D4D8]">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-[11px] font-mono text-[#71717A] mb-1">
                    <span>
                      {catalog.pageWord.toUpperCase()} {chapter.number}
                      {chapter.isOptionalModule ? ` · ${chapter.isOptionalModule}` : ''}
                    </span>
                    <span>{chapter.solverModule}</span>
                  </div>
                  <h2 className="font-serif text-xl sm:text-[23px] font-bold text-[#09090B] leading-snug">
                    {chapter.number}. {chapter.title}
                  </h2>
                  <p className="text-[13px] text-[#52525B] mt-1 leading-relaxed">
                    {chapter.subtitle}
                  </p>
                </div>

                {/* Chapter Prose Overview */}
                <p className="font-serif text-[15px] sm:text-[15.5px] leading-[1.78] text-[#27272A] text-pretty mb-5">
                  {chapter.overview}
                </p>

                {/* Unboxed Equations Directly in Text Flow (Chapters 01–07) */}
                {chapter.equations && chapter.equations.length > 0 && (
                  <div className="space-y-6 my-5">
                    {chapter.equations.map((eq, idx) => (
                      <div key={idx} className="space-y-1.5">
                        <p className="text-[13px] font-semibold text-[#18181B]">
                          {eq.eqNumber}. {eq.label}
                        </p>

                        {/* Equation placed directly on the white page with right-aligned equation number */}
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2 text-[#09090B]">
                          <div className="min-w-0 text-center overflow-x-auto py-0.5 [&_.katex-display]:my-0 [&_.katex-display]:max-w-full [&_.katex]:text-[0.86em] sm:[&_.katex]:text-[0.98em]">
                            <LatexMath math={eq.latexFormula} displayMode />
                          </div>
                          <span className="font-mono text-xs text-[#52525B] tabular-nums shrink-0 pl-2">
                            ({eq.eqNumber})
                          </span>
                        </div>

                        {eq.varList && eq.varList.length > 0 ? (
                          <div className="pt-0.5 space-y-1.5">
                            <p className="text-[11px] font-mono uppercase tracking-wider text-[#71717A]">
                              {catalog.whereLabel}
                            </p>
                            <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-7 gap-y-1.5 text-[12.5px] leading-[1.55]">
                              {eq.varList.map((v, vIdx) => (
                                <div key={vIdx} className="flex items-baseline gap-2 min-w-0">
                                  <dt className="shrink-0 text-[#1E3A8A] [&_.katex]:text-[0.95em]">
                                    <LatexMath math={v.symbolLatex} />
                                  </dt>
                                  <dd className="text-[#3F3F46] min-w-0">
                                    <span className="font-mono text-[11px] text-[#52525B] mr-1.5">
                                      [{v.unit}]
                                    </span>
                                    <span>{v.meaning}</span>
                                  </dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        ) : (
                          <p className="text-[12.5px] leading-[1.68] text-[#52525B]">
                            {eq.variables}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Assumptions & Limitations Integrated Cleanly in Prose */}
                {(chapter.assumptions.length > 0 || chapter.limitations.length > 0) && (
                  <div className="mt-6 space-y-4">
                    {chapter.assumptions.length > 0 && (
                      <div>
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1E3A8A] mb-2">
                          {catalog.sectionAssumptions}
                        </h3>
                        <ol className="space-y-1.5 pl-4 text-[13.5px] leading-[1.7] text-[#27272A] list-decimal marker:font-mono marker:text-xs marker:text-[#1E3A8A]">
                          {chapter.assumptions.map((item, i) => (
                            <li key={i} className="pl-1">
                              {item}
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {chapter.limitations.length > 0 && (
                      <div>
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#9A3412] mb-2">
                          {catalog.sectionLimitations}
                        </h3>
                        <ul className="space-y-1.5 text-[13.5px] leading-[1.7] text-[#27272A]">
                          {chapter.limitations.map((item, i) => (
                            <li key={i} className="flex items-start gap-2.5">
                              <span className="font-mono text-xs font-bold text-[#9A3412] mt-0.5 shrink-0">
                                —
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Chapter 08: Full Academic Booktabs Nomenclature Tables */}
                {chapter.id === 'nomenclature' && (
                  <div className="mt-5 space-y-7">
                    {[
                      { title: catalog.nomenclaturePartATitle, rows: nomenclaturePartA },
                      { title: catalog.nomenclaturePartBTitle, rows: nomenclaturePartB },
                    ].map((group, gIdx) => (
                      <div key={gIdx} className="space-y-2">
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1E3A8A]">
                          {group.title}
                        </h3>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse text-xs border-t-2 border-b-2 border-[#18181B]">
                            <thead>
                              <tr className="border-b border-[#52525B] text-[#09090B]">
                                <th className="py-2 pr-3 font-semibold whitespace-nowrap">
                                  {catalog.nomenclatureCols.symbol}
                                </th>
                                <th className="py-2 px-3 font-semibold">
                                  {catalog.nomenclatureCols.name}
                                </th>
                                <th className="py-2 px-3 font-mono font-semibold whitespace-nowrap">
                                  {catalog.nomenclatureCols.unit}
                                </th>
                                <th className="py-2 pl-3 font-semibold hidden sm:table-cell">
                                  {catalog.nomenclatureCols.notes}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E4E4E7]">
                              {group.rows.map((row, rIdx) => (
                                <tr key={rIdx}>
                                  <td className="py-2 pr-3 text-[#1E3A8A] whitespace-nowrap align-top">
                                    <LatexMath math={row.symbolLatex} />
                                  </td>
                                  <td className="py-2 px-3 text-[#18181B] align-top">
                                    <div className="font-medium">{row.name}</div>
                                    <div className="text-[11px] text-[#52525B] sm:hidden mt-0.5">
                                      {row.notes}
                                    </div>
                                  </td>
                                  <td className="py-2 px-3 font-mono text-[11px] text-[#3F3F46] whitespace-nowrap tabular-nums align-top">
                                    {row.unit}
                                  </td>
                                  <td className="py-2 pl-3 text-[11.5px] text-[#52525B] hidden sm:table-cell align-top">
                                    {row.notes}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Chapter 09: Citations & Verified Bibliography */}
                {chapter.id === 'citations' && (
                  <div className="mt-5 space-y-8">
                    {/* Citation Generator Subsection */}
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1E3A8A]">
                          {catalog.citationFormatsTitle}
                        </h3>
                        <div className="flex items-center gap-1 border-b border-[#D4D4D8]">
                          {(['bibtex', 'ieee', 'apa'] as CitationFormat[]).map((fmt) => (
                            <button
                              key={fmt}
                              type="button"
                              onClick={() => setCitationFormat(fmt)}
                              className={`px-2.5 py-1 text-[11px] font-mono font-semibold uppercase transition-colors cursor-pointer whitespace-nowrap border-b-2 -mb-px ${
                                citationFormat === fmt
                                  ? 'border-[#1D4ED8] text-[#1D4ED8]'
                                  : 'border-transparent text-[#71717A] hover:text-[#18181B]'
                              }`}
                            >
                              {fmt === 'apa' ? 'APA 7' : fmt === 'ieee' ? 'IEEE' : 'BibTeX'}
                            </button>
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-[#52525B] leading-relaxed">
                        {catalog.citationIntro}
                      </p>

                      <pre className="py-3 px-4 bg-[#FAFAFA] border-l-2 border-[#1D4ED8] font-mono text-[11.5px] text-[#18181B] leading-relaxed whitespace-pre-wrap break-words">
                        {activeCitationText}
                      </pre>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-[11px] font-mono text-[#71717A]">
                          {legal.brandLine}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(activeCitationText, `cit-${citationFormat}`)}
                          className="h-8 px-3.5 rounded bg-[#18181B] text-white hover:bg-[#27272A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {copiedKey === `cit-${citationFormat}` ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                              <span>{catalog.copySuccessLabel}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5 shrink-0" />
                              <span>{catalog.copyBtnLabel}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Numbered Verified Literature */}
                    <div className="space-y-3">
                      <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#1E3A8A] border-b border-[#D4D4D8] pb-1.5">
                        {catalog.referencesTitle}
                      </h3>

                      <ol className="space-y-3 text-xs">
                        {catalog.bibliography.map((ref, idx) => (
                          <li key={idx} className="space-y-0.5 leading-relaxed">
                            <div className="text-[#18181B]">
                              <span className="font-mono font-bold text-[#1D4ED8] mr-2 tabular-nums">
                                [{idx + 1}]
                              </span>
                              <span className="font-semibold">{ref.authors}</span> ({ref.year}).{' '}
                              <span className="italic">{ref.title}</span>.
                            </div>
                            <p className="text-[11.5px] text-[#52525B] pl-7 leading-relaxed">
                              {ref.details}
                            </p>
                            {(ref.identifier || ref.url) && (
                              <div className="pl-7 flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#71717A]">
                                {ref.identifier && <span>{ref.identifier}</span>}
                                {ref.identifier && ref.url && <span aria-hidden="true">·</span>}
                                {ref.url && (
                                  <a
                                    href={ref.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline"
                                  >
                                    <span>{ref.url}</span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                )}
                              </div>
                            )}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                )}
              </section>
            ))}
          </div>

          {/* ================= REPORT COLOPHON & BACK TO INDEX ================= */}
          <footer className="mt-10 pt-6 border-t-2 border-[#18181B] space-y-3 text-xs text-[#52525B]">
            <div className="space-y-1">
              <p className="font-semibold text-[#18181B]">{legal.responsibleUseTitle}</p>
              <p className="leading-relaxed">{legal.responsibleUseBody}</p>
            </div>
            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#71717A]">
              <span>
                {legal.brandLine} · {legal.licenseBody}
              </span>
              <button
                type="button"
                onClick={scrollToTopOfFolio}
                className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-semibold cursor-pointer shrink-0"
              >
                <ArrowUp className="w-3.5 h-3.5" />
                <span>{backToTopFullLabel}</span>
              </button>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
};
