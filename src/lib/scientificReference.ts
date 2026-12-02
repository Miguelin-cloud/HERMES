/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import { Language } from './i18n';

export type ScientificChapterId =
  | 'numerical_core'
  | 'grain_geometry'
  | 'internal_ballistics'
  | 'thermochemistry'
  | 'nozzle_flow'
  | 'flight_patm'
  | 'structure_optimization'
  | 'nomenclature'
  | 'citations';

export interface ScientificVariableDef {
  symbolLatex: string;
  unit: string;
  meaning: string;
}

export interface ScientificEquationBlock {
  eqNumber: string;
  label: string;
  formula: string; // Readable plain text for search indexing
  latexFormula: string; // Authentic KaTeX LaTeX expression
  variables: string; // Plain-text summary for search indexing & fallback
  varList: ScientificVariableDef[];
}

export interface NomenclatureRow {
  symbol: string;
  symbolLatex: string;
  name: string;
  unit: string;
  notes: string;
  group: 'chamber' | 'flight';
}

export interface ScientificReferenceBookItem {
  authors: string;
  year: string;
  title: string;
  details: string;
  identifier?: string;
  url?: string;
}

export interface ScientificChapterContent {
  id: ScientificChapterId;
  number: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  solverModule: string;
  overview: string;
  equations?: ScientificEquationBlock[];
  assumptions: string[];
  limitations: string[];
  isOptionalModule?: 'T0(t)' | 'Patm(h)';
}

export interface ScientificReferenceCatalog {
  docTitle: string;
  docSubtitle: string;
  bookEditionLine: string;
  searchPlaceholder: string;
  tocLabel: string;
  prevPageLabel: string;
  nextPageLabel: string;
  pageWord: string;
  ofWord: string;
  leftPageTag: string;
  rightPageTag: string;
  activeContextTitle: string;
  modeTempLabel: string;
  modePatmLabel: string;
  modeTempVar: string;
  modeTempConst: string;
  modeTempFallback: string;
  modePatmVar: string;
  modePatmConst: string;
  sectionFormulation: string;
  sectionAssumptions: string;
  sectionLimitations: string;
  whereLabel: string;
  quickBibtexLabel: string;
  copySuccessLabel: string;
  copyBtnLabel: string;
  citationFormatsTitle: string;
  citationIntro: string;
  referencesTitle: string;
  nomenclaturePartATitle: string;
  nomenclaturePartBTitle: string;
  nomenclatureCols: { symbol: string; name: string; unit: string; notes: string };
  chapters: ScientificChapterContent[];
  nomenclature: NomenclatureRow[];
  bibliography: ScientificReferenceBookItem[];
}

export function getScientificReferenceCatalog(lang: Language): ScientificReferenceCatalog {
  const isEs = lang === 'es';
  const isFr = lang === 'fr';
  const isIt = lang === 'it';

  const pick = <T,>(es: T, en: T, fr: T, it: T): T => {
    if (isEs) return es;
    if (isFr) return fr;
    if (isIt) return it;
    return en;
  };

  const chapters: ScientificChapterContent[] = [
    {
      id: 'numerical_core',
      number: '01',
      shortLabel: pick('Núcleo', 'Core', 'Noyau', 'Nucleo'),
      solverModule: 'simulator.ts',
      title: pick(
        'Arquitectura Numérica e Integración Temporal',
        'Numerical Architecture & Time Integration',
        'Architecture Numérique et Intégration Temporelle',
        'Architettura Numerica e Integrazione Temporale'
      ),
      subtitle: pick(
        'Marcha temporal discreta Δt, fase de combustión activa y vaciado post-combustión (blowdown)',
        'Discrete time marching Δt, active burn loop, and post-burn chamber blowdown',
        'Marche temporelle discrète Δt, combustion active et vidange post-combustion',
        'Marcia temporale discreta Δt, combustione attiva e svuotamento post-combustione'
      ),
      overview: pick(
        'El núcleo de HERMES resuelve la evolución temporal del motor mediante integración secuencial en pasos discretos uniformes Δt. Durante la combustión activa evalúa la regresión geométrica de cada bloque, la generación másica de gases, las propiedades termodinámicas de mezcla y la conservación analítica de masa gaseosa en cámara hasta el agotamiento del propulsante (m_prop < 10⁻⁵ kg o A_b ≤ 10⁻⁹ mm²). Posteriormente integra el vaciado físico de cámara (blowdown) hasta que la sobrepresión manométrica desciende a P₀ − P_atm ≤ 0.01 MPa.',
        'The HERMES solver marches motor state forward in uniform discrete steps Δt. During active combustion it evaluates per-grain geometric regression, gas mass generation, mixture gas properties, and analytical chamber gas mass conservation until propellant depletion (m_prop < 10⁻⁵ kg or A_b ≤ 10⁻⁹ mm²). It then integrates physical chamber blowdown until gauge overpressure drops to P₀ − P_atm ≤ 0.01 MPa.',
        'Le noyau HERMES intègre l’état du moteur par pas temporels uniformes Δt. En combustion active, il évalue la régression de chaque bloc, le débit massique généré, les propriétés du mélange et le bilan analytique de masse gazeuse jusqu’à épuisement (m_prop < 10⁻⁵ kg ou A_b ≤ 10⁻⁹ mm²), puis simule la vidange jusqu’à P₀ − P_atm ≤ 0.01 MPa.',
        'Il risolutore HERMES integra lo stato del motore a passi temporali uniformi Δt. In combustione attiva valuta la regressione geometrica, la portata gassosa generata, le proprietà della miscela e il bilancio analitico di massa gassosa fino all’esaurimento (m_prop < 10⁻⁵ kg o A_b ≤ 10⁻⁹ mm²), proseguendo con lo svuotamento fino a P₀ − P_atm ≤ 0.01 MPa.'
      ),
      equations: [
        {
          eqNumber: '1.1',
          label: pick('Discretización temporal y criterios de parada', 'Time Discretization & Termination Criteria', 'Discrétisation temporelle et critères d’arrêt', 'Discretizzazione temporale e criteri di arresto'),
          formula: 't_k = k·Δt,   x_g(t_k) = Σ r_g(P_0^{(j-1)}, A_duct/A_{t,0})·Δt   [m_prop ≥ 10⁻⁵ kg, A_b > 10⁻⁹ mm²]',
          latexFormula: String.raw`\begin{aligned} t_k &= k\,\Delta t \\[4pt] x_g(t_k) &= \sum_{j=1}^{k} r_g\!\left(P_0^{(j-1)},\, \frac{A_{\text{duct}}}{A_{t,0}}\right)\Delta t \end{aligned}`,
          variables: 't_k [s], k [-], Δt [s], x_g [mm], r_g [mm/s], P_0^{(j-1)} [MPa], A_duct/A_{t,0} [-], m_prop [kg], A_b [mm²], P_atm [MPa]',
          varList: [
            { symbolLatex: String.raw`t_k`, unit: 's', meaning: pick('Instante discreto de simulación en el paso k', 'Discrete simulation timestamp at step k', 'Instant discret de simulation au pas k', 'Istante discreto di simulazione al passo k') },
            { symbolLatex: String.raw`k`, unit: '—', meaning: pick('Índice entero de paso (máx. 2×10⁶ en combustión o 600 s)', 'Integer step index (capped at 2×10⁶ burn steps or 600 s)', 'Indice entier du pas (plafond 2×10⁶ pas ou 600 s)', 'Indice intero del passo (max 2×10⁶ passi o 600 s)') },
            { symbolLatex: String.raw`\Delta t`, unit: 's', meaning: pick('Paso de integración uniforme definido por el usuario (típ. 0.001–0.005 s)', 'Uniform user-defined integration step (typical 0.001–0.005 s)', 'Pas d’intégration uniforme défini par l’utilisateur (typ. 0.001–0.005 s)', 'Passo di integrazione uniforme definito dall’utente (tip. 0.001–0.005 s)') },
            { symbolLatex: String.raw`x_g(t_k)`, unit: 'mm', meaning: pick('Espesor acumulado quemado del bloque g hasta t_k', 'Accumulated burned web depth of grain group g at t_k', 'Épaisseur cumulée brûlée du bloc g à l’instant t_k', 'Spessore cumulato bruciato del grano g all’istante t_k') },
            { symbolLatex: String.raw`r_g`, unit: 'mm/s', meaning: pick('Velocidad lineal de regresión del bloque g (Ec. 3.1)', 'Linear burn rate of grain g (Eq. 3.1)', 'Vitesse linéaire de régression du bloc g (Éq. 3.1)', 'Velocità lineare di regressione del grano g (Eq. 3.1)') },
            { symbolLatex: String.raw`P_0^{(j-1)}`, unit: 'MPa', meaning: pick('Presión total absoluta en cámara del paso previo j−1', 'Chamber absolute total pressure from prior step j−1', 'Pression totale absolue en chambre au pas précédent j−1', 'Pressione totale assoluta in camera al passo precedente j−1') },
            { symbolLatex: String.raw`A_{\text{duct}}/A_{t,0}`, unit: '—', meaning: pick('Razón instantánea entre área de paso libre y garganta inicial (mm²/mm²)', 'Instantaneous port flow area to initial throat area ratio (mm²/mm²)', 'Rapport instantané section de passage sur col initial (mm²/mm²)', 'Rapporto istantaneo area di passaggio su gola iniziale (mm²/mm²)') },
            { symbolLatex: String.raw`m_{\text{prop}},\, A_b`, unit: 'kg, mm²', meaning: pick('Masa y área activas; parada activa si m_prop < 10⁻⁵ kg o A_b ≤ 10⁻⁹ mm²; blowdown termina si P₀ − P_atm ≤ 0.01 MPa', 'Active propellant mass & burn area; burn stops at m_prop < 10⁻⁵ kg or A_b ≤ 10⁻⁹ mm²; blowdown ends at P₀ − P_atm ≤ 0.01 MPa', 'Masse et surface actives ; arrêt à m_prop < 10⁻⁵ kg ou A_b ≤ 10⁻⁹ mm² ; vidange arrêtée à P₀ − P_atm ≤ 0.01 MPa', 'Massa e area attive; arresto a m_prop < 10⁻⁵ kg o A_b ≤ 10⁻⁹ mm²; svuotamento terminato per P₀ − P_atm ≤ 0.01 MPa') },
          ],
        },
        {
          eqNumber: '1.2',
          label: pick('Impulso Total, Empuje Medio, Isp y Presión Media', 'Total Impulse, Average Thrust, Isp & Mean Pressure', 'Impulsion Totale, Poussée Moyenne, Isp et Pression Moyenne', 'Impulso Totale, Spinta Media, Isp e Pressione Media'),
          formula: 'I_t = ∫ F_TTI(t) dt ≈ Σ ½(F_k + F_{k-1})·Δt,   F_med = I_t / t_burn,   I_sp = I_t / (m_{prop,0}·g_0),   P_med,gage = (1/N_burn) Σ P_{0,gage,k}',
          latexFormula: String.raw`\begin{aligned} I_t &= \int_{0}^{t_{\text{end}}} F_{\text{TTI}}(t)\,dt \approx \sum_{k=1}^{N_t} \frac{F_k + F_{k-1}}{2}\,\Delta t \\[4pt] F_{\text{med}} &= \frac{I_t}{t_{\text{burn}}}, \qquad I_{\text{sp}} = \frac{I_t}{m_{\text{prop},0}\,g_0}, \qquad P_{\text{med,gage}} = \frac{1}{N_{\text{burn}}}\sum_{k \in \mathcal{B}} P_{0,\text{gage},k} \end{aligned}`,
          variables: 'I_t [N·s], F_TTI / F_k [N], t_end [s], N_t [-], F_med [N], t_burn [s], I_sp [s], m_prop,0 [kg], g_0 = 9.80665 m/s², P_med,gage [MPa], N_burn [-]',
          varList: [
            { symbolLatex: String.raw`I_t`, unit: 'N·s', meaning: pick('Impulso total por regla del trapecio (clasifica el motor NAR/TRA en clases 0, A–Q)', 'Total impulse via trapezoidal quadrature (assigns NAR/TRA motor class 0, A–Q)', 'Impulsion totale par méthode des trapèzes (classe NAR/TRA 0, A–Q)', 'Impulso totale con regola dei trapezi (classe motore NAR/TRA 0, A–Q)') },
            { symbolLatex: String.raw`F_{\text{TTI}},\, F_k`, unit: 'N', meaning: pick('Empuje canónico TTI continuo y en el instante discreto k', 'Canonical TTI thrust continuously and at discrete step k', 'Poussée canonique TTI continue et au pas discret k', 'Spinta canonica TTI continua e al passo discreto k') },
            { symbolLatex: String.raw`t_{\text{end}},\, N_t`, unit: 's, —', meaning: pick('Fin de blowdown y total de pasos (t_fin indica el último instante con F_TTI > 1 N)', 'End of blowdown and total steps (t_fin marks last frame with F_TTI > 1 N)', 'Fin de vidange et nombre total de pas (t_fin marque le dernier instant F_TTI > 1 N)', 'Fine svuotamento e passi totali (t_fin indica l’ultimo istante F_TTI > 1 N)') },
            { symbolLatex: String.raw`F_{\text{med}},\, t_{\text{burn}}`, unit: 'N, s', meaning: pick('Empuje medio y duración de combustión activa (usa t_fin si t_burn = 0)', 'Average thrust and active burning duration (uses t_fin fallback if t_burn = 0)', 'Poussée moyenne et durée de combustion active (repli sur t_fin si t_burn = 0)', 'Spinta media e durata di combustione attiva (usa t_fin se t_burn = 0)') },
            { symbolLatex: String.raw`I_{\text{sp}},\, m_{\text{prop},0}`, unit: 's, kg', meaning: pick('Impulso específico total efectivo y masa inicial total de propulsante', 'Total effective specific impulse and initial total propellant mass', 'Impulsion spécifique effective totale et masse initiale totale de propergol', 'Impulso specifico effettivo totale e massa iniziale totale di propellente') },
            { symbolLatex: String.raw`g_0`, unit: 'm/s²', meaning: pick('Aceleración gravitatoria estándar fija en 9.80665 m/s²', 'Standard gravitational acceleration fixed at 9.80665 m/s²', 'Accélération gravitationnelle standard fixée à 9.80665 m/s²', 'Accelerazione gravitazionale standard fissata a 9.80665 m/s²') },
            { symbolLatex: String.raw`P_{\text{med,gage}},\, N_{\text{burn}}`, unit: 'MPa, —', meaning: pick('Promedio aritmético de presión manométrica sobre los N_burn pasos activos ℬ', 'Arithmetic mean of gauge chamber pressure across the N_burn active burn steps ℬ', 'Moyenne arithmétique de pression relative sur les N_burn pas actifs ℬ', 'Media aritmetica della pressione relativa sui N_burn passi attivi ℬ') },
          ],
        },
      ],
      assumptions: [
        pick(
          'Estado termodinámico concentrado (0D) espacialmente uniforme en el volumen libre instantáneo de cámara V_free(t).',
          'Spatially uniform 0D lumped chamber state inside instantaneous free chamber volume V_free(t).',
          'État thermodynamique concentré (0D) spatialement uniforme dans le volume libre instantané V_free(t).',
          'Stato termodinamico concentrato 0D spazialmente uniforme nel volume libero istantaneo V_free(t).'
        ),
        pick(
          'Encendido idealizado desde equilibrio ambiental local P_0(0) = P_atm,0 sin modelar la adición másica ni el retraso térmico de una carga pirotécnica de ignición.',
          'Idealized ignition starting from local ambient equilibrium P_0(0) = P_atm,0 without an explicit pyrotechnic igniter mass pulse or thermal ignition lag.',
          'Allumage idéalisé depuis P_0(0) = P_atm,0 sans débit ni délai thermique explicite d’allumeur pyrotechnique.',
          'Accensione idealizzata da P_0(0) = P_atm,0 senza impulso di massa o ritardo termico esplicito dell’accenditore.'
        ),
        pick(
          'Cotas de seguridad numérica fijadas en t ≤ 600 s, 2.0×10⁶ pasos de combustión y 2.5×10⁶ pasos totales (incluyendo blowdown).',
          'Numerical termination ceilings fixed at t ≤ 600 s, 2.0×10⁶ burn steps, and 2.5×10⁶ total steps (including blowdown).',
          'Plafonds numériques fixés à t ≤ 600 s, 2.0×10⁶ pas de combustion et 2.5×10⁶ pas totaux.',
          'Limiti numerici di sicurezza fissati a t ≤ 600 s, 2.0×10⁶ passi di combustione e 2.5×10⁶ passi totali.'
        ),
      ],
      limitations: [
        pick(
          'No resuelve ondas acústicas longitudinales o tangenciales (inestabilidades de alta frecuencia) ni caídas axiales de presión en relaciones L/D extremas.',
          'Does not resolve longitudinal or tangential acoustic pressure waves (high-frequency combustion instabilities) or axial pressure gradients in extreme L/D chambers.',
          'Ne résout pas les ondes acoustiques longitudinales/tangentielles ni les gradients axiaux de pression à très grand L/D.',
          'Non risolve onde acustiche longitudinali/tangenziali né cadute di pressione assiali per rapporti L/D estremi.'
        ),
        pick(
          'Pasos temporales elevados (Δt > 0.02 s) amortiguan picos de presión transitorios y transiciones abruptas de área en granos tipo estrella o finocyl.',
          'Excessively large time steps (Δt > 0.02 s) smear sharp ignition transients and rapid geometric transitions in star or finocyl grains.',
          'Un pas Δt > 0.02 s lisse les pics transitoires et les discontinuités géométriques rapides.',
          'Passi Δt > 0.02 s attenuano i picchi transitori e le transizioni geometriche rapide.'
        ),
      ],
    },
    {
      id: 'grain_geometry',
      number: '02',
      shortLabel: pick('Grano', 'Grains', 'Blocs', 'Grani'),
      solverModule: 'grains/*',
      title: pick(
        'Geometría de Grano y Regresión Superficial',
        'Propellant Grain Geometry & Surface Regression',
        'Géométrie des Blocs et Régression de Surface',
        'Geometria dei Grani e Regressione Superficiale'
      ),
      subtitle: pick(
        '9 módulos paramétricos y offsetting booleano exacto Clipper2 (interpolación PCHIP C¹) para perfiles 2D',
        '9 parametric modules and exact Clipper2 polygon offsetting (C¹ PCHIP interpolation) for complex & custom 2D sections',
        '9 modules paramétriques et décalage booléen exact Clipper2 (interpolation PCHIP C¹) pour profils 2D',
        '9 moduli parametrici e offsetting booleano esatto Clipper2 (interpolazione PCHIP C¹) per sezioni 2D'
      ),
      overview: pick(
        'HERMES modela bloques multicarga combinando BATES y Sólido (fórmulas analíticas cerradas) con 7 geometrías complejas (Estrella, Finocyl, Moonburner, C-Slot, D-Grain, Rod & Tube y Wagon Wheel) y perfiles 2D dibujados por el usuario (Custom Sketch). Estas geometrías complejas se precalculan mediante desplazamiento normal isotrópico entero en Clipper2 y se evalúan con interpolación cúbica monótona PCHIP C¹, respetando el diámetro interior útil tras descontar liner térmico e inhibidor exterior.',
        'HERMES models multi-grain stacks combining closed-form analytical BATES/Solid grains with 7 complex geometries (Star, Finocyl, Moonburner, C-Slot, D-Grain, Rod & Tube, Wagon Wheel) and user-drawn 2D cross-sections (Custom Sketch). Complex profiles execute exact integer-coordinate isotropic polygon offsetting (Clipper2) evaluated via C¹ monotone PCHIP interpolation, bounded by usable casing bore after liner and outer inhibitor deduction.',
        'HERMES combine BATES et End-Burner analytiques avec 7 géométries complexes (Étoile, Finocyl, Moonburner, C-Slot, D-Grain, Rod & Tube, Wagon Wheel) et des profils libres 2D (Custom Sketch) résolus par décalage exact Clipper2 et interpolation PCHIP C¹, bornés par le diamètre utile.',
        'HERMES combina BATES e End-Burner analitici con 7 geometrie complesse (Stella, Finocyl, Moonburner, C-Slot, D-Grain, Rod & Tube, Wagon Wheel) e profili 2D liberi risolti con offsetting esatto Clipper2 e interpolazione PCHIP C¹, entro il diametro utile.'
      ),
      equations: [
        {
          eqNumber: '2.1',
          label: pick('Área total de combustión, Klemmung y diámetro útil', 'Total Burning Area, Klemmung Ratio & Usable Bore', 'Surface en combustion, rapport Kn et diamètre utile', 'Area di combustione, rapporto Kn e diametro utile'),
          formula: 'A_b,g(x_g) = A_bc + A_be + A_bs,   K_n(t) = Σ A_b,g(t) / A_t(t),   D_avail = D_c − 2 t_liner − 2 t_inhib',
          latexFormula: String.raw`\begin{aligned} A_{b,g}(x_g) &= A_{bc} + A_{be} + A_{bs}, \qquad K_n(t) = \frac{\sum_g A_{b,g}(t)}{A_t(t)} \\[4pt] D_{\text{avail}} &= D_c - 2\,t_{\text{liner}} - 2\,t_{\text{inhib}} \end{aligned}`,
          variables: 'A_{b,g} [mm²], A_bc [mm²] (ci∈{0,1}), A_be [mm²] (ei∈{0,1}), A_bs [mm²] (osi∈{0,1}), K_n [-], A_t [mm²], D_avail [mm], D_c [mm], t_liner [mm], t_inhib [mm]',
          varList: [
            { symbolLatex: String.raw`A_{b,g}(x_g)`, unit: 'mm²', meaning: pick('Área activa total del bloque g incluyendo sus N_seg segmentos (L = N_seg·(L₀ − 2 e_i x_g))', 'Total burning area of grain group g summed across its N_seg equal segments', 'Surface active totale du bloc g incluant ses N_seg segments égaux', 'Area attiva totale del grano g sommata sui suoi N_seg segmenti uguali') },
            { symbolLatex: String.raw`A_{bc}`, unit: 'mm²', meaning: pick('Superficie del canal o núcleo interno (c_i = 1 quema, c_i = 0 inhibida; 0 en grano Sólido)', 'Inner port/core burning area (c_i = 1 active, c_i = 0 inhibited; 0 for Solid)', 'Surface du canal interne (c_i = 1 actif, c_i = 0 inhibé ; 0 pour bloc plein)', 'Superficie del canale interno (c_i = 1 attiva, c_i = 0 inibita; 0 per Solido)') },
            { symbolLatex: String.raw`A_{be}`, unit: 'mm²', meaning: pick('Caras planas extremas de todos los segmentos: 2·e_i·N_seg·A_cross (e_i = 1 quema, 0 inhibida)', 'Planar end faces of all segments: 2·e_i·N_seg·A_cross (e_i = 1 active, 0 inhibited)', 'Faces planes d’extrémité : 2·e_i·N_seg·A_cross (e_i = 1 actif, 0 inhibé)', 'Facce piane terminali: 2·e_i·N_seg·A_cross (e_i = 1 attiva, 0 inibita)') },
            { symbolLatex: String.raw`A_{bs}`, unit: 'mm²', meaning: pick('Superficie cilíndrica exterior del bloque (osi = 1 quema, osi = 0 inhibida)', 'Outer cylindrical shell area (osi = 1 active/unhibited, osi = 0 inhibited)', 'Surface cylindrique extérieure (osi = 1 active, osi = 0 inhibée)', 'Superficie cilindrica esterna (osi = 1 attiva, osi = 0 inibita)') },
            { symbolLatex: String.raw`K_n(t),\, A_t(t)`, unit: '—, mm²', meaning: pick('Relación de Klemmung global (área total en combustión entre área instantánea de garganta)', 'Global Klemmung ratio (total burning area divided by instantaneous throat area)', 'Rapport de Klemmung global (surface en combustion sur aire au col)', 'Rapporto di Klemmung globale (area di combustione su area istantanea di gola)') },
            { symbolLatex: String.raw`D_{\text{avail}},\, D_c`, unit: 'mm', meaning: pick('Diámetro máximo admisible para el grano (D₀ ≤ D_avail) y diámetro interior de carcasa', 'Maximum allowable grain outer diameter (D₀ ≤ D_avail) and inner casing bore', 'Diamètre utile maximal du bloc (D₀ ≤ D_avail) et diamètre interne d’enveloppe', 'Diametro utile massimo per il grano (D₀ ≤ D_avail) e diametro interno camera') },
            { symbolLatex: String.raw`t_{\text{liner}},\, t_{\text{inhib}}`, unit: 'mm', meaning: pick('Espesores radiales del liner térmico interno y del inhibidor exterior del grano', 'Radial thicknesses of internal casing thermal liner and grain outer inhibitor sleeve', 'Épaisseurs radiales du liner thermique interne et de l’inhibiteur externe', 'Spessori radiali del liner termico interno e dell’inibitore esterno') },
          ],
        },
        {
          eqNumber: '2.2',
          label: pick('Masa sólida instantánea y fracción másica de quemado', 'Instantaneous Solid Mass, Generation Rate & Burn Fraction', 'Masse solide instantanée, débit généré et avancement', 'Massa solida istantanea, portata generata e frazione bruciata'),
          formula: 'm_g(t) = 10⁻⁶·(ρ_ideal·f_ρ)·V_g(x_g),   ṁ_gen = Σ max(0, −Δm_g/Δt),   x̄(t) = Σ (m_{g,0}/m_{tot,0})·(w_{0,g} − w_g(t))/w_{0,g}',
          latexFormula: String.raw`\begin{aligned} m_g(t) &= 10^{-6}\,\rho_{\text{real}}\,V_g(x_g) = 10^{-6}\,(\rho_{\text{ideal}}\,f_\rho)\,V_g(x_g), \qquad \dot{m}_{\text{gen}} = \sum_g \max\!\left(0,\,-\frac{\Delta m_g}{\Delta t}\right) \\[4pt] \bar{x}(t) &= \sum_{g} \frac{m_{g,0}}{m_{\text{tot},0}}\,\frac{w_{0,g} - w_g(t)}{w_{0,g}} \in [0,1] \end{aligned}`,
          variables: 'm_g [kg], ρ_ideal / ρ_real [g/cm³], f_ρ [-], V_g [mm³], ṁ_gen [kg/s], x̄ [-], m_{g,0} / m_{tot,0} [kg], w_{0,g} / w_g [mm]',
          varList: [
            { symbolLatex: String.raw`m_g(t)`, unit: 'kg', meaning: pick('Masa sólida instantánea del bloque g (el factor 10⁻⁶ convierte g/cm³ · mm³ en kg)', 'Instantaneous solid propellant mass of grain g (10⁻⁶ converts g/cm³ · mm³ to kg)', 'Masse solide instantanée du bloc g (10⁻⁶ convertit g/cm³ · mm³ en kg)', 'Massa solida istantanea del grano g (10⁻⁶ converte g/cm³ · mm³ in kg)') },
            { symbolLatex: String.raw`\rho_{\text{ideal}},\, f_\rho,\, \rho_{\text{real}}`, unit: 'g/cm³, —', meaning: pick('Densidad teórica de catálogo, factor de compactación real (rhorat, típ. 0.90–0.98) y densidad efectiva', 'Catalog theoretical density, compaction ratio (rhorat, typ. 0.90–0.98), and real density', 'Densité théorique, facteur de compaction réel (rhorat, typ. 0.90–0.98) et densité réelle', 'Densità teorica, fattore di compattazione reale (rhorat, tip. 0.90–0.98) e densità effettiva') },
            { symbolLatex: String.raw`V_g(x_g)`, unit: 'mm³', meaning: pick('Volumen sólido restante del grupo de grano g (A_cross(x_g) · L)', 'Remaining solid propellant volume of grain group g (A_cross(x_g) · L)', 'Volume solide restant du groupe de blocs g (A_cross(x_g) · L)', 'Volume solido residuo del gruppo grano g (A_cross(x_g) · L)') },
            { symbolLatex: String.raw`\dot{m}_{\text{gen}}`, unit: 'kg/s', meaning: pick('Caudal másico total de gases generados por todos los bloques en el paso Δt', 'Total propellant gas mass generation rate across all grains during step Δt', 'Débit massique total de gaz généré par tous les blocs sur le pas Δt', 'Portata massica totale di gas generata da tutti i grani nel passo Δt') },
            { symbolLatex: String.raw`\bar{x}(t)`, unit: '—', meaning: pick('Fracción global de quemado ponderada por masa inicial que gobierna la erosión de garganta (Ec. 5.3)', 'Mass-weighted global burn progress driving nozzle throat evolution (Eq. 5.3)', 'Fraction brûlée globale pondérée par la masse pilotant l’érosion du col (Éq. 5.3)', 'Frazione bruciata globale ponderata sulla massa per l’evoluzione di gola (Eq. 5.3)') },
            { symbolLatex: String.raw`m_{g,0},\, m_{\text{tot},0}`, unit: 'kg', meaning: pick('Masa inicial del bloque g y masa inicial total cargada en cámara', 'Initial mass of grain group g and total initial loaded propellant mass', 'Masse initiale du bloc g et masse totale initiale chargée en chambre', 'Massa iniziale del grano g e massa iniziale totale caricata in camera') },
            { symbolLatex: String.raw`w_{0,g},\, w_g(t)`, unit: 'mm', meaning: pick('Espesor de alma (web) inicial y remanente del bloque g', 'Initial and instantaneous remaining web thickness of grain g', 'Épaisseur de combustion (web) initiale et restante du bloc g', 'Spessore d’anima (web) iniziale e residuo del grano g') },
          ],
        },
      ],
      assumptions: [
        pick(
          'Ley de Piobert: todas las superficies no inhibidas regresionan de forma isotrópica en dirección normal local a idéntica tasa r(t).',
          'Piobert’s Law: all uninhibited propellant faces regress isotropically along local inward/outward surface normals at rate r(t).',
          'Loi de Piobert : toute surface non inhibée régresse de façon isotrope suivant la normale locale à vitesse r(t).',
          'Legge di Piobert: tutte le superfici non inibite regrediscono isotropicamente lungo la normale locale a velocità r(t).'
        ),
        pick(
          'Liner térmico interno e inhibidor exterior son estructuralmente inertes (no aportan gas y su volumen cilíndrico se resta del volumen libre de cámara V_c,net).',
          'Internal thermal liner and outer grain inhibitor are inert (they generate zero gas and their physical cylinder volumes subtract from net chamber volume V_c,net).',
          'Le liner thermique et l’inhibiteur externe sont inertes et leur volume cylindrique est déduit de V_c,net.',
          'Liner termico e inibitore esterno sono inerti e il loro volume cilindrico è sottratto dal volume netto V_c,net.'
        ),
      ],
      limitations: [
        pick(
          'No modela delaminación térmica de inhibidores, fractura frágil del grano por presurización súbita ni eyección mecánica tardía de residuos (slivers).',
          'Does not model inhibitor debonding, mechanical grain cracking under rapid pressurization, or delayed sliver ejection.',
          'Ne modélise pas le décollement de l’inhibiteur, la fracturation mécanique du bloc ni l’éjection tardive de résidus.',
          'Non modella distacchi dell’inibitore, cricche strutturali del grano né espulsione tardiva di frammenti residui.'
        ),
      ],
    },
    {
      id: 'internal_ballistics',
      number: '03',
      shortLabel: pick('Balística', 'Ballistics', 'Balistique', 'Balistica'),
      solverModule: 'simulator.ts',
      title: pick(
        'Balística Interior y Dinámica de Cámara',
        'Internal Ballistics & Chamber Mass Conservation',
        'Balistique Intérieure et Bilan de Chambre',
        'Balistica Interna e Conservazione in Camera'
      ),
      subtitle: pick(
        'Ley de Saint-Robert por rangos de presión, combustión erosiva y solución analítica exacta por paso de m_gas(t)',
        'Piecewise Saint-Robert burn rate, erosive augmentation & analytical per-step chamber gas mass integration',
        'Loi de Saint-Robert par plages, combustion érosive et intégration exacte de masse gazeuse m_gas(t)',
        'Legge di Saint-Robert a bande, combustione erosiva e integrazione analitica della massa gassosa m_gas(t)'
      ),
      overview: pick(
        'La velocidad de combustión lineal sigue la ley de Saint-Robert/Vieille definida por tramos de presión absoluta P₀ (con interpolación lineal en eventuales huecos entre tramos personalizados), corregida por un término de combustión erosiva cuando A_duct/A_{t,0} cae por debajo de G*. En cada paso Δt, la EDO de balance másico de gas almacenado m_gas(t) se integra de forma analítica exacta suponiendo constante la tasa de descarga λ en el intervalo, garantizando estabilidad incondicional incluso en cámaras de bajo volumen libre.',
        'Linear regression rate follows pressure-banded Saint-Robert/Vieille coefficients in absolute pressure P₀ (linearly interpolated across custom band gaps), augmented by an erosive term whenever A_duct/A_{t,0} drops below threshold G*. At each step Δt, stored chamber gas mass conservation is solved via its exact analytical ODE solution assuming piecewise constant discharge constant λ, preserving unconditional stability even in tight free volumes.',
        'La vitesse de régression suit la loi de Saint-Robert par plages de pression absolue P₀ avec terme érosif sous le seuil G*. À chaque pas Δt, la masse gazeuse stockée m_gas(t) est intégrée analytiquement à λ constant sur le pas, garantissant une stabilité inconditionnelle.',
        'La velocità di regressione segue la legge di Saint-Robert a bande di pressione assoluta P₀ con termine erosivo sotto soglia G*. A ogni passo Δt il bilancio di massa gassosa m_gas(t) è integrato analiticamente a λ costante, garantendo stabilità incondizionata.'
      ),
      equations: [
        {
          eqNumber: '3.1',
          label: pick('Ley de Saint-Robert por tramos y combustión erosiva', 'Piecewise Saint-Robert Law & Erosive Augmentation', 'Loi de Saint-Robert par plages et combustion érosive', 'Legge di Saint-Robert a tratti e combustione erosiva'),
          formula: 'r = [1 + k_v · max(0, G* − A_duct/A_{t,0})] · a_i · P_0^{n_i}',
          latexFormula: String.raw`r = \left[1 + k_v \max\!\left(0,\; G^* - \frac{A_{\text{duct}}}{A_{t,0}}\right)\right] a_i\,P_0^{\,n_i}`,
          variables: 'r [mm/s], P_0 [MPa], a_i [mm/(s·MPa^{n_i})], n_i [-], k_v [-], G* [-], A_duct [mm²], A_{t,0} [mm²]',
          varList: [
            { symbolLatex: String.raw`r`, unit: 'mm/s', meaning: pick('Velocidad de regresión normal a las caras activas del grano', 'Linear burn velocity normal to active propellant faces', 'Vitesse de régression normale aux surfaces actives', 'Velocità di regressione normale alle superfici attive') },
            { symbolLatex: String.raw`P_0`, unit: 'MPa', meaning: pick('Presión total absoluta en cámara que selecciona el tramo activo [p_min,i, p_max,i)', 'Absolute chamber total pressure selecting active band [p_min,i, p_max,i)', 'Pression totale absolue sélectionnant la plage active [p_min,i, p_max,i)', 'Pressione totale assoluta che seleziona la banda attiva [p_min,i, p_max,i)') },
            { symbolLatex: String.raw`a_i,\, n_i`, unit: 'mm/(s·MPaⁿ), —', meaning: pick('Coeficiente empírico de velocidad y exponente de presión del tramo activo i', 'Burn-rate coefficient and pressure exponent for active pressure band i', 'Coefficient balistique et exposant de pression sur la plage active i', 'Coefficiente balistico ed esponente di pressione nella banda attiva i') },
            { symbolLatex: String.raw`k_v,\, G^*`, unit: '—, —', meaning: pick('Ganancia de combustión erosiva y umbral crítico de área puerto/garganta', 'Erosive burning velocity gain and critical port-to-throat area threshold', 'Gain de combustion érosive et seuil critique de section passage/col', 'Guadagno di combustione erosiva e soglia critica area passaggio/gola') },
            { symbolLatex: String.raw`A_{\text{duct}},\, A_{t,0}`, unit: 'mm²', meaning: pick('Área libre de paso en cámara (πDc²/4 − A_cross) y área inicial de garganta', 'Net chamber port flow area (πDc²/4 − A_cross) and initial nozzle throat area', 'Section libre de passage en chambre (πDc²/4 − A_cross) et col initial', 'Area libera di passaggio in camera (πDc²/4 − A_cross) e gola iniziale') },
          ],
        },
        {
          eqNumber: '3.2',
          label: pick('Integración analítica de masa gaseosa y ecuación de estado', 'Exact Chamber Gas Mass Integration & State Equation', 'Intégration exacte de masse gazeuse et équation d’état', 'Integrazione analitica della massa gassosa ed equazione di stato'),
          formula: 'dm_gas/dt = ṁ_gen − λ·m_gas  ⇒  m_gas(t+Δt) = m_gas(t)e^{−λΔt} + (ṁ_gen/λ)(1 − e^{−λΔt}),   P_0 = P_atm(h) + m_gas R_tot T_0 / (V_free·10⁶)',
          latexFormula: String.raw`\begin{aligned} \frac{dm_{\text{gas}}}{dt} &= \dot{m}_{\text{gen}} - \lambda\,m_{\text{gas}} \;\Longrightarrow\; m_{\text{gas}}(t+\Delta t) = m_{\text{gas}}(t)\,e^{-\lambda\Delta t} + \frac{\dot{m}_{\text{gen}}}{\lambda}\!\left(1 - e^{-\lambda\Delta t}\right) \\[4pt] \lambda &= \frac{R_{\text{tot}}\,T_0\,K_{\text{noz}}}{V_{\text{free}}}, \qquad P_0 = P_{\text{atm}}(h) + \frac{m_{\text{gas}}\,R_{\text{tot}}\,T_0}{V_{\text{free}}\cdot 10^6} \end{aligned}`,
          variables: 'm_gas [kg], ṁ_gen [kg/s], λ [s⁻¹], V_free [m³], R_tot [J/(kg·K)], T_0 [K], K_noz [kg/(s·Pa)], P_0 / P_atm(h) [MPa]',
          varList: [
            { symbolLatex: String.raw`m_{\text{gas}}(t)`, unit: 'kg', meaning: pick('Masa de gases acumulados en el volumen libre de cámara (m_gas(0) = 0)', 'Combustion gas mass stored inside free chamber volume (m_gas(0) = 0)', 'Masse de gaz accumulée dans le volume libre de chambre (m_gas(0) = 0)', 'Massa di gas accumulata nel volume libero in camera (m_gas(0) = 0)') },
            { symbolLatex: String.raw`\dot{m}_{\text{gen}}`, unit: 'kg/s', meaning: pick('Flujo másico de generación por combustión (0 durante el vaciado post-combustión)', 'Total propellant gas inflow rate (0 during post-burn blowdown)', 'Débit massique gazeux généré (0 durant la vidange post-combustion)', 'Portata massica gassosa generata (0 durante lo svuotamento)') },
            { symbolLatex: String.raw`\lambda`, unit: 's⁻¹', meaning: pick('Tasa característica de descarga (si λ ≤ 10⁻¹², usa avance explícito m_gas + ṁ_gen·Δt)', 'Characteristic chamber blowdown rate (fallback m_gas + ṁ_gen·Δt when λ ≤ 10⁻¹²)', 'Taux caractéristique de vidange (repli m_gas + ṁ_gen·Δt si λ ≤ 10⁻¹²)', 'Tasso caratteristico di scarico (fallback m_gas + ṁ_gen·Δt se λ ≤ 10⁻¹²)') },
            { symbolLatex: String.raw`V_{\text{free}}`, unit: 'm³', meaning: pick('Volumen libre neto: max(10⁻⁹, V_c,net − 10⁻⁹·ΣV_g), descontando liner e inhibidor', 'Net free chamber gas volume: max(10⁻⁹, V_c,net − 10⁻⁹·ΣV_g) minus liner & inhibitor', 'Volume libre net : max(10⁻⁹, V_c,net − 10⁻⁹·ΣV_g), hors liner et inhibiteur', 'Volume libero netto: max(10⁻⁹, V_c,net − 10⁻⁹·ΣV_g), esclusi liner e inibitore') },
            { symbolLatex: String.raw`R_{\text{tot}},\, T_0`, unit: 'J/(kg·K), K', meaning: pick('Constante particular de la mezcla gaseosa y temperatura de estancamiento en cámara', 'Mixture specific gas constant and chamber stagnation temperature', 'Constante spécifique du mélange gazeux et température d’arrêt en chambre', 'Costante specifica della miscela gassosa e temperatura di ristagno in camera') },
            { symbolLatex: String.raw`K_{\text{noz}}`, unit: 'kg/(s·Pa)', meaning: pick('Factor de descarga sónica de la tobera definido en Ec. (5.1)', 'Choked nozzle mass-flow factor defined in Eq. (5.1)', 'Facteur de débit bloqué au col défini à l’Éq. (5.1)', 'Fattore di portata bloccata all’ugello definito in Eq. (5.1)') },
            { symbolLatex: String.raw`P_0,\, P_{\text{atm}}(h)`, unit: 'MPa', meaning: pick('Presión absoluta en cámara y ambiente local (10⁶ convierte Pa → MPa; P₀,gage = P₀ − P_atm)', 'Absolute chamber and ambient pressure (10⁶ converts Pa → MPa; P₀,gage = P₀ − P_atm)', 'Pressions absolue et ambiante (10⁶ convertit Pa → MPa ; P₀,gage = P₀ − P_atm)', 'Pressioni assoluta e ambiente (10⁶ converte Pa → MPa; P₀,gage = P₀ − P_atm)') },
          ],
        },
        {
          eqNumber: '3.3',
          label: pick('Propiedades de mezcla gaseosa multigrano', 'Multi-Grain Molar Gas Mixture Properties', 'Propriétés de mélange gazeux multiblocs', 'Proprietà della miscela gassosa multigranulo'),
          formula: 'ṅ_{b,g} = 1000·ṁ_{gen,g}/M_g,   M_tot = Σ(ṅ_{b,g} M_g)/Σṅ_{b,g},   k_tot = Σ(ṅ_{b,g} k_g)/Σṅ_{b,g},   R_tot = R_u/M_tot',
          latexFormula: String.raw`\begin{aligned} \dot{n}_{b,g} &= \frac{1000\,\dot{m}_{\text{gen},g}}{M_g}, \qquad R_{\text{tot}} = \frac{R_u}{M_{\text{tot}}} \\[4pt] M_{\text{tot}} &= \frac{\sum_g \dot{n}_{b,g}\,M_g}{\sum_g \dot{n}_{b,g}}, \qquad k_{\text{tot}} = \frac{\sum_g \dot{n}_{b,g}\,k_g}{\sum_g \dot{n}_{b,g}} \end{aligned}`,
          variables: 'ṅ_{b,g} [mol/s], ṁ_{gen,g} [kg/s], M_g / M_tot [g/mol], k_g / k_tot [-], R_tot [J/(kg·K)], R_u = 8314 J/(kmol·K)',
          varList: [
            { symbolLatex: String.raw`\dot{n}_{b,g}`, unit: 'mol/s', meaning: pick('Caudal molar de gas generado instantáneamente por el bloque g', 'Instantaneous molar gas generation rate produced by grain g', 'Débit molaire de gaz généré instantanément par le bloc g', 'Portata molare di gas generata istantaneamente dal grano g') },
            { symbolLatex: String.raw`\dot{m}_{\text{gen},g}`, unit: 'kg/s', meaning: pick('Caudal másico de propulsante gasificado por el bloque g', 'Propellant mass gasification rate of grain g', 'Débit massique gazéifié du bloc g', 'Portata massica gassificata del grano g') },
            { symbolLatex: String.raw`M_g,\, M_{\text{tot}}`, unit: 'g/mol', meaning: pick('Masa molar de productos del bloque g y masa molar ponderada de mezcla', 'Product molar mass of grain g and molar-weighted mixture molar mass', 'Masse molaire des produits du bloc g et masse molaire moyenne du mélange', 'Massa molare dei prodotti del grano g e massa molare media della miscela') },
            { symbolLatex: String.raw`k_g,\, k_{\text{tot}}`, unit: '—', meaning: pick('Relación de calores específicos (c_p/c_v) del bloque g y promedio molar de mezcla', 'Specific heat ratio (c_p/c_v) of grain g and molar-weighted mixture ratio', 'Rapport des chaleurs spécifiques du bloc g et moyenne molaire du mélange', 'Rapporto dei calori specifici del grano g e media molare della miscela') },
            { symbolLatex: String.raw`R_{\text{tot}},\, R_u`, unit: 'J/(kg·K), J/(kmol·K)', meaning: pick('Constante específica de la mezcla y constante universal R_u = 8314 J/(kmol·K)', 'Specific mixture gas constant and universal constant R_u = 8314 J/(kmol·K)', 'Constante spécifique du mélange et constante universelle R_u = 8314 J/(kmol·K)', 'Costante specifica della miscela e costante universale R_u = 8314 J/(kmol·K)') },
          ],
        },
      ],
      assumptions: [
        pick(
          'Mezcla instantánea homogénea de gases cuando coexisten distintos propulsantes activos simultáneamente en cámara.',
          'Instantaneous homogeneous gas mixing whenever multiple propellant formulations burn simultaneously.',
          'Mélange homogène instantané lors de la combustion simultanée de plusieurs propergols.',
          'Miscelazione gassosa omogenea istantanea in caso di combustione simultanea di più propellenti.'
        ),
        pick(
          'Gas ideal efectivo equivalente por especie o mezcla, despreciando el volumen propio de la fase condensada sólida/líquida frente al volumen libre V_free.',
          'Effective ideal-gas equation of state neglecting condensed-phase solid/liquid volume fraction inside V_free.',
          'Gaz parfait effectif négligeant le volume propre des phases condensées devant le volume gazeux V_free.',
          'Gas perfetto effettivo trascurando il volume proprio della fase condensata rispetto a V_free.'
        ),
      ],
      limitations: [
        pick(
          'El modelo erosivo emplea la relación global concentrada A_duct/A_{t,0} en lugar de resolver un perfil axial 1D de flujo másico específico G(z) (Lenoir-Robillard).',
          'Erosive augmentation depends on lumped port-to-throat area ratio A_duct/A_{t,0} rather than resolving a 1D axial mass-flux profile G(z) (Lenoir-Robillard).',
          'La combustion érosive utilise le rapport global A_duct/A_{t,0} plutôt qu’un profil axial 1D de Lenoir-Robillard.',
          'La combustione erosiva usa il rapporto globale A_duct/A_{t,0} anziché un profilo assiale 1D di Lenoir-Robillard.'
        ),
      ],
    },
    {
      id: 'thermochemistry',
      number: '04',
      shortLabel: pick('T₀(t)', 'T₀(t)', 'T₀(t)', 'T₀(t)'),
      solverModule: 'thermochemistry.ts',
      title: pick(
        'Termoquímica y Temperatura Variable T₀(t)',
        'Thermochemistry & Variable Chamber Temp T₀(t)',
        'Thermochimie et Température Variable T₀(t)',
        'Termochimica e Temperatura Variabile T₀(t)'
      ),
      subtitle: pick(
        'Modo Clásico constante frente al modelo opcional de Kirchhoff y balance energético transitorio en cámara',
        'Classic constant T₀ mode vs optional Kirchhoff / transient chamber energy balance T₀(t)',
        'Mode Classique constant contre bilan énergétique transitoire de Kirchhoff T₀(t)',
        'Modalità Classica costante vs bilancio energetico transitorio di Kirchhoff T₀(t)'
      ),
      isOptionalModule: 'T0(t)',
      overview: pick(
        'De forma opcional, HERMES sustituye la temperatura fija de llama por un balance energético transitorio en volumen de control gobernado por la entalpía estándar de reacción ΔH_ref (298.15 K) y capacidades caloríficas medias C_p,eff calculadas por estequiometría (NIST-JANAF / PROPEP / Nakka) o entrada directa verificada. Los propulsantes fijos con estequiometría verificada son KNDX, KNSO, KNSU, Reliant Robin y Risky Batman; si falta composición en algún bloque (p. ej. RNX-71V o RNX-57), el motor revierte automáticamente al modo clásico constante.',
        'Optionally, HERMES replaces constant flame temperature with a transient control-volume energy balance driven by standard reaction enthalpy ΔH_ref (298.15 K) and mean effective heat capacities C_p,eff derived from propellant stoichiometry (NIST-JANAF / PROPEP / Nakka) or direct verified entry. Built-in verified stoichiometry covers KNDX, KNSO, KNSU, Reliant Robin, and Risky Batman; missing composition on any grain (e.g., RNX-71V, RNX-57) safely triggers the classic constant solver.',
        'En option, HERMES remplace T₀ constante par un bilan énergétique transitoire piloté par ΔH_ref (298.15 K) et C_p,eff stœchiométriques (KNDX, KNSO, KNSU, Reliant Robin, Risky Batman) avec repli automatique sur le mode classique si une composition manque.',
        'Opzionalmente HERMES sostituisce T₀ costante con un bilancio energetico transitorio guidato da ΔH_ref (298.15 K) e C_p,eff stechiometrici (KNDX, KNSO, KNSU, Reliant Robin, Risky Batman), con fallback automatico al modo classico se manca la composizione.'
      ),
      equations: [
        {
          eqNumber: '4.1',
          label: pick('Modo Clásico (Temperatura Constante y enfriamiento post-combustión)', 'Classic Mode (Constant Flame Temp & Exponential Cooling)', 'Mode Classique (T₀ constante et refroidissement exponentiel)', 'Modalità Classica (T₀ costante e raffreddamento esponenziale)'),
          formula: 'T_0,classic = η_c · T_0,nom   (combustión);     T_0(t+Δt) = max(288.15, T_0(t)·e^{−0.02·Δt})   (blowdown)',
          latexFormula: String.raw`\begin{aligned} T_{0,\text{classic}} &= \eta_c\,T_{0,\text{nom}} \qquad (\text{active burn}) \\[4pt] T_0(t+\Delta t) &= \max\!\left(288.15,\; T_0(t)\,e^{-0.02\,\Delta t}\right) \qquad (\text{blowdown}) \end{aligned}`,
          variables: 'T_0,classic [K], η_c [-], T_0,nom [K], T_0(t) [K], 288.15 K, 0.02 s⁻¹',
          varList: [
            { symbolLatex: String.raw`T_{0,\text{classic}}`, unit: 'K', meaning: pick('Temperatura efectiva en cámara durante combustión activa en Modo Clásico', 'Effective chamber stagnation temperature during active burn in Classic mode', 'Température d’arrêt effective en combustion active en Mode Classique', 'Temperatura di ristagno effettiva in combustione attiva in Modalità Classica') },
            { symbolLatex: String.raw`\eta_c`, unit: '—', meaning: pick('Eficiencia térmica/de combustión en cámara (0 < η_c ≤ 1)', 'Combustion chamber efficiency factor (0 < η_c ≤ 1)', 'Rendement de combustion en chambre (0 < η_c ≤ 1)', 'Efficienza di combustione in camera (0 < η_c ≤ 1)') },
            { symbolLatex: String.raw`T_{0,\text{nom}}`, unit: 'K', meaning: pick('Temperatura adiabática nominal de catálogo ponderada molarmente entre granos', 'Molar-weighted catalog nominal adiabatic flame temperature across active grains', 'Température adiabatique nominale pondérée molairement sur les blocs actifs', 'Temperatura adiabatica nominale pesata molarmente sui grani attivi') },
            { symbolLatex: String.raw`288.15\;\text{K},\, 0.02\;\text{s}^{-1}`, unit: 'K, s⁻¹', meaning: pick('Cota inferior térmica ambiente ISA y constante empírica de enfriamiento en vaciado', 'ISA standard ambient lower floor and exponential blowdown cooling decay constant', 'Plancher thermique ambiant ISA et constante de refroidissement lors de la vidange', 'Limite inferiore termico ISA e costante esponenziale di raffreddamento in svuotamento') },
          ],
        },
        {
          eqNumber: '4.2',
          label: pick('Ley de Hess / Kirchhoff y validación física de reacción', 'Hess / Kirchhoff Standard Enthalpy & Stoichiometric Validation', 'Enthalpie standard de réaction (Hess / Kirchhoff) et validation', 'Entalpia standard di reazione (Hess / Kirchhoff) e validazione'),
          formula: 'ΔH_ref = 1000·(Σ ν_r Δh°_{f,r} − Σ ν_p Δh°_{f,p}) / m_react,   m_react = Σ ν_r M_r / 1000,   |m_prod − m_react|/m_react ≤ 5%,   ΔH_ref > 0.1 MJ/kg',
          latexFormula: String.raw`\begin{aligned} \Delta H_{\text{ref}} &= \frac{1000\left(\sum_r \nu_r\,\Delta h^{\circ}_{f,r} - \sum_p \nu_p\,\Delta h^{\circ}_{f,p}\right)}{m_{\text{react}}}, \qquad m_{\text{react}} = \frac{1}{1000}\sum_r \nu_r M_r \\[4pt] \frac{|m_{\text{prod}} - m_{\text{react}}|}{m_{\text{react}}} &\le 5\%, \qquad \Delta H_{\text{ref}} > 0.1\;\text{MJ/kg}, \qquad C_{p,\text{prod}} = \frac{1}{m_{\text{react}}}\sum_p \nu_p\,c_{p,p} > 0 \end{aligned}`,
          variables: 'ΔH_ref [J/kg], ν_r / ν_p [mol], Δh°_f [kJ/mol], m_react / m_prod [kg], M_r [g/mol], C_p,prod [J/(kg·K)], c_p,p [J/(mol·K)]',
          varList: [
            { symbolLatex: String.raw`\Delta H_{\text{ref}}`, unit: 'J/kg', meaning: pick('Calor neto exotérmico estándar de combustión a T_ref = 298.15 K (1000 convierte kJ → J)', 'Standard net exothermic reaction heat at T_ref = 298.15 K (1000 converts kJ → J)', 'Chaleur nette exothermique standard à T_ref = 298.15 K (1000 convertit kJ → J)', 'Calore netto esotermico standard a T_ref = 298.15 K (1000 converte kJ → J)') },
            { symbolLatex: String.raw`\nu_r,\, \nu_p`, unit: 'mol', meaning: pick('Coeficientes estequiométricos molares de reactivos r y productos p', 'Stoichiometric molar coefficients of reactants r and products p', 'Coefficients stœchiométriques molaires des réactifs r et produits p', 'Coefficienti stechiometrici molari di reagenti r e prodotti p') },
            { symbolLatex: String.raw`\Delta h^{\circ}_{f,r},\, \Delta h^{\circ}_{f,p}`, unit: 'kJ/mol', meaning: pick('Entalpías estándar de formación a 298.15 K (tablas NIST-JANAF)', 'Standard molar enthalpies of formation at 298.15 K (NIST-JANAF tables)', 'Enthalpies standard de formation à 298.15 K (tables NIST-JANAF)', 'Entalpie standard di formazione a 298.15 K (tabelle NIST-JANAF)') },
            { symbolLatex: String.raw`m_{\text{react}},\, m_{\text{prod}}`, unit: 'kg', meaning: pick('Masa de reactivos y productos por unidad estequiométrica (desbalance máximo admisible 5%)', 'Reactant and product masses per formula unit (maximum allowed imbalance 5%)', 'Masse de réactifs et produits par unité stœchiométrique (écart max toléré 5 %)', 'Massa di reagenti e prodotti per unità stechiometrica (sbilanciamento max 5%)') },
            { symbolLatex: String.raw`C_{p,\text{prod}},\, c_{p,p}`, unit: 'J/(kg·K), J/(mol·K)', meaning: pick('Capacidad calorífica específica media de productos y molar por especie en [298.15 K, T_llama]', 'Mean product specific heat capacity and per-species molar Cp over [298.15 K, T_flame]', 'Capacité thermique massique moyenne des produits et molaire par espèce sur [298.15 K, T_flamme]', 'Capacità termica specifica media dei prodotti e molare per specie su [298.15 K, T_fiamma]') },
          ],
        },
        {
          eqNumber: '4.3',
          label: pick('Balance energético transitorio implícito en cámara T₀(t)', 'Implicit Chamber Control-Volume Energy Balance T₀(t)', 'Bilan énergétique transitoire implicite en chambre T₀(t)', 'Bilancio energetico transitorio implicito in camera T₀(t)'),
          formula: 'T_0(t+Δt) = clamp_[288.15,6000]([m_gas C_{v,mix} T_0(t) + Δt Q̇_reac] / [m_gas C_{v,mix} + Δt (ṁ_gen C_{v,mix} + ṁ_noz R_tot)])',
          latexFormula: String.raw`\begin{aligned} T_0(t+\Delta t) &= \operatorname{clamp}_{[288.15,\,6000]}\!\left(\frac{m_{\text{gas}}\,C_{v,\text{mix}}\,T_0(t) + \Delta t\,\dot{Q}_{\text{reac}}}{m_{\text{gas}}\,C_{v,\text{mix}} + \Delta t\big(\dot{m}_{\text{gen}}\,C_{v,\text{mix}} + \dot{m}_{\text{noz}}\,R_{\text{tot}}\big)}\right) \\[4pt] \dot{Q}_{\text{reac}} &= \sum_u \dot{m}_{\text{gen},u}\!\left(\eta_c\,\Delta H_{\text{ref},u} + C_{p,\text{eff},u}\,T_{\text{ref}}\right), \qquad C_{v,u} = \max\!\big(0.5\,R_{\text{sp},u},\; C_{p,\text{eff},u} - R_{\text{sp},u}\big) \end{aligned}`,
          variables: 'T_0 [K], m_gas [kg], C_{v,mix} / C_{v,u} / C_{p,eff,u} [J/(kg·K)], Q̇_reac [W], ṁ_gen,u / ṁ_gen / ṁ_noz [kg/s], R_tot / R_{sp,u} [J/(kg·K)], T_ref = 298.15 K',
          varList: [
            { symbolLatex: String.raw`T_0(t+\Delta t)`, unit: 'K', meaning: pick('Temperatura actualizada en cámara, acotada numéricamente al intervalo físico [288.15 K, 6000 K]', 'Updated chamber stagnation temperature bounded within [288.15 K, 6000 K]', 'Température de chambre actualisée, bornée dans [288.15 K, 6000 K]', 'Temperatura di camera aggiornata, limitata in [288.15 K, 6000 K]') },
            { symbolLatex: String.raw`m_{\text{gas}}`, unit: 'kg', meaning: pick('Masa de gas en cámara previa al paso (mantiene T₀ previa si m_gas < 10⁻⁶ kg)', 'Chamber gas mass before step update (holds prior T₀ if m_gas < 10⁻⁶ kg)', 'Masse gazeuse en chambre avant le pas (maintient T₀ si m_gas < 10⁻⁶ kg)', 'Massa gassosa in camera prima del passo (mantiene T₀ se m_gas < 10⁻⁶ kg)') },
            { symbolLatex: String.raw`\dot{Q}_{\text{reac}}`, unit: 'W (J/s)', meaning: pick('Potencia térmica liberada más entalpía sensible de referencia aportada por los bloques u', 'Chemical heat release plus sensible reference enthalpy inflow across burning grains u', 'Puissance thermique libérée plus enthalpie sensible de référence des blocs u', 'Potenza termica liberata più entalpia sensibile di riferimento dai grani u') },
            { symbolLatex: String.raw`\dot{m}_{\text{gen},u},\, \dot{m}_{\text{noz}}`, unit: 'kg/s', meaning: pick('Caudal másico del bloque u y descarga previa en tobera (ṁ_noz·R_tot modela el enfriamiento P·dV en blowdown)', 'Grain u generation rate and prior nozzle outflow (ṁ_noz·R_tot models adiabatic P·dV cooling in blowdown)', 'Débit du bloc u et débit sortant précédent (ṁ_noz·R_tot modélise la détente adiabatique en vidange)', 'Portata del grano u e efflusso precedente all’ugello (ṁ_noz·R_tot modella il raffreddamento P·dV)') },
            { symbolLatex: String.raw`C_{p,\text{eff},u},\, C_{v,\text{mix}}`, unit: 'J/(kg·K)', meaning: pick('Cp efectivo por bloque (o fallback R_sp·k/(k−1)) y Cv medio ponderado por masa (R_sp,u = R_u/M_u)', 'Per-grain effective Cp (or R_sp·k/(k−1) fallback) and mass-weighted mixture Cv (R_sp,u = R_u/M_u)', 'Cp effectif par bloc et Cv moyen pondéré par masse (R_sp,u = R_u/M_u)', 'Cp effettivo per grano e Cv medio ponderato sulla massa (R_sp,u = R_u/M_u)') },
            { symbolLatex: String.raw`T_{\text{ref}}`, unit: 'K', meaning: pick('Temperatura estándar de referencia termoquímica fija en 298.15 K', 'Standard thermochemical reference temperature fixed at 298.15 K', 'Température standard de référence thermochimique fixée à 298.15 K', 'Temperatura standard di riferimento termochimico fissata a 298.15 K') },
          ],
        },
      ],
      assumptions: [
        pick(
          'Los calores específicos efectivos C_p,eff representan promedios térmicos integrados sobre el rango [298.15 K, T_llama] (~1700 K para propulsantes Candy y ~2900 K para APCP).',
          'Effective product heat capacities C_p,eff represent band-averaged values over [298.15 K, T_flame] (~1700 K Candy band and ~2900 K APCP band).',
          'Les chaleurs spécifiques effectives C_p,eff sont moyennées sur l’intervalle [298.15 K, T_flamme] (~1700 K Candy, ~2900 K APCP).',
          'I calori specifici effettivi C_p,eff sono mediati sull’intervallo [298.15 K, T_fiamma] (~1700 K Candy, ~2900 K APCP).'
        ),
        pick(
          'Las pérdidas de calor por radiación y convección hacia las paredes y los retrasos térmicos bifásicos se engloban en la eficiencia global η_c.',
          'Radiative/convective casing wall heat losses and two-phase thermal lag are lumped globally into combustion efficiency η_c.',
          'Les pertes thermiques pariétales et effets diphasiques sont regroupés globalement dans le rendement η_c.',
          'Le perdite termiche alle pareti e gli effetti bifase sono raggruppati globalmente nell’efficienza η_c.'
        ),
      ],
      limitations: [
        pick(
          'Estequiometría fija por formulación: no minimiza la energía libre de Gibbs en cada paso de presión P₀(t) ni recalcula disociaciones químicas dependientes de presión (como NASA-CEA).',
          'Fixed product stoichiometry per propellant rather than pressure-dependent Gibbs free-energy dissociation minimization at every P₀(t) step (unlike NASA-CEA).',
          'Stœchiométrie figée par formulation sans minimisation de Gibbs dépendante de P₀(t) à chaque pas (contrairement à NASA-CEA).',
          'Stechiometria fissa per propellente senza minimizzazione dell’energia libera di Gibbs dipendente da P₀(t) ad ogni passo.'
        ),
      ],
    },
    {
      id: 'nozzle_flow',
      number: '05',
      shortLabel: pick('Tobera', 'Nozzle', 'Tuyère', 'Ugello'),
      solverModule: 'nozzleShock.ts',
      title: pick(
        'Tobera De Laval, Regímenes TTI vs Nakka y Erosión',
        'De Laval Nozzle, Thrust Models (TTI vs Nakka) & Erosion',
        'Tuyère De Laval, Poussée (TTI vs Nakka) et Érosion',
        'Ugello De Laval, Spinta (TTI vs Nakka) ed Erosione'
      ),
      subtitle: pick(
        'Relación área-Mach, 5 regímenes de choque (OCN/OCO), separación Summerfield y variación de garganta D_t(x̄)',
        'Area-Mach inversion, 5 nozzle shock regimes (OCN/OCO), Summerfield separation & throat evolution D_t(x̄)',
        'Relation aire-Mach, 5 régimes d’écoulement (OCN/OCO), décollement de Summerfield et col variable D_t(x̄)',
        'Relazione area-Mach, 5 regimi d’urto (OCN/OCO), separazione di Summerfield e gola variabile D_t(x̄)'
      ),
      overview: pick(
        'HERMES evalúa simultáneamente dos formulaciones de empuje: el núcleo unificado TTI (Teoría de Toberas Ideales) compartido con el visor de choques 2D —que resuelve por bisección flujo subsónico, choque normal interno (OCN), sobreexpansión con choque oblicuo exterior (OCO, criterio Summerfield), adaptación y subexpansión Prandtl-Meyer— frente al modelo clásico de Richard Nakka como referencia comparativa.',
        'HERMES evaluates two thrust formulations in parallel: the unified TTI solver shared with the 2D shock-wave visualizer —resolving subsonic Venturi, internal normal shock (OCN), oblique-shock overexpansion (OCO, Summerfield separation), adapted plumes, and Prandtl-Meyer underexpansion via bisection— alongside Richard Nakka’s classical reference model.',
        'HERMES évalue deux modèles en parallèle : le solveur TTI unifié (subsonique, choc droit interne OCN, choc oblique OCO, adaptation, sous-détente Prandtl-Meyer) et la référence analytique classique de Richard Nakka.',
        'HERMES calcola due formulazioni in parallelo: il nucleo TTI unificato (flusso subsonico, urto normale interno OCN, urto obliquo OCO, adattato, sottoespanso Prandtl-Meyer) e il riferimento classico di Richard Nakka.'
      ),
      equations: [
        {
          eqNumber: '5.1',
          label: pick('Flujo másico estrangulado en garganta e inversión Área-Mach', 'Choked Throat Mass Flow & Area-Mach Inversion', 'Débit bloqué au col et relation Aire-Mach', 'Portata bloccata in gola e relazione Area-Mach'),
          formula: 'K_noz = 10⁻⁶·A_t √(k/(R_tot T_0))·[2/(k+1)]^{(k+1)/(2(k−1))},   ṁ_choked = 10⁶ P_0 K_noz,   c* = P_0 A_t / ṁ_choked,   ε = A_e/A_t(M)',
          latexFormula: String.raw`\begin{aligned} K_{\text{noz}} &= 10^{-6}A_t\sqrt{\frac{k}{R_{\text{tot}}\,T_0}}\left(\frac{2}{k+1}\right)^{\!\frac{k+1}{2(k-1)}}, \qquad \dot{m}_{\text{choked}} = 10^6\,P_0\,K_{\text{noz}}, \qquad c^* = \frac{P_0\,A_t}{\dot{m}_{\text{choked}}} \\[4pt] \varepsilon &= \frac{A_e}{A_t} = \frac{1}{M}\left[\frac{2}{k+1}\left(1 + \frac{k-1}{2}\,M^2\right)\right]^{\!\frac{k+1}{2(k-1)}} \end{aligned}`,
          variables: 'K_noz [kg/(s·Pa)], A_t / A_e [mm²], ε [-], k [-], R_tot [J/(kg·K)], T_0 [K], P_0 [MPa], ṁ_choked [kg/s], c* [m/s], M [-]',
          varList: [
            { symbolLatex: String.raw`K_{\text{noz}}`, unit: 'kg/(s·Pa)', meaning: pick('Constante sónica de descarga (10⁻⁶ convierte A_t de mm² a m²)', 'Choked nozzle discharge factor (10⁻⁶ converts A_t from mm² to m²)', 'Facteur de débit bloqué (10⁻⁶ convertit A_t de mm² en m²)', 'Fattore di portata bloccata (10⁻⁶ converte A_t da mm² a m²)') },
            { symbolLatex: String.raw`A_t,\, A_e,\, \varepsilon`, unit: 'mm², —', meaning: pick('Área instantánea de garganta, área de salida (πD_s²/4) y razón de expansión A_e/A_t', 'Instantaneous throat area, exit plane area (πD_s²/4), and expansion ratio A_e/A_t', 'Aire au col instantanée, aire de sortie (πD_s²/4) et rapport de détente A_e/A_t', 'Area istantanea di gola, area di uscita (πD_s²/4) e rapporto di espansione A_e/A_t') },
            { symbolLatex: String.raw`\dot{m}_{\text{choked}},\, c^*`, unit: 'kg/s, m/s', meaning: pick('Caudal másico estrangulado (10⁶ convierte P₀ de MPa a Pa) y velocidad característica c* = P₀·A_t/ṁ_choked', 'Choked throat mass flow (10⁶ converts P₀ MPa → Pa) and characteristic velocity c* = P₀·A_t/ṁ_choked', 'Débit bloqué au col et vitesse caractéristique c* = P₀·A_t/ṁ_choked', 'Portata bloccata in gola e velocità caratteristica c* = P₀·A_t/ṁ_choked') },
            { symbolLatex: String.raw`k,\, R_{\text{tot}},\, T_0,\, P_0`, unit: '—, J/(kg·K), K, MPa', meaning: pick('Exponente adiabático, constante de gas, temperatura de cámara y presión total absoluta', 'Mixture specific heat ratio, gas constant, stagnation temperature, and absolute pressure', 'Exposant adiabatique, constante des gaz, température et pression totale absolue', 'Esponente adiabatico, costante del gas, temperatura e pressione totale assoluta') },
            { symbolLatex: String.raw`M`, unit: '—', meaning: pick('Número de Mach resuelto por bisección: raíz subsónica M_s1 < 1 y supersónica de diseño M_s2 > 1', 'Exit Mach inverted via 60-step bisection: subsonic root M_s1 < 1 and supersonic design root M_s2 > 1', 'Nombre de Mach résolu par dichotomie : racine subsonique M_s1 < 1 et supersonique M_s2 > 1', 'Numero di Mach risolto per bisezione: radice subsonica M_s1 < 1 e supersonica M_s2 > 1') },
          ],
        },
        {
          eqNumber: '5.2',
          label: pick('Umbrales de choque y empuje TTI vs Nakka', 'Shock Regime Thresholds & TTI vs Nakka Thrust', 'Seuils de choc et poussée TTI vs Nakka', 'Soglie d’urto e spinta TTI vs Nakka'),
          formula: 'p_is,j = (1+(k−1)M_{s,j}²/2)^{-k/(k−1)},   p_ich = p_is2·(2k M_{s2}² − (k−1))/(k+1),   λ_d = (1+cos α)/2,   F_TTI = η_noz[λ_d cos(θ) ṁ_noz v_e + (P_e − P_atm(h))A_e]',
          latexFormula: String.raw`\begin{aligned} p_{\text{is},j} &= \left(1 + \frac{k-1}{2}\,M_{s,j}^2\right)^{\!-\frac{k}{k-1}}\;\;(j=1,2), \qquad p_{\text{ich}} = p_{\text{is}2}\,\frac{2k\,M_{s2}^2 - (k-1)}{k+1}, \qquad \lambda_d = \frac{1+\cos\alpha}{2} \\[4pt] F_{\text{TTI}} &= \eta_{\text{noz}}\left[\lambda_d\cos\theta\,\dot{m}_{\text{noz}}\,v_e + \big(P_e - P_{\text{atm}}(h)\big)A_e\right], \qquad P_p = \frac{P_{\text{atm}}(h)}{P_0} \end{aligned}`,
          variables: 'p_is1 / p_is2 / p_ich / P_p [-], λ_d [-], α [°], θ [rad], η_noz [-], ṁ_noz [kg/s], v_e [m/s], P_e / P_atm [MPa], A_e [mm²]',
          varList: [
            { symbolLatex: String.raw`p_{\text{is}1},\, p_{\text{is}2},\, p_{\text{ich}}`, unit: '—', meaning: pick('Razones críticas P_atm/P₀ de bloqueo sónico (p_is1), adaptación ideal (p_is2) y choque normal en salida (p_ich)', 'Critical P_atm/P₀ ratios for throat choking (p_is1), ideal adaptation (p_is2), and exit normal shock (p_ich)', 'Rapports critiques P_atm/P₀ de blocage (p_is1), adaptation (p_is2) et choc droit de sortie (p_ich)', 'Rapporti critici P_atm/P₀ di blocco (p_is1), adattamento (p_is2) e urto normale in uscita (p_ich)') },
            { symbolLatex: String.raw`P_p = P_{\text{atm}}/P_0`, unit: '—', meaning: pick('Clasifica el régimen: subsónico (P_p≥p_is1), OCN (p_ich≤P_p<p_is1), OCO (p_is2<P_p<p_ich), adaptado (|P_p−p_is2|/p_is2≤0.5%), subexpandido (P_p<p_is2)', 'Selects regime: subsonic (P_p≥p_is1), OCN (p_ich≤P_p<p_is1), OCO (p_is2<P_p<p_ich), adapted (±0.5%), or underexpanded (P_p<p_is2)', 'Sélectionne le régime : subsonique, OCN interne, OCO externe, adapté (±0.5 %) ou sous-détendu', 'Seleziona il regime: subsonico, OCN interno, OCO esterno, adattato (±0.5%) o sottoespanso') },
            { symbolLatex: String.raw`\alpha,\, \lambda_d`, unit: '°, —', meaning: pick('Semiángulo divergente cónico y factor de corrección por divergencia (1+cos α)/2', 'Conical divergent half-angle and conical momentum divergence factor (1+cos α)/2', 'Demi-angle conique du divergent et facteur de correction conique (1+cos α)/2', 'Semiangolo conico del divergente e fattore di correzione conica (1+cos α)/2') },
            { symbolLatex: String.raw`\theta`, unit: 'rad', meaning: pick('Ángulo de deflexión del choque oblicuo externo (relación exacta θ–β–M en OCO; 0 fuera de OCO)', 'External oblique lip-shock deflection angle (exact θ–β–M in OCO; 0 outside OCO)', 'Angle de déviation du choc oblique externe (relation θ–β–M en OCO ; 0 sinon)', 'Angolo di deflessione dell’urto obliquo esterno (relazione θ–β–M in OCO; 0 altrove)') },
            { symbolLatex: String.raw`\eta_{\text{noz}},\, \dot{m}_{\text{noz}},\, v_e`, unit: '—, kg/s, m/s', meaning: pick('Eficiencia de tobera, caudal másico efectivo y velocidad axial de salida M_e·√(k·R_tot·T_e)', 'Nozzle efficiency, effective mass flow rate, and exit jet velocity M_e·√(k·R_tot·T_e)', 'Rendement de tuyère, débit effectif et vitesse d’éjection M_e·√(k·R_tot·T_e)', 'Efficienza dell’ugello, portata effettiva e velocità di uscita M_e·√(k·R_tot·T_e)') },
            { symbolLatex: String.raw`P_e,\, P_{\text{atm}}(h),\, A_e`, unit: 'MPa, mm²', meaning: pick('Presión estática de salida y ambiente (MPa·mm² = N). En OCO se marca separación de Summerfield si P_e/P_atm < 0.38; el modelo comparativo Nakka F_RN acota P_e,RN = max(P_e, P_atm) sin λ_d·cos θ', 'Exit static & ambient pressures (MPa·mm² = N). OCO flags Summerfield separation below P_e/P_atm < 0.38; comparative Nakka F_RN clamps P_e,RN = max(P_e, P_atm) without λ_d·cos θ', 'Pressions statique et ambiante (MPa·mm² = N). Décollement Summerfield sous P_e/P_atm < 0.38 ; Nakka F_RN borne P_e,RN = max(P_e, P_atm) sans λ_d·cos θ', 'Pressioni statica e ambiente (MPa·mm² = N). Separazione di Summerfield sotto P_e/P_atm < 0.38; Nakka F_RN limita P_e,RN = max(P_e, P_atm) senza λ_d·cos θ') },
          ],
        },
        {
          eqNumber: '5.3',
          label: pick('Variación paramétrica del diámetro de garganta (6 leyes)', 'Parametric Throat Erosion / Slag Variation (6 Laws)', 'Variation paramétrique du diamètre au col (6 lois)', 'Variazione parametrica del diametro di gola (6 leggi)'),
          formula: 'D_t(x̄) = max(0.5 mm, 0.05 D_t0, D_t0 + e·y_m(x̄)),   y_m(x̄) ∈ {x̄, (e^{x̄}−1)/(e−1), x̄², √x̄, 2x̄−x̄², sin(πx̄/2)}',
          latexFormula: String.raw`\begin{aligned} D_t(\bar{x}) &= \max\!\Big(0.5\;\text{mm},\; 0.05\,D_{t0},\; D_{t0} + e\,y_m(\bar{x})\Big), \qquad A_t(\bar{x}) = \frac{\pi}{4}\,D_t(\bar{x})^2 \\[4pt] y_m(\bar{x}) &\in \left\{\bar{x},\; \frac{e^{\bar{x}}-1}{e-1},\; \bar{x}^2,\; \sqrt{\bar{x}},\; 2\bar{x}-\bar{x}^2,\; \sin\!\left(\frac{\pi\bar{x}}{2}\right)\right\}, \qquad \bar{x} \in [0,1] \end{aligned}`,
          variables: 'D_t [mm], D_t0 [mm], A_t [mm²], e [mm], y_m(x̄) [-], x̄ ∈ [0,1] [-]',
          varList: [
            { symbolLatex: String.raw`D_t(\bar{x}),\, A_t(\bar{x})`, unit: 'mm, mm²', meaning: pick('Diámetro y área instantáneos de garganta con cota física mínima max(0.5 mm, 0.05·D_t0)', 'Instantaneous throat diameter and area subject to lower floor max(0.5 mm, 0.05·D_t0)', 'Diamètre et aire instantanés au col avec plancher physique max(0.5 mm, 0.05·D_t0)', 'Diametro e area istantanei di gola con limite minimo max(0.5 mm, 0.05·D_t0)') },
            { symbolLatex: String.raw`D_{t0}`, unit: 'mm', meaning: pick('Diámetro inicial nominal de la garganta', 'Initial nominal nozzle throat diameter', 'Diamètre initial nominal du col', 'Diametro iniziale nominale di gola') },
            { symbolLatex: String.raw`e`, unit: 'mm', meaning: pick('Variación total prescrita: e > 0 erosión térmica, e < 0 deposición de escoria (slag)', 'User-prescribed total throat shift: e > 0 ablative erosion, e < 0 slag deposition', 'Variation totale prescrite : e > 0 érosion, e < 0 dépôt de scories', 'Variazione totale prescritta: e > 0 erosione, e < 0 deposito di scorie') },
            { symbolLatex: String.raw`y_m(\bar{x})`, unit: '—', meaning: pick('6 perfiles normalizados seleccionables (m = 1 lineal, 2 exponencial (e^{x̄}−1)/(e−1), 3 cuadrática, 4 raíz √x̄, 5 parábola cóncava, 6 senoidal)', '6 selectable progression laws (m = 1 linear, 2 normalized exp (e^{x̄}−1)/(e−1), 3 quadratic, 4 √x̄, 5 concave 2x̄−x̄², 6 sin(πx̄/2))', '6 lois normalisées (linéaire, (e^{x̄}−1)/(e−1), x̄², √x̄, 2x̄−x̄², sin(πx̄/2))', '6 leggi normalizzate (lineare, (e^{x̄}−1)/(e−1), x̄², √x̄, 2x̄−x̄², sin(πx̄/2))') },
            { symbolLatex: String.raw`\bar{x}`, unit: '—', meaning: pick('Fracción de quemado ponderada por masa definida en Ec. (2.2)', 'Mass-weighted burn fraction defined in Eq. (2.2)', 'Fraction brûlée pondérée par la masse (Éq. 2.2)', 'Frazione bruciata ponderata sulla massa (Eq. 2.2)') },
          ],
        },
      ],
      assumptions: [
        pick(
          'Flujo cuasi-1D isentrópico desde cámara hasta el plano de salida o hasta el choque normal interno (donde se aplica el salto de Rankine-Hugoniot).',
          'Quasi-1D isentropic expansion up to the exit plane or internal normal shock (where Rankine-Hugoniot stagnation pressure jump applies).',
          'Écoulement quasi-1D isentropique jusqu’à la section de sortie ou au choc droit interne (saut de Rankine-Hugoniot).',
          'Flusso quasi-1D isoentropico fino all’uscita o all’urto normale interno (salto di Rankine-Hugoniot).'
        ),
        pick(
          'Pérdidas por fricción viscosa en pared, capa límite y desacople cinético bifásico englobadas en el rendimiento de tobera η_noz.',
          'Viscous wall friction, boundary-layer momentum loss, and two-phase velocity lag grouped into nozzle efficiency η_noz.',
          'Frottements visqueux, couche limite et pertes diphasiques regroupés dans le rendement de tuyère η_noz.',
          'Attrito viscoso, strato limite e ritardo bifase raggruppati nel rendimento dell’ugello η_noz.'
        ),
      ],
      limitations: [
        pick(
          'La variación de garganta e·y_m(x̄) es prescrita geométricamente por el usuario (no deduce cinética termo-química de ablación de grafito ni capa límite conjugada).',
          'Throat variation e·y_m(x̄) is parametrically prescribed rather than derived from conjugate graphite thermal-ablation kinetics.',
          'L’évolution du col e·y_m(x̄) est paramétrique et non déduite d’une cinétique ablative pariétale.',
          'L’evoluzione di gola e·y_m(x̄) è parametrica e non calcolata da cinetica ablativa termo-chimica.'
        ),
      ],
    },
    {
      id: 'flight_patm',
      number: '06',
      shortLabel: pick('Vuelo / Patm', 'Flight / Patm', 'Vol / Patm', 'Volo / Patm'),
      solverModule: 'apogee.ts',
      title: pick(
        'Vuelo Acoplado 2-DOF y Presión Ambiente Variable P_atm(h)',
        'Coupled 2-DOF Flight & Variable Ambient Pressure P_atm(h)',
        'Vol Couplé 2-DOF et Pression Ambiante Variable P_atm(h)',
        'Volo Accoppiato 2-DOF e Pressione Ambiente Variabile P_atm(h)'
      ),
      subtitle: pick(
        'Modo Estático vs acoplamiento bidireccional con Atmósfera Estándar US 1976, rampa de lanzamiento y recuperación',
        'Static test-stand mode vs two-way h(t) coupling with US Standard Atmosphere 1976, rail safety & recovery',
        'Mode Statique vs couplage h(t) avec Atmosphère Standard US 1976, rampe et récupération',
        'Modalità Statica vs accoppiamento h(t) con Atmosfera Standard US 1976, rampa e recupero'
      ),
      isOptionalModule: 'Patm(h)',
      overview: pick(
        'En modo Estático P_atm permanece constante (banco de ensayos). Al activar el acoplamiento P_atm(h), cada paso de combustión y vaciado avanza la trayectoria 2-DOF mediante el integrador RK2 de punto medio: la altitud h(t) consulta la Atmósfera Estándar US 1976 de 7 capas (0–84.852 km, raccordada a temperatura y presión de rampa), realimentando P_atm(h) tanto al término de empuje (P_e − P_atm)·A_e como al equilibrio de presión en cámara en tiempo real.',
        'In Static mode P_atm remains fixed (test-stand benchmark). Enabling optional P_atm(h) coupling advances a 2-DOF midpoint RK2 ascent integrator at every burn and blowdown step: instantaneous altitude h(t) queries the 7-layer US Standard Atmosphere 1976 (0–84.852 km anchored to launch-pad T/P), feeding back P_atm(h) into both nozzle pressure thrust and chamber gauge balance in real time.',
        'En mode Statique, P_atm reste fixe. En mode couplé P_atm(h), chaque pas intègre l’ascension 2-DOF par RK2 point-milieu sous Atmosphère Standard US 1976 à 7 couches (0–84.852 km recalée sur rampe), avec rétroaction directe sur la tuyère et la chambre.',
        'In modalità Statica P_atm è fissa. Con l’opzione P_atm(h), ogni passo avanza l’ascesa 2-DOF con integratore RK2 e Atmosfera Standard US 1976 a 7 strati (0–84.852 km raccordata in rampa), retroagendo su spinta e pressione in camera.'
      ),
      equations: [
        {
          eqNumber: '6.1',
          label: pick('Atmósfera Estándar US 1976 (7 capas) y gravedad local g(z)', 'US Standard Atmosphere 1976 (7 Layers) & Local Gravity g(z)', 'Atmosphère Standard US 1976 (7 couches) et gravité g(z)', 'Atmosfera Standard US 1976 (7 strati) e gravità locale g(z)'),
          formula: 'H = R_E z/(R_E+z),   g(z) = g_0[R_⊕/(R_⊕+z)]²,   P_ISA(H) = P_b[T(H)/T_b]^{−g_0/(R_air L)} (L≠0) ó P_b exp(−g_0 ΔH/(R_air T_b)) (L=0),   a_sound = √(γ_air R_air T)',
          latexFormula: String.raw`\begin{aligned} H &= \frac{R_E\,z}{R_E + z}, \qquad g(z) = g_0\left(\frac{R_\oplus}{R_\oplus + z}\right)^{\!2}, \qquad a_{\text{sound}} = \sqrt{\gamma_{\text{air}}\,R_{\text{air}}\,T} \\[4pt] P_{\text{ISA}}(H) &= \begin{cases} P_b\left[\dfrac{T_b + L\,(H - H_b)}{T_b}\right]^{\!-\frac{g_0}{R_{\text{air}}\,L}} & L \neq 0 \\[6pt] P_b\,\exp\!\left(-\dfrac{g_0\,(H - H_b)}{R_{\text{air}}\,T_b}\right) & L = 0 \end{cases}, \qquad \rho = \frac{P_{\text{atm}}}{R_{\text{air}}\,T} \end{aligned}`,
          variables: 'z / H [m], R_E = 6356766 m, g(z) [m/s²], R_⊕ = 6371000 m, H_b [m], T_b / T [K], L [K/m], P_b / P_ISA / P_atm [Pa], ρ [kg/m³], a_sound [m/s], R_air = 287.05287 J/(kg·K), γ_air = 1.4',
          varList: [
            { symbolLatex: String.raw`z,\, H`, unit: 'm', meaning: pick('Altitud geométrica sobre el nivel del mar (h_rampa + h_AGL) y altitud geopotencial (R_E = 6 356 766 m)', 'Geometric altitude ASL (h_pad + h_AGL) and geopotential altitude (R_E = 6,356,766 m)', 'Altitude géométrique et géopotentielle (R_E = 6 356 766 m)', 'Quota geometrica sul mare e quota geopotenziale (R_E = 6 356 766 m)') },
            { symbolLatex: String.raw`g(z),\, R_\oplus`, unit: 'm/s², m', meaning: pick('Gravedad local inversa al cuadrado con R_⊕ = 6 371 000 m y g₀ = 9.80665 m/s²', 'Local inverse-square gravity with mean Earth radius R_⊕ = 6,371,000 m and g₀ = 9.80665 m/s²', 'Gravité locale avec R_⊕ = 6 371 000 m et g₀ = 9.80665 m/s²', 'Gravità locale con R_⊕ = 6 371 000 m e g₀ = 9.80665 m/s²') },
            { symbolLatex: String.raw`H_b,\, T_b,\, L,\, P_b`, unit: 'm, K, K/m, Pa', meaning: pick('Base geopotencial, temperatura, gradiente térmico y presión en las 7 capas US 1976 (0–84.852 km; T_top = 186.946 K encima)', 'Layer base altitude, temperature, lapse rate, and pressure across 7 US 1976 layers (0–84.852 km; isothermal 186.946 K above)', 'Paramètres de base des 7 couches US 1976 (0–84.852 km ; 186.946 K au-delà)', 'Parametri di base dei 7 strati US 1976 (0–84.852 km; 186.946 K oltre)') },
            { symbolLatex: String.raw`P_{\text{atm}},\, T`, unit: 'Pa, K', meaning: pick('Presión ajustada por razón barométrica de rampa [0.5, 1.5] y temperatura raccordada linealmente hasta 11 km', 'Pressure scaled by clamped pad ratio [0.5, 1.5] and temperature blended linearly from pad ΔT up to 11 km', 'Pression recalée sur la rampe [0.5, 1.5] et température raccordée jusqu’à 11 km', 'Pressione scalata dalla rampa [0.5, 1.5] e temperatura raccordata fino a 11 km') },
            { symbolLatex: String.raw`\rho,\, a_{\text{sound}},\, R_{\text{air}},\, \gamma_{\text{air}}`, unit: 'kg/m³, m/s, J/(kg·K), —', meaning: pick('Densidad del aire, velocidad del sonido, R_air = 287.05287 J/(kg·K) y γ_air = 1.4', 'Air density, speed of sound, R_air = 287.05287 J/(kg·K), and γ_air = 1.4', 'Masse volumique de l’air, célérité du son, R_air = 287.05287 J/(kg·K) et γ_air = 1.4', 'Densità dell’aria, velocità del suono, R_air = 287.05287 J/(kg·K) e γ_air = 1.4') },
          ],
        },
        {
          eqNumber: '6.2',
          label: pick('Ecuaciones de ascenso 2-DOF, arrastre Mach y salida de rampa', '2-DOF Ascent Equations, Mach Drag, Recovery & Safe Rail Speed', 'Équations d’ascension 2-DOF, traînée Mach et sortie de rampe', 'Equazioni di ascesa 2-DOF, resistenza Mach e uscita rampa'),
          formula: 'm(t)·a = F(P_atm) − D(h,v_air,M) − m(t)·g(h)·ĵ,   v_air = (v_x−v_wind, v_y),   D = ½ ρ v_air² [A_ref C_D(M) + (C_D A)_chute],   v_rail,min = max(15, 4.5|v_wind|)',
          latexFormula: String.raw`\begin{aligned} m(t)\,\mathbf{a} &= \mathbf{F}\big(P_{\text{atm}}(h)\big) - \mathbf{D}\big(h, \mathbf{v}_{\text{air}}, M\big) - m(t)\,g(h)\,\hat{\mathbf{j}}, \qquad \mathbf{v}_{\text{air}} = \big(v_x - v_{\text{wind}},\, v_y\big) \\[4pt] D &= \tfrac{1}{2}\rho(h)\,v_{\text{air}}^2\!\left(A_{\text{ref}}\,C_D(M) + (C_D A)_{\text{chute}}(t)\right), \qquad v_{\text{rail,min}} = \max\!\big(15\;\text{m/s},\; 4.5\,|v_{\text{wind}}|\big) \end{aligned}`,
          variables: 'm(t) [kg], a [m/s²], F [N], v_air / v_wind [m/s], M [-], D [N], A_ref [m²], C_D(M) [-], (C_D A)_chute [m²], v_rail,min [m/s]',
          varList: [
            { symbolLatex: String.raw`m(t),\, \mathbf{a}`, unit: 'kg, m/s²', meaning: pick('Masa instantánea del cohete (m_seca + m_prop(t)) y aceleración 2D integrada por RK2 punto medio', 'Instantaneous vehicle mass (m_dry + m_prop(t)) and 2D acceleration integrated via RK2 midpoint', 'Masse instantanée (m_sec + m_prop(t)) et accélération 2D intégrée par RK2 point-milieu', 'Massa istantanea (m_secco + m_prop(t)) e accelerazione 2D integrata con RK2') },
            { symbolLatex: String.raw`\mathbf{F},\, \hat{\mathbf{j}}`, unit: 'N, —', meaning: pick('Vector empuje (guiado por rampa θ₀ si s < L_rail; luego alineado progresivamente vía q_air/50) y versor vertical', 'Thrust vector (constrained along rail angle θ₀ while s < L_rail; then aligned smoothly via q_air/50) and vertical unit vector', 'Vecteur poussée (guidé sur rampe θ₀ puis aligné sur le vent relatif via q_air/50) et vecteur unitaire vertical', 'Vettore spinta (guidato su rampa θ₀ poi allineato via q_air/50) e versore verticale') },
            { symbolLatex: String.raw`\mathbf{v}_{\text{air}},\, v_{\text{wind}},\, M`, unit: 'm/s, —', meaning: pick('Velocidad relativa al aire, viento horizontal constante y número de Mach v_air/a_sound', 'Airspeed relative vector, horizontal wind speed, and Mach number v_air/a_sound', 'Vitesse relative air, vent horizontal et nombre de Mach v_air/a_sound', 'Velocità relativa all’aria, vento orizzontale e numero di Mach v_air/a_sound') },
            { symbolLatex: String.raw`D,\, A_{\text{ref}},\, C_D(M)`, unit: 'N, m², —', meaning: pick('Resistencia aerodinámica, área frontal π·d_cohete²/4 y curva Mach–C_D interpolada linealmente', 'Aerodynamic drag, reference cross-section π·d_rocket²/4, and linearly interpolated Mach–C_D curve', 'Traînée aérodynamique, maître-couple π·d_fusée²/4 et courbe Mach–C_D interpolée', 'Resistenza aerodinamica, sezione frontale π·d_razzo²/4 e curva Mach–C_D interpolata') },
            { symbolLatex: String.raw`(C_D A)_{\text{chute}}(t)`, unit: 'm²', meaning: pick('Área efectiva de paracaídas en descenso (0 en ascenso/balístico; rampa lineal de inflado de 1.25 s)', 'Active parachute drag area during recovery descent (0 in ascent/ballistic; 1.25 s linear inflation ramp)', 'Surface traînée parachute en descente (0 en montée/balistique ; déploiement linéaire sur 1.25 s)', 'Area di resistenza paracadute in discesa (0 in ascesa/balistico; rampa di gonfiaggio 1.25 s)') },
            { symbolLatex: String.raw`v_{\text{rail,min}}`, unit: 'm/s', meaning: pick('Velocidad mínima segura al abandonar la guía (4.5·|v_wind| limita el ángulo de ataque inicial a ≤ ~12.5°, mínimo 15 m/s)', 'Minimum safe rail-exit speed (4.5·|v_wind| keeps exit angle of attack ≤ ~12.5°, 15 m/s floor)', 'Vitesse minimale de sortie de rampe (4.5·|v_wind| limite l’incidence à ≤ ~12.5°, plancher 15 m/s)', 'Velocità minima di uscita rampa (4.5·|v_wind| limita l’incidenza a ≤ ~12.5°, minimo 15 m/s)') },
          ],
        },
      ],
      assumptions: [
        pick(
          'Vehículo modelado como masa puntual 2-DOF en el plano vertical con alineamiento aerodinámico pasivo tras abandonar la rampa (weathercocking suavizado por presión dinámica q_air).',
          'Point-mass 2-DOF vertical-plane vehicle assuming passive aerodynamic weathercocking along relative airspeed after rail clearance.',
          'Modèle point matériel 2-DOF dans le plan vertical supposé aérodynamiquement stable en sortie de rampe.',
          'Veicolo a punto materiale 2-DOF nel piano verticale con allineamento aerodinamico passivo dopo l’uscita dalla rampa.'
        ),
        pick(
          'Descenso configurable en modo balístico (sin paracaídas), despliegue único en apogeo o doble despliegue (drogue en apogeo + principal a H_main).',
          'Supports ballistic descent (no chute), single apogee chute deployment, or dual deployment (apogee drogue + main chute at target altitude H_main).',
          'Récupération configurable : balistique, parachute unique à l’apogée ou double déploiement (drogue + principal à H_main).',
          'Recupero configurabile: balistico, paracadute singolo all’apogeo o doppio dispiegamento (drogue + principale a H_main).'
        ),
      ],
      limitations: [
        pick(
          'No resuelve dinámica rotacional completa de 6 grados de libertad (oscilaciones de cabeceo por margen estático CP–CG, acoplamiento de alabeo/spin ni aeroelasticidad de aletas).',
          'Does not simulate full 6-DOF rigid-body attitude dynamics (CP–CG pitch oscillations, roll-pitch coupling, or fin flutter).',
          'Ne modélise pas la dynamique rigide à 6 degrés de liberté (oscillations CP–CG, couplage de roulis, flottement).',
          'Non simula la dinamica rigida completa a 6 gradi di libertà (oscillazioni CP–CG, accoppiamento di rollio, flutter).'
        ),
      ],
    },
    {
      id: 'structure_optimization',
      number: '07',
      shortLabel: pick('Estructura / IA', 'Struct. & DE', 'Struct. & DE', 'Struttura / DE'),
      solverModule: 'motorStructure.ts · differentialEvolution.ts · monteCarlo.ts',
      title: pick(
        'Integridad Estructural, Smart Search (DE), Monte Carlo y Estudio',
        'Structural Limits, Smart Search (DE), Monte Carlo & Study Lab',
        'Intégrité Structurelle, Smart Search (DE), Monte Carlo et Étude',
        'Integrità Strutturale, Smart Search (DE), Monte Carlo e Studio'
      ),
      subtitle: pick(
        'Criterios de carcasa P_adm (Lamé + tornillería ISO), Evolución Diferencial DE/rand/1/bin y propagación Box-Muller',
        'Casing limits P_adm (Lamé + ISO bolts), DE/rand/1/bin optimizer, Box-Muller Monte Carlo UQ & test-stand overlays',
        'Limites P_adm (Lamé + visserie ISO), Évolution Différentielle DE/rand/1/bin et Monte Carlo Box-Muller',
        'Limiti P_adm (Lamé + bulloni ISO), Evoluzione Differenziale DE/rand/1/bin e Monte Carlo Box-Muller'
      ),
      overview: pick(
        'El módulo estructural calcula P_adm como el mínimo de cuatro modos límite a temperatura ambiente (Al 6082-T6, AISI 304 o material personalizado, con masa estimada m_motor = 1.3·m_cyl). Smart Search combina inicialización por Hipercubo Latino (LHS) y Evolución Diferencial determinista (DE/rand/1/bin con semillas Mulberry32 y reglas de factibilidad de Deb). Monte Carlo propaga perturbaciones gaussianas independientes (Box-Muller) en 7 grupos de incertidumbre y el módulo Estudio compara barridos paramétricos con ensayos experimentales de banco.',
        'The structural kernel defines P_adm as the minimum of four room-temperature limit states (Al 6082-T6, AISI 304, or custom alloy, with m_motor = 1.3·m_cyl). Smart Search combines Latin Hypercube Sampling (LHS) and deterministic DE/rand/1/bin (Mulberry32 PRNG + Deb’s feasibility-first rules, supporting coupled apogee and optional T₀(t)). Monte Carlo propagates independent Gaussian perturbations (Box-Muller) across 7 uncertainty groups, while Study Lab compares sweeps against static test-stand data.',
        'Le module structurel détermine P_adm comme le minimum de quatre états limites à température ambiante (m_moteur = 1.3·m_cyl). Smart Search associe LHS et Évolution Différentielle DE/rand/1/bin (règles de Deb). Monte Carlo propage 7 groupes gaussiens (Box-Muller) et Étude compare aux essais au banc.',
        'Il modulo strutturale calcola P_adm come minimo di quattro stati limite a temperatura ambiente (m_motore = 1.3·m_cyl). Smart Search combina LHS ed Evoluzione Differenziale DE/rand/1/bin (regole di Deb). Monte Carlo propaga 7 gruppi gaussiani (Box-Muller) e Studio confronta curve sperimentali.'
      ),
      equations: [
        {
          eqNumber: '7.1',
          label: pick('Tubo de pared gruesa (Lamé) y 3 modos de cierre atornillado radial', 'Lamé Thick-Wall Cylinder & 3 Bolted Closure Checks', 'Critère de Lamé et 3 vérifications de fermeture boulonnée', 'Criterio di Lamé e 3 verifiche di chiusura bullonata'),
          formula: 'P_cyl = (σ_y/SF)(r_o²−r_i²)/(r_o²+r_i²),   P_bolt = (N_b A_s σ_{y,b}/(√3·SF))/(πr_i²),   P_bear = (1.5 N_b d t_wall σ_y/SF)/(πr_i²),   P_net = ((π(r_o²−r_i²)−N_b d t_wall)σ_y/SF)/(πr_i²)',
          latexFormula: String.raw`\begin{aligned} P_{\text{cyl}} &= \frac{\sigma_y}{\text{SF}}\,\frac{r_o^2 - r_i^2}{r_o^2 + r_i^2}, \qquad P_{\text{bolt}} = \frac{N_b\,A_s\,\sigma_{y,b}}{\sqrt{3}\,\text{SF}\,\pi r_i^2} \\[4pt] P_{\text{bear}} &= \frac{1.5\,N_b\,d\,t_{\text{wall}}\,\sigma_y}{\text{SF}\,\pi r_i^2}, \qquad P_{\text{net}} = \frac{\big[\pi(r_o^2 - r_i^2) - N_b\,d\,t_{\text{wall}}\big]\,\sigma_y}{\text{SF}\,\pi r_i^2}, \qquad P_{\text{adm}} = \min\!\big(P_{\text{cyl}},\,P_{\text{bolt}},\,P_{\text{bear}},\,P_{\text{net}}\big) \end{aligned}`,
          variables: 'r_i / r_o / t_wall [mm], σ_y / σ_{y,b} [MPa], SF [-], N_b [-], d [mm], A_s [mm²], P_cyl / P_bolt / P_bear / P_net / P_adm [MPa]',
          varList: [
            { symbolLatex: String.raw`r_i,\, r_o,\, t_{\text{wall}}`, unit: 'mm', meaning: pick('Radio interior D_c/2, radio exterior r_i + t_wall y espesor de pared de carcasa', 'Inner bore radius D_c/2, outer radius r_i + t_wall, and casing wall thickness', 'Rayon interne D_c/2, rayon externe r_i + t_wall et épaisseur de paroi', 'Raggio interno D_c/2, raggio esterno r_i + t_wall e spessore parete') },
            { symbolLatex: String.raw`\sigma_y,\, \text{SF}`, unit: 'MPa, —', meaning: pick('Límite elástico de la carcasa (Al 6082-T6: 250 MPa; AISI 304: 215 MPa) y factor de seguridad', 'Casing tensile yield strength (Al 6082-T6: 250 MPa; AISI 304: 215 MPa) and safety factor', 'Limite d’élasticité du tube (Al 6082-T6 : 250 MPa ; AISI 304 : 215 MPa) et facteur de sécurité', 'Snervamento del tubo (Al 6082-T6: 250 MPa; AISI 304: 215 MPa) e fattore di sicurezza') },
            { symbolLatex: String.raw`N_b,\, d,\, A_s,\, \sigma_{y,b}`, unit: '—, mm, mm², MPa', meaning: pick('Número de pernos radiales, diámetro nominal (M3–M12), área resistente ISO y límite elástico del tornillo (A2-70: 450; A4-80: 600; 8.8: 640; 10.9: 940; 12.9: 1100)', 'Radial bolt count, nominal metric diameter (M3–M12), ISO tensile stress area, and bolt yield strength (A2-70: 450; A4-80: 600; 8.8: 640; 10.9: 940; 12.9: 1100)', 'Nombre de vis radiales, diamètre nominal (M3–M12), section résistante ISO et limite élastique vis', 'Numero di bulloni radiali, diametro nominale (M3–M12), area resistente ISO e snervamento bullone') },
            { symbolLatex: String.raw`P_{\text{cyl}},\, P_{\text{bolt}}`, unit: 'MPa', meaning: pick('Presión límite circunferencial de Lamé en pared interna y cortadura simple Von Mises en pernos (τ_y = σ_{y,b}/√3)', 'Lamé inner-wall hoop limit pressure and Von Mises single-shear bolt limit (τ_y = σ_{y,b}/√3)', 'Pression limite circonférentielle de Lamé et cisaillement simple Von Mises des vis (τ_y = σ_{y,b}/√3)', 'Pressione limite circonferenziale di Lamé e taglio singolo Von Mises sui bulloni (τ_y = σ_{y,b}/√3)') },
            { symbolLatex: String.raw`P_{\text{bear}},\, P_{\text{net}}`, unit: 'MPa', meaning: pick('Aplastamiento en pared del tubo (1.5·σ_y sobre N_b·d·t_wall) y tracción axial en sección neta perforada', 'Casing hole bearing limit (1.5·σ_y over N_b·d·t_wall) and perforated casing net-section axial tension', 'Matage de paroi (1.5·σ_y sur N_b·d·t_wall) et traction axiale sur section nette perforée', 'Rifollamento sulla parete (1.5·σ_y su N_b·d·t_wall) e trazione assiale su sezione netta forata') },
            { symbolLatex: String.raw`P_{\text{adm}}`, unit: 'MPa', meaning: pick('Presión máxima admisible gobernante (solo P_cyl si el cierre no es atornillado; 1 MPa = 10 bar)', 'Governing maximum admissible pressure (equals P_cyl if bolted closure disabled; 1 MPa = 10 bar)', 'Pression maximale admissible (égale à P_cyl sans fermeture boulonnée ; 1 MPa = 10 bar)', 'Pressione massima ammissibile (uguale a P_cyl senza chiusura bullonata; 1 MPa = 10 bar)') },
          ],
        },
        {
          eqNumber: '7.2',
          label: pick('Mutación DE/rand/1/bin, muestreo Box-Muller y elipses CEP', 'DE/rand/1/bin Mutation, Box-Muller Sampling & CEP Ellipses', 'Mutation DE/rand/1/bin, Box-Muller et ellipses CEP', 'Mutazione DE/rand/1/bin, campionamento Box-Muller ed ellissi CEP'),
          formula: 'v_i = x_{r1} + F·(x_{r2} − x_{r3})   [F ∈ [0.5, 0.9], CR = 0.85],     Z = √(−2 ln U_1)·cos(2π U_2),   X_run = μ + σ·Z,   r_p = √(c_p λ_{1,2})',
          latexFormula: String.raw`\begin{aligned} \mathbf{v}_i &= \mathbf{x}_{r1} + F\left(\mathbf{x}_{r2} - \mathbf{x}_{r3}\right), \qquad F \in [0.5,\,0.9], \quad \text{CR} = 0.85 \\[4pt] Z &= \sqrt{-2\ln U_1}\,\cos(2\pi U_2), \qquad X_{\text{run}} = \mu + \sigma\,Z, \qquad r_p = \sqrt{c_p\,\lambda_{1,2}} \end{aligned}`,
          variables: 'x_{r1..r3} / v_i [-], F ∈ [0.5,0.9] [-], CR = 0.85 [-], U_1 / U_2 [-], Z [-], μ / σ / X_run [mixed], r_p [m], c_p [-], λ_{1,2} [m²]',
          varList: [
            { symbolLatex: String.raw`\mathbf{x}_{r1..r3},\, \mathbf{v}_i`, unit: '—', meaning: pick('Tres individuos distintos normalizados en [0,1]^D e individuo mutante con reflexión en bordes (población inicial LHS)', 'Three distinct normalized [0,1]^D vectors and boundary-reflected mutant vector (LHS initial population)', 'Trois individus distincts normalisés dans [0,1]^D et vecteur mutant réfléchi aux bornes (population initiale LHS)', 'Tre individui distinti normalizzati in [0,1]^D e vettore mutante riflesso ai bordi (popolazione LHS)') },
            { symbolLatex: String.raw`F,\, \text{CR}`, unit: '—', meaning: pick('Factor de escala con dithering [0.5, 0.9] y tasa de cruce binomial (selección jerárquica por factibilidad de Deb)', 'Dithered differential scale factor [0.5, 0.9] and binomial crossover rate (Deb’s feasibility-first selection)', 'Facteur d’échelle [0.5, 0.9] et taux de croisement binomial (règles de faisabilité de Deb)', 'Fattore di scala [0.5, 0.9] e probabilità di crossover binomiale (regole di ammissibilità di Deb)') },
            { symbolLatex: String.raw`U_1,\, U_2,\, Z`, unit: '—', meaning: pick('Variables uniformes (0,1) del generador determinista Mulberry32 y variable normal estándar N(0,1)', 'Uniform (0,1) draws from deterministic Mulberry32 PRNG and standard normal N(0,1) variate', 'Tirages uniformes (0,1) Mulberry32 et variable normale centrée réduite N(0,1)', 'Estrazioni uniformi (0,1) Mulberry32 e variabile normale standard N(0,1)') },
            { symbolLatex: String.raw`\mu,\, \sigma,\, X_{\text{run}}`, unit: 'var.', meaning: pick('Media nominal, desviación típica y muestra perturbada acotada físicamente en los 7 grupos Monte Carlo', 'Nominal mean, standard deviation, and physically clamped sample across 7 Monte Carlo uncertainty groups', 'Moyenne nominale, écart-type et tirage borné sur les 7 groupes d’incertitude Monte Carlo', 'Media nominale, deviazione standard e campione limitato sui 7 gruppi di incertezza Monte Carlo') },
            { symbolLatex: String.raw`r_p,\, c_p,\, \lambda_{1,2}`, unit: 'm, —, m²', meaning: pick('Semiejes de dispersión en tierra desde los autovalores de covarianza 2D λ₁,₂ con cuantiles χ²₂: c₅₀ = 1.3863 y c₉₀ = 4.6052', 'Ground dispersion ellipse semi-axes from 2D covariance eigenvalues λ₁,₂ with χ²₂ quantiles c₅₀ = 1.3863 and c₉₀ = 4.6052', 'Demi-axes d’ellipse d’impact issus des valeurs propres λ₁,₂ avec quantiles χ²₂ c₅₀ = 1.3863 et c₉₀ = 4.6052', 'Semiassi dell’ellisse di impatto dagli autovalori λ₁,₂ con quantili χ²₂ c₅₀ = 1.3863 e c₉₀ = 4.6052') },
          ],
        },
      ],
      assumptions: [
        pick(
          'Resistencia mecánica evaluada a temperatura ambiente nominal asumiendo liner/aislamiento térmico suficiente durante la combustión.',
          'Structural allowables evaluated at room temperature assuming thermal liner insulation prevents casing overheating.',
          'Propriétés mécaniques évaluées à température ambiante nominale sous protection thermique adéquate.',
          'Limiti meccanici valutati a temperatura ambiente nominale assumendo isolamento termico adeguato.'
        ),
        pick(
          'Las perturbaciones estocásticas de Monte Carlo son independientes y siguen distribuciones normales truncadas físicamente en valores positivos cuando aplica.',
          'Monte Carlo stochastic perturbations are independent and follow Gaussian distributions clamped to physically positive bounds.',
          'Les variables Monte Carlo sont échantillonnées indépendamment selon des lois normales bornées.',
          'Le variabili Monte Carlo sono campionate indipendentemente da distribuzioni normali limitate fisicamente.'
        ),
      ],
      limitations: [
        pick(
          'P_adm no modela concentración local de tensiones en ranuras de circlip ni roscas finas; nunca sustituye análisis FEM ni prueba hidrostática física de la carcasa.',
          'P_adm does not analyze snap-ring groove or thread-root stress concentrations and never replaces FEA or physical hydrotesting.',
          'P_adm ne modélise pas les concentrations de contrainte sur gorges/filetages et ne remplace ni la FEA ni l’épreuve hydrostatique.',
          'P_adm non modella concentrazioni di tensione su cave o filettature e non sostituisce FEM né prova idrostatica.'
        ),
      ],
    },
    {
      id: 'nomenclature',
      number: '08',
      shortLabel: pick('Símbolos', 'Symbols', 'Symboles', 'Simboli'),
      solverModule: 'SI Base / Aerospace Units',
      title: pick(
        'Nomenclatura Completa y Unidades SI',
        'Complete Nomenclature & SI Units',
        'Nomenclature Complète et Unités SI',
        'Nomenclatura Completa e Unità SI'
      ),
      subtitle: pick(
        'Diccionario estandarizado de todas las variables y constantes físicas empleadas en HERMES',
        'Standardized dictionary of all variables and physical constants across HERMES solvers and PDF reports',
        'Dictionnaire normalisé de toutes les grandeurs physiques des solveurs HERMES et des rapports PDF',
        'Dizionario standardizzato di tutte le grandezze fisiche nei risolutori HERMES e nei report PDF'
      ),
      overview: pick(
        'Los cálculos internos de conservación y dinámica operan estrictamente en unidades coherentes del Sistema Internacional (m, kg, s, K, Pa, N, J), aplicando conversiones explícitas desde las unidades prácticas de entrada e informe (mm, g/cm³, MPa, bar) mediante los factores exactos indicados en cada ecuación.',
        'Internal conservation and dynamics routines operate strictly in coherent SI units (m, kg, s, K, Pa, N, J), applying explicit conversion factors (10⁻⁶, 10⁶, 10⁻⁹) from practical input and reporting units (mm, g/cm³, MPa, bar).',
        'Les solveurs internes opèrent strictement en unités SI cohérentes (m, kg, s, K, Pa, N, J), avec facteurs de conversion explicites depuis les unités pratiques d’entrée et de rapport (mm, g/cm³, MPa, bar).',
        'I risolutori interni operano rigorosamente in unità SI coerenti (m, kg, s, K, Pa, N, J), applicando fattori di conversione espliciti dalle unità pratiche di ingresso e report (mm, g/cm³, MPa, bar).'
      ),
      assumptions: [],
      limitations: [],
    },
    {
      id: 'citations',
      number: '09',
      shortLabel: pick('Citas y Bib.', 'Citations', 'Citations', 'Citazioni'),
      solverModule: 'BibTeX · IEEE · APA 7',
      title: pick(
        'Cómo Citar HERMES y Bibliografía Verificada',
        'How to Cite HERMES & Verified Bibliography',
        'Comment Citer HERMES et Bibliographie Vérifiée',
        'Come Citare HERMES e Bibliografia Verificata'
      ),
      subtitle: pick(
        'Generador de cita académica en 1 clic y fuentes técnicas reales consultadas',
        'One-click academic citation generator and verified technical literature sources',
        'Générateur de citation académique en un clic et références bibliographiques vérifiées',
        'Generatore di citazioni accademiche in un clic e fonti bibliografiche verificate'
      ),
      overview: pick(
        'Si empleas HERMES en Trabajos Fin de Grado (TFG), Trabajos Fin de Máster (TFM), memorias de cohetería experimental o publicaciones docentes, copia la referencia bibliográfica oficial junto con las obras científicas y técnicas que respaldan cada módulo del simulador.',
        'When using HERMES in undergraduate/master theses, experimental rocketry reports, or university courses, copy the official software citation below alongside the verified technical literature supporting each module.',
        'Si vous utilisez HERMES dans un mémoire universitaire, rapport de fuséologie ou cours, copiez la citation officielle ci-dessous avec les références vérifiées correspondantes.',
        'Se utilizzi HERMES in tesi universitarie, memorie tecniche o didattica, copia la citazione ufficiale nel formato desiderato insieme alle fonti scientifiche verificate.'
      ),
      assumptions: [],
      limitations: [],
    },
  ];

  const nomenclature: NomenclatureRow[] = [
    // Part I: Chamber, Grains, Internal Ballistics & Thermochemistry
    { group: 'chamber', symbol: 'Δt, t_k, t_burn, t_fin', symbolLatex: String.raw`\Delta t,\; t_k,\; t_{\text{burn}},\; t_{\text{fin}}`, name: pick('Paso temporal, instante k, tiempo de combustión y cola', 'Time step, discrete time, burn time & thrust cutoff', 'Pas de temps, instant k, durée de combustion et fin', 'Passo temporale, istante k, durata combustione e coda'), unit: 's', notes: pick('t_fin marca último paso con F_TTI > 1 N', 't_fin marks last step with F_TTI > 1 N', 't_fin marque dernier instant F_TTI > 1 N', 't_fin indica ultimo istante F_TTI > 1 N') },
    { group: 'chamber', symbol: 'D_c, L_c, D_avail', symbolLatex: String.raw`D_c,\; L_c,\; D_{\text{avail}}`, name: pick('Diámetro/longitud de cámara y diámetro útil de grano', 'Chamber bore/length & usable grain outer diameter', 'Diamètre/longueur chambre et diamètre utile', 'Diametro/lunghezza camera e diametro utile'), unit: 'mm', notes: pick('D_avail = D_c − 2 t_liner − 2 t_inhib', 'D_avail = D_c − 2 t_liner − 2 t_inhib', 'D_avail = D_c − 2 t_liner − 2 t_inhib', 'D_avail = D_c − 2 t_liner − 2 t_inhib') },
    { group: 'chamber', symbol: 't_liner, t_inhib', symbolLatex: String.raw`t_{\text{liner}},\; t_{\text{inhib}}`, name: pick('Espesor radial de liner térmico e inhibidor exterior', 'Radial thermal liner & outer inhibitor thicknesses', 'Épaisseur radiale liner et inhibiteur externe', 'Spessore radiale liner e inibitore esterno'), unit: 'mm', notes: pick('Materiales inertes descontados de V_c,net', 'Inert sleeves deducted from net V_c,net', 'Inertes et déduits de V_c,net', 'Inerti e sottratti da V_c,net') },
    { group: 'chamber', symbol: 'D_0, d_0, L_0, N_seg', symbolLatex: String.raw`D_0,\; d_0,\; L_0,\; N_{\text{seg}}`, name: pick('Diámetros ext./port, longitud de segmento y nº de segmentos', 'Grain OD/port ID, segment length & segment count', 'Diamètres ext./canal, longueur et nombre segments', 'Diametri est./canale, lunghezza e numero segmenti'), unit: 'mm / —', notes: pick('L_0·N_seg ≤ L_c', 'L_0·N_seg ≤ L_c', 'L_0·N_seg ≤ L_c', 'L_0·N_seg ≤ L_c') },
    { group: 'chamber', symbol: 'x_g, w_0,g, w_g, x̄', symbolLatex: String.raw`x_g,\; w_{0,g},\; w_g,\; \bar{x}`, name: pick('Espesor quemado, web inicial/restante y fracción de quemado', 'Burned web, initial/remaining web & burn progress', 'Épaisseur brûlée, web initial/restant et avancement', 'Spessore bruciato, web iniziale/residuo e avanzamento'), unit: 'mm / —', notes: pick('x̄ ∈ [0, 1] ponderado por m_{g,0}', 'x̄ ∈ [0, 1] mass-weighted by m_{g,0}', 'x̄ ∈ [0, 1] pondéré par m_{g,0}', 'x̄ ∈ [0, 1] pesato su m_{g,0}') },
    { group: 'chamber', symbol: 'A_bc, A_be, A_bs, A_b', symbolLatex: String.raw`A_{bc},\; A_{be},\; A_{bs},\; A_b`, name: pick('Áreas activas: canal interno, caras extremas, exterior y total', 'Active burn areas: core, ends, outer shell & total', 'Surfaces actives : canal, bouts, externe et totale', 'Aree attive: canale, estremità, esterna e totale'), unit: 'mm²', notes: pick('Controladas por ci, ei, osi ∈ {0, 1}', 'Toggled via ci, ei, osi ∈ {0, 1}', 'Pilotées par ci, ei, osi ∈ {0, 1}', 'Controllate da ci, ei, osi ∈ {0, 1}') },
    { group: 'chamber', symbol: 'A_duct, K_n', symbolLatex: String.raw`A_{\text{duct}},\; K_n`, name: pick('Área de paso libre y relación de Klemmung', 'Port/annular flow area & Klemmung ratio', 'Section libre de passage et rapport Kn', 'Area di passaggio libero e rapporto Kn'), unit: 'mm² / —', notes: pick('K_n = Σ A_b / A_t', 'K_n = Σ A_b / A_t', 'K_n = Σ A_b / A_t', 'K_n = Σ A_b / A_t') },
    { group: 'chamber', symbol: 'ρ_ideal, f_ρ, ρ_real', symbolLatex: String.raw`\rho_{\text{ideal}},\; f_\rho,\; \rho_{\text{real}}`, name: pick('Densidad ideal, factor de compactación y densidad real', 'Ideal density, compaction ratio & real density', 'Densité idéale, facteur de compaction et réelle', 'Densità ideale, fattore compattazione e reale'), unit: 'g/cm³ / —', notes: pick('ρ_real = ρ_ideal·f_ρ', 'ρ_real = ρ_ideal·f_ρ', 'ρ_real = ρ_ideal·f_ρ', 'ρ_real = ρ_ideal·f_ρ') },
    { group: 'chamber', symbol: 'm_g, V_g, ṁ_gen', symbolLatex: String.raw`m_g,\; V_g,\; \dot{m}_{\text{gen}}`, name: pick('Masa sólida de grano, volumen sólido y caudal generado', 'Solid grain mass, solid volume & gas generation rate', 'Masse solide du bloc, volume solide et débit généré', 'Massa solida grano, volume solido e portata generata'), unit: 'kg / mm³ / kg/s', notes: pick('m_g = 10⁻⁶·ρ_real·V_g', 'm_g = 10⁻⁶·ρ_real·V_g', 'm_g = 10⁻⁶·ρ_real·V_g', 'm_g = 10⁻⁶·ρ_real·V_g') },
    { group: 'chamber', symbol: 'r, a_i, n_i', symbolLatex: String.raw`r,\; a_i,\; n_i`, name: pick('Tasa lineal de quemado y coeficientes Saint-Robert por tramo', 'Linear burn rate & piecewise Saint-Robert coefficients', 'Vitesse de combustion et coefficients Saint-Robert', 'Velocità di regressione e coefficienti Saint-Robert'), unit: 'mm/s / mm/(s·MPaⁿ) / —', notes: pick('Seleccionados por P₀ [MPa]', 'Selected by absolute P₀ [MPa]', 'Sélectionnés selon P₀ [MPa]', 'Selezionati da P₀ [MPa]') },
    { group: 'chamber', symbol: 'k_v, G*', symbolLatex: String.raw`k_v,\; G^*`, name: pick('Ganancia de combustión erosiva y umbral crítico A_duct/A_{t,0}', 'Erosive burning gain & critical A_duct/A_{t,0} threshold', 'Gain de combustion érosive et seuil critique G*', 'Guadagno erosivo e soglia critica A_duct/A_{t,0}'), unit: '—', notes: pick('Activo cuando A_duct/A_{t,0} < G*', 'Active when A_duct/A_{t,0} < G*', 'Actif lorsque A_duct/A_{t,0} < G*', 'Attivo quando A_duct/A_{t,0} < G*') },
    { group: 'chamber', symbol: 'm_gas, V_free, λ', symbolLatex: String.raw`m_{\text{gas}},\; V_{\text{free}},\; \lambda`, name: pick('Masa gaseosa en cámara, volumen libre neto y tasa de vaciado', 'Stored chamber gas mass, net free volume & blowdown rate', 'Masse gazeuse stockée, volume libre net et constante λ', 'Massa gassosa in camera, volume libero netto e tasso λ'), unit: 'kg / m³ / s⁻¹', notes: pick('EDO exacta por paso; V_free = V_c,net − 10⁻⁹·ΣV_g', 'Exact step ODE; V_free = V_c,net − 10⁻⁹·ΣV_g', 'EDO exacte ; V_free = V_c,net − 10⁻⁹·ΣV_g', 'EDO esatta; V_free = V_c,net − 10⁻⁹·ΣV_g') },
    { group: 'chamber', symbol: 'P₀, P₀,gage, P_med,gage', symbolLatex: String.raw`P_0,\; P_{0,\text{gage}},\; P_{\text{med,gage}}`, name: pick('Presión absoluta, manométrica instantánea y manométrica media', 'Absolute, instantaneous gauge & burn-averaged gauge pressure', 'Pression absolue, relative et moyenne active', 'Pressione assoluta, relativa e media attiva'), unit: 'MPa (bar)', notes: pick('P₀ = P_atm(h) + P₀,gage', 'P₀ = P_atm(h) + P₀,gage', 'P₀ = P_atm(h) + P₀,gage', 'P₀ = P_atm(h) + P₀,gage') },
    { group: 'chamber', symbol: 'ṅ_{b,g}, M_tot, k_tot, R_tot, R_u', symbolLatex: String.raw`\dot{n}_{b,g},\; M_{\text{tot}},\; k_{\text{tot}},\; R_{\text{tot}},\; R_u`, name: pick('Caudal molar, masa molar, razón k, R específica y R universal', 'Molar flow, mixture molar mass, k, specific R & universal R_u', 'Débit molaire, masse molaire, k, R spécifique et R_u', 'Portata molare, massa molare, k, R specifica e R_u'), unit: 'mol/s / g/mol / — / J/(kg·K)', notes: pick('R_u = 8314 J/(kmol·K); R_tot = R_u/M_tot', 'R_u = 8314 J/(kmol·K); R_tot = R_u/M_tot', 'R_u = 8314 J/(kmol·K) ; R_tot = R_u/M_tot', 'R_u = 8314 J/(kmol·K); R_tot = R_u/M_tot') },
    { group: 'chamber', symbol: 'T₀(t), T₀,nom, η_c', symbolLatex: String.raw`T_0(t),\; T_{0,\text{nom}},\; \eta_c`, name: pick('Temperatura de cámara, llama nominal y eficiencia combustión', 'Chamber stagnation temp, nominal flame temp & η_c', 'Température chambre, flamme nominale et rendement η_c', 'Temperatura camera, fiamma nominale ed efficienza η_c'), unit: 'K / K / —', notes: pick('Modo Clásico η_c·T₀,nom o balance T₀(t)', 'Classic η_c·T₀,nom or transient T₀(t)', 'Classique η_c·T₀,nom ou bilan T₀(t)', 'Classica η_c·T₀,nom o bilancio T₀(t)') },
    { group: 'chamber', symbol: 'ΔH_ref, Δh°_f, ν, m_react', symbolLatex: String.raw`\Delta H_{\text{ref}},\; \Delta h^{\circ}_f,\; \nu,\; m_{\text{react}}`, name: pick('Entalpía neta de reacción, formación (298.15 K), moles y masa', 'Standard reaction enthalpy, formation Δh°_f, moles & reactant mass', 'Enthalpie de réaction, formation Δh°_f, moles et masse', 'Entalpia di reazione, formazione Δh°_f, moli e massa'), unit: 'J/kg / kJ/mol / mol / kg', notes: pick('Ley de Hess NIST-JANAF (T_ref = 298.15 K)', 'NIST-JANAF Hess law (T_ref = 298.15 K)', 'Loi de Hess NIST-JANAF (T_ref = 298.15 K)', 'Legge di Hess NIST-JANAF (T_ref = 298.15 K)') },
    { group: 'chamber', symbol: 'C_p,eff, C_v,mix, Q̇_reac', symbolLatex: String.raw`C_{p,\text{eff}},\; C_{v,\text{mix}},\; \dot{Q}_{\text{reac}}`, name: pick('Calores específicos efectivos de mezcla y flujo térmico', 'Effective mixture heat capacities & reaction enthalpy power', 'Chaleurs spécifiques effectives et flux thermique', 'Calori specifici effettivi e flusso termico di reazione'), unit: 'J/(kg·K) / W', notes: pick('Aplica en modelo opcional Kirchhoff T₀(t)', 'Used by optional Kirchhoff T₀(t) balance', 'Utilisé par le bilan optionnel T₀(t)', 'Usato nel bilancio opzionale T₀(t)') },

    // Part II: Nozzle, Flight, Atmosphere, Structure & Optimization
    { group: 'flight', symbol: 'D_t0, D_t(x̄), e, D_s', symbolLatex: String.raw`D_{t0},\; D_t(\bar{x}),\; e,\; D_s`, name: pick('Diámetros inicial/instantáneo de garganta, erosión e y salida', 'Initial/current throat diameter, shift e & exit diameter', 'Diamètres col initial/courant, érosion e et sortie', 'Diametri gola iniziale/corrente, variazione e e uscita'), unit: 'mm', notes: pick('e > 0 erosión; e < 0 escoria (6 leyes y_m)', 'e > 0 erosion; e < 0 slag (6 laws y_m)', 'e > 0 érosion ; e < 0 dépôt (6 lois y_m)', 'e > 0 erosione; e < 0 scoria (6 leggi y_m)') },
    { group: 'flight', symbol: 'A_t, A_e, ε', symbolLatex: String.raw`A_t,\; A_e,\; \varepsilon`, name: pick('Áreas de garganta, salida y razón de expansión', 'Throat area, exit area & expansion ratio', 'Aires col, sortie et rapport de détente', 'Aree gola, uscita e rapporto di espansione'), unit: 'mm² / —', notes: pick('ε = A_e / A_t(x̄)', 'ε = A_e / A_t(x̄)', 'ε = A_e / A_t(x̄)', 'ε = A_e / A_t(x̄)') },
    { group: 'flight', symbol: 'K_noz, ṁ_noz, c*', symbolLatex: String.raw`K_{\text{noz}},\; \dot{m}_{\text{noz}},\; c^*`, name: pick('Factor sónico de tobera, flujo másico y velocidad característica', 'Nozzle discharge factor, exit mass flow & c*', 'Facteur tuyère, débit massique et c*', 'Fattore ugello, portata in uscita e c*'), unit: 'kg/(s·Pa) / kg/s / m/s', notes: pick('c* = P₀·A_t / ṁ_choked', 'c* = P₀·A_t / ṁ_choked', 'c* = P₀·A_t / ṁ_choked', 'c* = P₀·A_t / ṁ_choked') },
    { group: 'flight', symbol: 'M_s1, M_s2, p_is1, p_is2, p_ich, P_p', symbolLatex: String.raw`M_{s1},\; M_{s2},\; p_{\text{is}1},\; p_{\text{is}2},\; p_{\text{ich}},\; P_p`, name: pick('Mach de diseño y umbrales críticos de presión P_atm/P₀', 'Design exit Mach roots & critical P_atm/P₀ thresholds', 'Mach de calcul et seuils critiques P_atm/P₀', 'Mach di progetto e soglie critiche P_atm/P₀'), unit: '—', notes: pick('Separa flujo subsónico, OCN, OCO, adaptado y subexpandido', 'Separates subsonic, OCN, OCO, adapted & underexpanded', 'Sépare subsonique, OCN, OCO, adapté et sous-détendu', 'Separa subsonico, OCN, OCO, adattato e sottoespanso') },
    { group: 'flight', symbol: 'α, λ_d, θ, η_noz', symbolLatex: String.raw`\alpha,\; \lambda_d,\; \theta,\; \eta_{\text{noz}}`, name: pick('Semiángulo cónico, factor divergencia, deflexión OCO y η_noz', 'Divergent half-angle, conical factor, OCO deflection & η_noz', 'Demi-angle conique, facteur conique, déviation θ et η_noz', 'Semiangolo conico, fattore conico, deflessione θ e η_noz'), unit: '° / — / rad / —', notes: pick('λ_d = (1+cos α)/2; θ por θ–β–M en OCO', 'λ_d = (1+cos α)/2; θ from θ–β–M in OCO', 'λ_d = (1+cos α)/2 ; θ par θ–β–M en OCO', 'λ_d = (1+cos α)/2; θ da θ–β–M in OCO') },
    { group: 'flight', symbol: 'v_e, P_e, F_TTI, F_RN', symbolLatex: String.raw`v_e,\; P_e,\; F_{\text{TTI}},\; F_{\text{RN}}`, name: pick('Velocidad/presión de salida, empuje TTI y referencia Nakka', 'Exit velocity/pressure, TTI thrust & Nakka reference', 'Vitesse/pression sortie, poussée TTI et référence Nakka', 'Velocità/pressione uscita, spinta TTI e riferimento Nakka'), unit: 'm/s / MPa / N', notes: pick('F_RN acota P_e ≥ P_atm sin λ_d·cos θ', 'F_RN clamps P_e ≥ P_atm without λ_d·cos θ', 'F_RN borne P_e ≥ P_atm sans λ_d·cos θ', 'F_RN limita P_e ≥ P_atm senza λ_d·cos θ') },
    { group: 'flight', symbol: 'I_t, F_med, I_sp', symbolLatex: String.raw`I_t,\; F_{\text{med}},\; I_{\text{sp}}`, name: pick('Impulso total, empuje medio activo e impulso específico', 'Total impulse, active average thrust & specific impulse', 'Impulsion totale, poussée moyenne et Isp', 'Impulso totale, spinta media e Isp'), unit: 'N·s / N / s', notes: pick('Integración trapezoidal sobre F_TTI con g₀ = 9.80665', 'Trapezoidal integral of F_TTI with g₀ = 9.80665', 'Intégration trapézoïdale sur F_TTI (g₀ = 9.80665)', 'Integrale trapezoidale su F_TTI (g₀ = 9.80665)') },
    { group: 'flight', symbol: 'z, H, P_atm(h), ρ, a_sound', symbolLatex: String.raw`z,\; H,\; P_{\text{atm}}(h),\; \rho,\; a_{\text{sound}}`, name: pick('Altitud geom./geopotencial, presión, densidad y vel. sonido', 'Geometric/geopotential alt., ambient P, density & sonic speed', 'Altitudes géom./géopot., pression, densité et son', 'Quota geom./geopot., pressione, densità e suono'), unit: 'm / Pa (MPa) / kg/m³ / m/s', notes: pick('Atmósfera US 1976 (7 capas, 0–84.852 km)', 'US Standard Atmosphere 1976 (7 layers, 0–84.852 km)', 'Atmosphère US 1976 (7 couches, 0–84.852 km)', 'Atmosfera US 1976 (7 strati, 0–84.852 km)') },
    { group: 'flight', symbol: 'g(z), g_0, R_E, R_⊕, R_air', symbolLatex: String.raw`g(z),\; g_0,\; R_E,\; R_\oplus,\; R_{\text{air}}`, name: pick('Gravedad local/estándar, radios terrestres y R_aire seco', 'Local/standard gravity, Earth radii & dry-air constant', 'Gravité locale/standard, rayons terrestres et R_air', 'Gravità locale/standard, raggi terrestri e R_air'), unit: 'm/s² / m / J/(kg·K)', notes: pick('R_E = 6 356 766 m, R_⊕ = 6 371 000 m, R_air = 287.053', 'R_E = 6,356,766 m, R_⊕ = 6,371,000 m, R_air = 287.053', 'R_E = 6 356 766 m, R_⊕ = 6 371 000 m, R_air = 287.053', 'R_E = 6 356 766 m, R_⊕ = 6 371 000 m, R_air = 287.053') },
    { group: 'flight', symbol: 'v_air, v_wind, C_D(M), A_ref', symbolLatex: String.raw`\mathbf{v}_{\text{air}},\; v_{\text{wind}},\; C_D(M),\; A_{\text{ref}}`, name: pick('Velocidad relativa, viento, arrastre Mach y área frontal', 'Relative airspeed, wind, Mach drag coeff. & frontal area', 'Vitesse air, vent, traînée C_D(M) et maître-couple', 'Velocità aria, vento, coefficiente C_D(M) e area frontale'), unit: 'm/s / — / m²', notes: pick('A_ref = π·d_cohete²/4; incluye (C_D A)_chute en descenso', 'A_ref = π·d_rocket²/4; adds (C_D A)_chute in descent', 'A_ref = π·d_fusée²/4 ; ajoute (C_D A)_chute en descente', 'A_ref = π·d_razzo²/4; include (C_D A)_chute in discesa') },
    { group: 'flight', symbol: 'L_rail, θ_0, v_rail,min', symbolLatex: String.raw`L_{\text{rail}},\; \theta_0,\; v_{\text{rail,min}}`, name: pick('Longitud de guía, elevación de rampa y velocidad segura', 'Launch rail length, elevation angle & safe exit speed', 'Longueur de rampe, angle et vitesse min. de sortie', 'Lunghezza rampa, elevazione e velocità minima sicura'), unit: 'm / ° / m/s', notes: pick('v_rail,min = max(15, 4.5·|v_wind|)', 'v_rail,min = max(15, 4.5·|v_wind|)', 'v_rail,min = max(15, 4.5·|v_wind|)', 'v_rail,min = max(15, 4.5·|v_wind|)') },
    { group: 'flight', symbol: 'r_i, r_o, t_wall, σ_y, SF', symbolLatex: String.raw`r_i,\; r_o,\; t_{\text{wall}},\; \sigma_y,\; \text{SF}`, name: pick('Radios int./ext., espesor pared, límite elástico y factor seg.', 'Casing radii, wall thickness, yield strength & safety factor', 'Rayons int./ext., paroi, limite élastique et sécurité', 'Raggi int./est., spessore, snervamento e fattore sicur.'), unit: 'mm / MPa / —', notes: pick('Al 6082-T6 (250 MPa), AISI 304 (215 MPa) o custom', 'Al 6082-T6 (250 MPa), AISI 304 (215 MPa) or custom', 'Al 6082-T6 (250 MPa), AISI 304 (215 MPa) ou perso', 'Al 6082-T6 (250 MPa), AISI 304 (215 MPa) o custom') },
    { group: 'flight', symbol: 'N_b, d, A_s, σ_{y,b}', symbolLatex: String.raw`N_b,\; d,\; A_s,\; \sigma_{y,b}`, name: pick('Nº de tornillos, diámetro, área resistente ISO y límite elástico', 'Bolt count, diameter, ISO tensile stress area & bolt yield', 'Nb vis, diamètre, section résistante ISO et limite vis', 'Numero bulloni, diametro, area resistente ISO e σ_{y,b}'), unit: '— / mm / mm² / MPa', notes: pick('Métricas M3–M12; grados A2-70 a 12.9', 'ISO M3–M12; grades A2-70 through 12.9', 'Métriques M3–M12 ; classes A2-70 à 12.9', 'Metriche M3–M12; classi A2-70 a 12.9') },
    { group: 'flight', symbol: 'P_cyl, P_bolt, P_bear, P_net, P_adm', symbolLatex: String.raw`P_{\text{cyl}},\; P_{\text{bolt}},\; P_{\text{bear}},\; P_{\text{net}},\; P_{\text{adm}}`, name: pick('Presiones límite Lamé, cortadura, aplastamiento, neta y P_adm', 'Lamé hoop, bolt shear, bearing, net tension & P_adm', 'Pressions limites Lamé, vis, matage, nette et P_adm', 'Pressioni limite Lamé, taglio, rifollamento, netta e P_adm'), unit: 'MPa (bar)', notes: pick('P_adm = min(P_cyl, P_bolt, P_bear, P_net)', 'P_adm = min(P_cyl, P_bolt, P_bear, P_net)', 'P_adm = min(P_cyl, P_bolt, P_bear, P_net)', 'P_adm = min(P_cyl, P_bolt, P_bear, P_net)') },
    { group: 'flight', symbol: 'F, CR, U_{1,2}, Z, λ_{1,2}', symbolLatex: String.raw`F,\; \text{CR},\; U_{1,2},\; Z,\; \lambda_{1,2}`, name: pick('Parámetros DE, uniformes Mulberry32, normal y autovalores CEP', 'DE mutation/crossover, Mulberry32 draws, normal & CEP λ₁,₂', 'Paramètres DE, tirages Mulberry32, normale et valeurs propres', 'Parametri DE, estrazioni Mulberry32, normale e autovalori CEP'), unit: '— / m²', notes: pick('F ∈ [0.5, 0.9], CR = 0.85; r_p = √(c_p·λ₁,₂)', 'F ∈ [0.5, 0.9], CR = 0.85; r_p = √(c_p·λ₁,₂)', 'F ∈ [0.5, 0.9], CR = 0.85 ; r_p = √(c_p·λ₁,₂)', 'F ∈ [0.5, 0.9], CR = 0.85; r_p = √(c_p·λ₁,₂)') },
  ];

  const bibliography: ScientificReferenceBookItem[] = [
    {
      authors: 'Sutton, G. P., & Biblarz, O.',
      year: '2016',
      title: 'Rocket Propulsion Elements (9th ed.)',
      details: 'John Wiley & Sons. Internal ballistics, characteristic velocity c*, De Laval nozzle theory, conical divergence correction λ_d, and solid propellant grain engineering.',
      identifier: 'ISBN 978-1118753651',
    },
    {
      authors: 'Sáez Zapata, Á.',
      year: '2021',
      title: 'Diseño, fabricación y pruebas de un cohete experimental de propulsante sólido',
      details: 'Trabajo Fin de Grado (Grado en Ingeniería Aeroespacial), tutor F. Gavilán Jiménez, Departamento de Ingeniería Aeroespacial y Mecánica de Fluidos, ETSI, Universidad de Sevilla. Referencia directa sobre motor cohete experimental, química KNO₃/dextrosa, tobera De Laval, banco estático y proyecto NAOS (Asociación Coheteros).',
      identifier: 'Depósito de Investigación idUS (Universidad de Sevilla)',
      url: 'https://idus.us.es/',
    },
    {
      authors: 'Nakka, R.',
      year: '2001–2024',
      title: "Richard Nakka's Experimental Rocketry Web Site — Solid Rocket Motor Theory & Propellant Data",
      details: 'Analytical thrust coefficient C_F formulation, Saint-Robert burn-rate bands for KNDX/KNSO/KNSU/RNX, two-phase condensed product effects, and casing structural design notes.',
      identifier: 'Open Technical Archive',
      url: 'https://www.nakka-rocketry.net/',
    },
    {
      authors: 'Chase, M. W., Jr.',
      year: '1998',
      title: 'NIST-JANAF Thermochemical Tables (4th ed.)',
      details: 'Journal of Physical and Chemical Reference Data, Monograph No. 9, AIP/ACS for National Institute of Standards and Technology. Standard enthalpies of formation Δh°_f(298.15 K) and heat capacities C_p(T) used in Kirchhoff T₀(t).',
      identifier: 'ISBN 978-1-56396-831-0',
      url: 'https://janaf.nist.gov/',
    },
    {
      authors: 'NOAA, NASA, & U.S. Air Force',
      year: '1976',
      title: 'U.S. Standard Atmosphere, 1976',
      details: 'U.S. Committee on Extension to the Standard Atmosphere (COESA). Multi-layer geopotential altitude temperature, pressure, density, and acoustic speed profiles from 0 to 84.852 km.',
      identifier: 'NASA-TM-X-74335 / NOAA-S/T-76-1562',
    },
    {
      authors: 'Summerfield, M., Foster, C. R., & Swan, W. C.',
      year: '1954',
      title: 'Flow Separation in Overexpanded Supersonic Exhaust Nozzles',
      details: 'Jet Propulsion, Vol. 24, No. 5 (Sept–Oct 1954), pp. 319–321. Empirical turbulent boundary-layer separation pressure criterion applied in HERMES TTI shock-regime nozzle modeling.',
      identifier: 'Jet Propulsion 24(5)',
    },
    {
      authors: 'Storn, R., & Price, K.',
      year: '1997',
      title: 'Differential Evolution — A Simple and Efficient Heuristic for Global Optimization over Continuous Spaces',
      details: 'Journal of Global Optimization, Vol. 11, No. 4, pp. 341–359. Canonical DE/rand/1/bin global optimizer implemented in HERMES Smart Search.',
      identifier: 'DOI 10.1023/A:1008202821328',
    },
    {
      authors: 'Deb, K.',
      year: '2000',
      title: 'An Efficient Constraint Handling Method for Genetic Algorithms',
      details: 'Computer Methods in Applied Mechanics and Engineering, Vol. 186, No. 2–4, pp. 311–338. Feasibility-first selection rules applied in HERMES Smart Search.',
      identifier: 'DOI 10.1016/S0045-7825(99)00389-8',
    },
    {
      authors: 'Box, G. E. P., & Muller, M. E.',
      year: '1958',
      title: 'A Note on the Generation of Random Normal Deviates',
      details: 'The Annals of Mathematical Statistics, Vol. 29, No. 2, pp. 610–611. Exact polar/trigonometric transformation used in HERMES Monte Carlo uncertainty propagation.',
      identifier: 'DOI 10.1214/aoms/1177706645',
    },
    {
      authors: 'Lamé, G. (1852) & ISO 898-1 / ISO 3506',
      year: '1852 / Std.',
      title: 'Thick-Walled Cylinder Hoop Stress Formulation & ISO Metric Fastener Strength Standards',
      details: 'Classical Lamé thick-cylinder radial/hoop stress limit combined with standard ISO metric tensile stress areas (A_s) and proof/yield grades (8.8, 10.9, 12.9, A2-70, A4-80) for bolted closures.',
      identifier: 'ISO 898-1 / ISO 3506',
    },
    {
      authors: 'Johnson, A.',
      year: '2023–2025',
      title: 'Clipper2 — An Open Source Polygon Clipping and Offsetting Library',
      details: 'Exact integer-coordinate boolean polygon offsetting kernel (clipper2-ts) executing isotropic burnback regression on complex and custom user-drawn 2D grain cross-sections.',
      identifier: 'Open Source Geometry Kernel (clipper2-ts)',
    },
  ];

  return {
    docTitle: pick(
      'Metodología Matemática, Hipótesis y Citas',
      'Mathematical Methodology, Assumptions & Citations',
      'Méthodologie Mathématique, Hypothèses et Citations',
      'Metodologia Matematica, Ipotesi e Citazioni'
    ),
    docSubtitle: pick(
      'Monografía técnica de los modelos físicos y numéricos implementados en HERMES',
      'Technical monograph of the physical models and numerical solvers implemented in HERMES',
      'Monographie technique des modèles physiques et solveurs implémentés dans HERMES',
      'Monografia tecnica dei modelli fisici e risolutori implementati in HERMES'
    ),
    bookEditionLine: pick(
      'EDICIÓN TÉCNICA DE REFERENCIA · COHETEROS',
      'TECHNICAL REFERENCE EDITION · COHETEROS',
      'ÉDITION TECHNIQUE DE RÉFÉRENCE · COHETEROS',
      'EDIZIONE TECNICA DI RIFERIMENTO · COHETEROS'
    ),
    searchPlaceholder: pick(
      'Buscar ecuación, símbolo, T0(t), Patm(h), Nakka, Sáez...',
      'Search equation, symbol, T0(t), Patm(h), Nakka, Sáez...',
      'Rechercher équation, symbole, T0(t), Patm(h), Nakka...',
      'Cerca equazione, simbolo, T0(t), Patm(h), Nakka...'
    ),
    tocLabel: pick('Índice', 'Contents', 'Sommaire', 'Indice'),
    prevPageLabel: pick('Pág. anterior', 'Prev. spread', 'Page préc.', 'Pag. prec.'),
    nextPageLabel: pick('Pág. siguiente', 'Next spread', 'Page suiv.', 'Pag. succ.'),
    pageWord: pick('Cap.', 'Ch.', 'Ch.', 'Cap.'),
    ofWord: pick('de', 'of', 'sur', 'di'),
    leftPageTag: pick('Fundamento Teórico y Ecuaciones', 'Theoretical Basis & Equations', 'Fondement Théorique & Équations', 'Fondamento Teorico ed Equazioni'),
    rightPageTag: pick('Hipótesis, Alcance y Verificación', 'Assumptions, Scope & Verification', 'Hypothèses, Portée & Vérification', 'Ipotesi, Ambito e Verifica'),
    activeContextTitle: pick(
      'Configuración activa en tu simulación',
      'Active configuration in current simulation',
      'Configuration active de simulation',
      'Configurazione attiva nella simulazione'
    ),
    modeTempLabel: pick('Temperatura cámara', 'Chamber Temp', 'Température chambre', 'Temperatura camera'),
    modePatmLabel: pick('Presión exterior', 'Ambient Pressure', 'Pression ambiante', 'Pressione ambiente'),
    modeTempVar: pick('T₀(t) Variable (Kirchhoff)', 'Variable T₀(t) (Kirchhoff)', 'T₀(t) Variable (Kirchhoff)', 'T₀(t) Variabile (Kirchhoff)'),
    modeTempConst: pick('T₀ Constante (Clásico)', 'Constant T₀ (Classic)', 'T₀ Constante (Classique)', 'T₀ Costante (Classico)'),
    modeTempFallback: pick('Constante (Respaldo: falta composición)', 'Constant (Fallback: missing comp.)', 'Constante (Repli : comp. manquante)', 'Costante (Fallback: comp. assente)'),
    modePatmVar: pick('P_atm(h) Acoplada (ISA 1976)', 'Coupled P_atm(h) (ISA 1976)', 'P_atm(h) Couplée (ISA 1976)', 'P_atm(h) Accoppiata (ISA 1976)'),
    modePatmConst: pick('P_atm Fija (Estático)', 'Fixed P_atm (Static)', 'P_atm Fixe (Statique)', 'P_atm Fissa (Statico)'),
    sectionFormulation: pick('Formulación Matemática', 'Mathematical Formulation', 'Formulation Mathématique', 'Formulazione Matematica'),
    sectionAssumptions: pick('Hipótesis Aplicadas', 'Modeling Assumptions', 'Hypothèses Appliquées', 'Ipotesi Applicate'),
    sectionLimitations: pick('Alcance y Limitaciones', 'Scope & Limitations', 'Portée et Limites', 'Ambito e Limitazioni'),
    whereLabel: pick('donde:', 'where:', 'où :', 'dove:'),
    quickBibtexLabel: pick('Copiar BibTeX', 'Copy BibTeX', 'Copier BibTeX', 'Copia BibTeX'),
    copySuccessLabel: pick('Copiado', 'Copied', 'Copié', 'Copiato'),
    copyBtnLabel: pick('Copiar cita', 'Copy citation', 'Copier citation', 'Copia citazione'),
    citationFormatsTitle: pick('Generador de Cita Académica', 'Academic Citation Generator', 'Générateur de Citation Académique', 'Generatore di Citazione Accademica'),
    citationIntro: pick(
      'Selecciona el formato bibliográfico y cópialo directamente para tu TFG, TFM, memoria técnica o publicación.',
      'Choose a bibliography format and copy it directly into your thesis, lab report, or publication.',
      'Choisissez le format bibliographique et copiez-le directement dans votre mémoire ou article.',
      'Seleziona il formato bibliografico e copialo direttamente nella tua tesi o pubblicazione.'
    ),
    referencesTitle: pick('Referencias Bibliográficas Verificadas', 'Verified Technical Literature', 'Références Bibliographiques Vérifiées', 'Bibliografia Verificata'),
    nomenclaturePartATitle: pick('Parte I · Cámara, Grano, Balística y Termoquímica', 'Part I · Chamber, Grains, Ballistics & Thermochemistry', 'Partie I · Chambre, Blocs, Balistique & Thermochimie', 'Parte I · Camera, Grani, Balistica e Termochimica'),
    nomenclaturePartBTitle: pick('Parte II · Tobera, Vuelo, Atmósfera, Estructura y Optimización', 'Part II · Nozzle, Flight, Atmosphere, Structure & Optimization', 'Partie II · Tuyère, Vol, Atmosphère, Structure & Optimisation', 'Parte II · Ugello, Volo, Atmosfera, Struttura e Ottimizzazione'),
    nomenclatureCols: {
      symbol: pick('Símbolo', 'Symbol', 'Symbole', 'Simbolo'),
      name: pick('Magnitud', 'Quantity', 'Grandeur', 'Grandezza'),
      unit: pick('Unidad', 'Unit', 'Unité', 'Unità'),
      notes: pick('Uso en HERMES', 'HERMES usage', 'Usage HERMES', 'Uso HERMES'),
    },
    chapters,
    nomenclature,
    bibliography,
  };
}
