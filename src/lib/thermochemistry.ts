/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

export type ThermochemistryMode = 'none' | 'stoichiometry' | 'direct';

export type SpeciesRole = 'reactant' | 'product';

export interface ChemicalSpeciesCatalogItem {
  id: string;
  role: SpeciesRole;
  formula: string;
  nameEn: string;
  nameEs: string;
  mw_g_mol: number;
  hf_kJ_mol: number; // Standard enthalpy of formation at 298.15 K (condensed liquid uses 298.15 K-referenced liquid state)
  cp_J_molK: number; // Default Cp (298 K for reactants, ~1700 K candy mean for products)
  cp_apcp_J_molK?: number; // High-temperature ~2900 K mean Cp for APCP products
  phase: 's' | 'l' | 'g';
}

export interface ChemicalSpeciesEntry {
  id?: string;
  speciesId?: string;
  formula: string;
  moles: number;
  mw_g_mol: number;
  hf_kJ_mol: number;
  cp_J_molK: number;
}

export interface PropellantThermochemistry {
  mode: ThermochemistryMode;
  source?: string;
  reactants?: ChemicalSpeciesEntry[];
  products?: ChemicalSpeciesEntry[];
  deltaHRefJKg?: number; // Standard net exothermic heat release at 298.15 K [J/kg] (> 0)
  deltaCpRefJKgK?: number; // Sum(nu_prod * Cp_prod) - Sum(nu_react * Cp_react) per kg of propellant [J/(kg*K)]
  cpProdJKgK?: number; // Optional mean specific heat of combustion products per kg propellant [J/(kg*K)]
}

export interface KirchhoffCalculationResult {
  deltaHRefJKg: number;
  deltaCpRefJKgK: number;
  cpProdJKgK: number;
  cpReactJKgK: number;
  reactantMassKg: number;
  productMassKg: number;
  massBalanceDiffPct: number;
  isMassBalanced: boolean;
  isExothermic: boolean;
  isPhysicallyValid: boolean;
  equationText: string;
}

export interface ResolvedPropellantThermochemistry {
  hasVerifiedData: boolean;
  mode: ThermochemistryMode;
  sourceLabel: string;
  deltaHRefJKg: number;
  deltaCpRefJKgK: number;
  cpProdJKgK?: number;
  cpReactJKgK?: number;
  massBalanceDiffPct: number | null;
  equationText: string | null;
  raw?: PropellantThermochemistry;
}

export const T_REF_THERMO_K = 298.15;

/**
 * Verified NIST-JANAF (Chase 1998), Richard Nakka, and PROPEP thermochemical species catalog.
 * Reactant Cp values at 298.15 K; product Cp values represent mean effective Cp across [298.15 K, T_flame]
 * (both candy ~1700 K and APCP ~2900 K bands).
 */
export const SPECIES_CATALOG: ChemicalSpeciesCatalogItem[] = [
  // Reactants
  { id: 'KNO3', role: 'reactant', formula: 'KNO₃', nameEn: 'Potassium Nitrate (KNO3)', nameEs: 'Nitrato de potasio (KNO3)', mw_g_mol: 101.1032, hf_kJ_mol: -494.6, cp_J_molK: 95.1, phase: 's' },
  { id: 'NH4ClO4', role: 'reactant', formula: 'NH₄ClO₄', nameEn: 'Ammonium Perchlorate (AP)', nameEs: 'Perclorato de amonio (AP)', mw_g_mol: 117.489, hf_kJ_mol: -295.5, cp_J_molK: 123.4, phase: 's' },
  { id: 'C6H12O6', role: 'reactant', formula: 'C₆H₁₂O₆', nameEn: 'Anhydrous Dextrose', nameEs: 'Dextrosa anhidra', mw_g_mol: 180.156, hf_kJ_mol: -1274.5, cp_J_molK: 218.0, phase: 's' },
  { id: 'C6H14O6', role: 'reactant', formula: 'C₆H₁₄O₆', nameEn: 'Sorbitol', nameEs: 'Sorbitol', mw_g_mol: 182.172, hf_kJ_mol: -1353.7, cp_J_molK: 235.0, phase: 's' },
  { id: 'C12H22O11', role: 'reactant', formula: 'C₁₂H₂₂O₁₁', nameEn: 'Sucrose', nameEs: 'Sacarosa', mw_g_mol: 342.297, hf_kJ_mol: -2221.2, cp_J_molK: 425.0, phase: 's' },
  { id: 'C4H6_HTPB', role: 'reactant', formula: 'C₄H₆ (HTPB)', nameEn: 'HTPB Binder (cured monomer)', nameEs: 'HTPB curado (monómero)', mw_g_mol: 54.092, hf_kJ_mol: -83.1, cp_J_molK: 100.0, phase: 's' },
  { id: 'C16H24O4_EPOXY', role: 'reactant', formula: 'C₁₆H₂₄O₄ (Epoxy)', nameEn: 'Epoxy Resin Model 201', nameEs: 'Resina Epoxi Modelo 201', mw_g_mol: 280.36, hf_kJ_mol: -775.3, cp_J_molK: 336.0, phase: 's' },
  { id: 'Al', role: 'reactant', formula: 'Al', nameEn: 'Aluminum Powder', nameEs: 'Aluminio metálico (Al)', mw_g_mol: 26.9815, hf_kJ_mol: 0.0, cp_J_molK: 24.2, phase: 's' },
  { id: 'Fe2O3', role: 'reactant', formula: 'Fe₂O₃', nameEn: 'Ferric Oxide (Fe2O3)', nameEs: 'Óxido férrico (Fe2O3)', mw_g_mol: 159.69, hf_kJ_mol: -824.2, cp_J_molK: 103.9, phase: 's' },
  { id: 'C19H38O2_IDP', role: 'reactant', formula: 'C₁₉H₃₈O₂ (IDP)', nameEn: 'Isodecyl Pelargonate (IDP)', nameEs: 'Pelargonato de isodecilo (IDP)', mw_g_mol: 298.504, hf_kJ_mol: -1134.1, cp_J_molK: 580.0, phase: 'l' },
  { id: 'C15H10N2O2_MDI', role: 'reactant', formula: 'C₁₅H₁₀N₂O₂ (MDI)', nameEn: 'MDI Curing Agent', nameEs: 'Agente curado MDI', mw_g_mol: 250.252, hf_kJ_mol: -124.0, cp_J_molK: 340.0, phase: 's' },
  { id: 'C2H4N2O2_OXAMIDE', role: 'reactant', formula: 'C₂H₄N₂O₂ (Oxamide)', nameEn: 'Oxamide', nameEs: 'Oxamida', mw_g_mol: 88.065, hf_kJ_mol: -507.0, cp_J_molK: 118.0, phase: 's' },

  // Products
  { id: 'CO2', role: 'product', formula: 'CO₂(g)', nameEn: 'Carbon Dioxide (gas)', nameEs: 'Dióxido de carbono (gas)', mw_g_mol: 44.0095, hf_kJ_mol: -393.52, cp_J_molK: 52.5, cp_apcp_J_molK: 56.4, phase: 'g' },
  { id: 'CO', role: 'product', formula: 'CO(g)', nameEn: 'Carbon Monoxide (gas)', nameEs: 'Monóxido de carbono (gas)', mw_g_mol: 28.0101, hf_kJ_mol: -110.53, cp_J_molK: 32.8, cp_apcp_J_molK: 34.5, phase: 'g' },
  { id: 'H2O', role: 'product', formula: 'H₂O(g)', nameEn: 'Water Vapor (gas)', nameEs: 'Vapor de agua (gas)', mw_g_mol: 18.0153, hf_kJ_mol: -241.83, cp_J_molK: 41.8, cp_apcp_J_molK: 46.8, phase: 'g' },
  { id: 'H2', role: 'product', formula: 'H₂(g)', nameEn: 'Hydrogen (gas)', nameEs: 'Hidrógeno (gas)', mw_g_mol: 2.0159, hf_kJ_mol: 0.0, cp_J_molK: 30.6, cp_apcp_J_molK: 32.7, phase: 'g' },
  { id: 'N2', role: 'product', formula: 'N₂(g)', nameEn: 'Nitrogen (gas)', nameEs: 'Nitrógeno (gas)', mw_g_mol: 28.0134, hf_kJ_mol: 0.0, cp_J_molK: 32.4, cp_apcp_J_molK: 34.2, phase: 'g' },
  { id: 'K2CO3_L', role: 'product', formula: 'K₂CO₃(l)', nameEn: 'Potassium Carbonate (liquid)', nameEs: 'Carbonato de potasio (líquido)', mw_g_mol: 138.2055, hf_kJ_mol: -1130.609, cp_J_molK: 209.2, cp_apcp_J_molK: 209.2, phase: 'l' },
  { id: 'KOH', role: 'product', formula: 'KOH(g)', nameEn: 'Potassium Hydroxide (gas)', nameEs: 'Hidróxido de potasio (gas)', mw_g_mol: 56.1056, hf_kJ_mol: -232.63, cp_J_molK: 54.0, cp_apcp_J_molK: 54.0, phase: 'g' },
  { id: 'Al2O3_L', role: 'product', formula: 'Al₂O₃(l)', nameEn: 'Alumina (liquid)', nameEs: 'Alúmina Al2O3 (líquida)', mw_g_mol: 101.961, hf_kJ_mol: -1620.568, cp_J_molK: 192.464, cp_apcp_J_molK: 192.464, phase: 'l' },
  { id: 'HCl', role: 'product', formula: 'HCl(g)', nameEn: 'Hydrogen Chloride (gas)', nameEs: 'Cloruro de hidrógeno (gas)', mw_g_mol: 36.4609, hf_kJ_mol: -92.31, cp_J_molK: 34.9, cp_apcp_J_molK: 34.9, phase: 'g' },
  { id: 'FeO_S', role: 'product', formula: 'FeO(s)', nameEn: 'Iron(II) Oxide (solid)', nameEs: 'Óxido ferroso FeO (sólido)', mw_g_mol: 71.844, hf_kJ_mol: -272.04, cp_J_molK: 58.0, cp_apcp_J_molK: 58.0, phase: 's' },
  { id: 'Fe_S', role: 'product', formula: 'Fe(s)', nameEn: 'Iron (solid)', nameEs: 'Hierro metálico Fe (sólido)', mw_g_mol: 55.845, hf_kJ_mol: 0.0, cp_J_molK: 35.0, cp_apcp_J_molK: 35.0, phase: 's' },
];

export function createEntryFromCatalog(
  speciesId: string,
  moles: number = 1.0,
  band: 'candy' | 'apcp' = 'candy'
): ChemicalSpeciesEntry {
  const item = SPECIES_CATALOG.find((s) => s.id === speciesId);
  if (!item) {
    return {
      id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      formula: speciesId,
      moles,
      mw_g_mol: 28,
      hf_kJ_mol: 0,
      cp_J_molK: 35,
    };
  }
  return {
    id: `sp-${item.id}-${Math.random().toString(36).slice(2, 6)}`,
    speciesId: item.id,
    formula: item.formula,
    moles,
    mw_g_mol: item.mw_g_mol,
    hf_kJ_mol: item.hf_kJ_mol,
    cp_J_molK: band === 'apcp' && item.cp_apcp_J_molK !== undefined ? item.cp_apcp_J_molK : item.cp_J_molK,
  };
}

function sp(speciesId: string, moles: number, band: 'candy' | 'apcp' = 'candy'): ChemicalSpeciesEntry {
  const item = SPECIES_CATALOG.find((s) => s.id === speciesId)!;
  return {
    speciesId: item.id,
    formula: item.formula,
    moles,
    mw_g_mol: item.mw_g_mol,
    hf_kJ_mol: item.hf_kJ_mol,
    cp_J_molK: band === 'apcp' && item.cp_apcp_J_molK !== undefined ? item.cp_apcp_J_molK : item.cp_J_molK,
  };
}

/**
 * Verified stoichiometry equations for built-in propellants (IDs 1, 2, 3, 6, 7).
 * IDs 4 (RNX-71V) & 5 (RNX-57) intentionally use mode: 'none' because neither has a
 * mass-balanced verified reaction equation in the Propellant Characterization Annex.
 * Never invent thermochemical constants — missing data safely triggers the classic constant-T0 solver.
 */
export const BUILTIN_PROPELLANT_THERMOCHEMICAL_MAP: Record<number, PropellantThermochemistry> = {
  1: {
    mode: 'stoichiometry',
    source: 'Nakka KNDX + NIST-JANAF',
    reactants: [sp('C6H12O6', 1.0), sp('KNO3', 3.31)],
    products: [
      sp('CO2', 2.116),
      sp('CO', 2.3),
      sp('H2O', 4.512),
      sp('H2', 1.424),
      sp('N2', 1.655),
      sp('K2CO3_L', 1.585),
      sp('KOH', 0.133),
    ],
  },
  2: {
    mode: 'stoichiometry',
    source: 'Nakka KNSO + NIST-JANAF',
    reactants: [sp('C6H14O6', 1.0), sp('KNO3', 3.345)],
    products: [
      sp('CO2', 1.87),
      sp('CO', 2.49),
      sp('H2O', 4.828),
      sp('H2', 2.145),
      sp('N2', 1.672),
      sp('K2CO3_L', 1.644),
      sp('KOH', 0.057),
    ],
  },
  3: {
    mode: 'stoichiometry',
    source: 'Nakka KNSU + NIST-JANAF',
    reactants: [sp('C12H22O11', 1.0), sp('KNO3', 6.288)],
    products: [
      sp('CO2', 3.796),
      sp('CO', 5.205),
      sp('H2O', 7.794),
      sp('H2', 3.065),
      sp('N2', 3.143),
      sp('K2CO3_L', 2.998),
      sp('KOH', 0.274),
    ],
  },
  4: {
    mode: 'none',
    source: 'RNX-71V: sin ecuación estequiométrica balanceada verificada',
  },
  5: {
    mode: 'none',
    source: 'RNX-57: sin ecuación estequiométrica verificada',
  },
  6: {
    mode: 'stoichiometry',
    source: 'PROPEP Reliant Robin + NIST-JANAF',
    reactants: [
      sp('NH4ClO4', 1.0, 'apcp'),
      sp('C4H6_HTPB', 0.361, 'apcp'),
      sp('Al', 0.747, 'apcp'),
      sp('C2H4N2O2_OXAMIDE', 0.019, 'apcp'),
      sp('C19H38O2_IDP', 0.019, 'apcp'),
      sp('C15H10N2O2_MDI', 0.013, 'apcp'),
    ],
    products: [
      sp('Al2O3_L', 0.368, 'apcp'),
      sp('HCl', 0.968, 'apcp'),
      sp('N2', 0.531, 'apcp'),
      sp('CO', 1.922, 'apcp'),
      sp('CO2', 0.107, 'apcp'),
      sp('H2O', 0.863, 'apcp'),
      sp('H2', 2.166, 'apcp'),
    ],
  },
  7: {
    mode: 'stoichiometry',
    source: 'PROPEP Risky Batman + NIST-JANAF',
    reactants: [
      sp('NH4ClO4', 1.0, 'apcp'),
      sp('C4H6_HTPB', 0.369, 'apcp'),
      sp('Al', 0.757, 'apcp'),
      sp('C2H4N2O2_OXAMIDE', 0.037, 'apcp'),
      sp('C19H38O2_IDP', 0.019, 'apcp'),
      sp('C15H10N2O2_MDI', 0.014, 'apcp'),
    ],
    products: [
      sp('Al2O3_L', 0.374, 'apcp'),
      sp('HCl', 0.972, 'apcp'),
      sp('N2', 0.549, 'apcp'),
      sp('CO', 2.004, 'apcp'),
      sp('CO2', 0.102, 'apcp'),
      sp('H2O', 0.813, 'apcp'),
      sp('H2', 2.285, 'apcp'),
    ],
  },
};

export function formatStoichiometryEquation(
  reactants: ChemicalSpeciesEntry[] = [],
  products: ChemicalSpeciesEntry[] = []
): string {
  const fmtSide = (list: ChemicalSpeciesEntry[]) =>
    list
      .filter((x) => Number(x.moles) > 0 && x.formula.trim())
      .map((x) => {
        const m = Number(x.moles);
        const coeff = Math.abs(m - 1) < 1e-6 ? '' : `${Number(m.toFixed(3))} `;
        return `${coeff}${x.formula.trim()}`;
      })
      .join(' + ');

  const lhs = fmtSide(reactants);
  const rhs = fmtSide(products);
  if (!lhs && !rhs) return '';
  return `${lhs || '?'} → ${rhs || '?'}`;
}

export function computeKirchhoffFromStoichiometry(
  reactants: ChemicalSpeciesEntry[] = [],
  products: ChemicalSpeciesEntry[] = []
): KirchhoffCalculationResult {
  const validReactants = reactants.filter(
    (r) =>
      Number.isFinite(Number(r.moles)) &&
      Number(r.moles) > 0 &&
      Number.isFinite(Number(r.mw_g_mol)) &&
      Number(r.mw_g_mol) > 0 &&
      Number.isFinite(Number(r.hf_kJ_mol)) &&
      Number.isFinite(Number(r.cp_J_molK))
  );
  const validProducts = products.filter(
    (p) =>
      Number.isFinite(Number(p.moles)) &&
      Number(p.moles) > 0 &&
      Number.isFinite(Number(p.mw_g_mol)) &&
      Number(p.mw_g_mol) > 0 &&
      Number.isFinite(Number(p.hf_kJ_mol)) &&
      Number.isFinite(Number(p.cp_J_molK))
  );

  if (validReactants.length === 0 || validProducts.length === 0) {
    return {
      deltaHRefJKg: 0,
      deltaCpRefJKgK: 0,
      cpProdJKgK: 0,
      cpReactJKgK: 0,
      reactantMassKg: 0,
      productMassKg: 0,
      massBalanceDiffPct: 0,
      isMassBalanced: false,
      isExothermic: false,
      isPhysicallyValid: false,
      equationText: formatStoichiometryEquation(reactants, products),
    };
  }

  let hReactKj = 0;
  let cpReactJk = 0;
  let reactantMassKg = 0;

  for (const r of validReactants) {
    const nu = Number(r.moles);
    hReactKj += nu * Number(r.hf_kJ_mol);
    cpReactJk += nu * Number(r.cp_J_molK);
    reactantMassKg += (nu * Number(r.mw_g_mol)) / 1000;
  }

  let hProdKj = 0;
  let cpProdJk = 0;
  let productMassKg = 0;

  for (const p of validProducts) {
    const nu = Number(p.moles);
    hProdKj += nu * Number(p.hf_kJ_mol);
    cpProdJk += nu * Number(p.cp_J_molK);
    productMassKg += (nu * Number(p.mw_g_mol)) / 1000;
  }

  if (reactantMassKg <= 1e-9 || productMassKg <= 1e-9) {
    return {
      deltaHRefJKg: 0,
      deltaCpRefJKgK: 0,
      cpProdJKgK: 0,
      cpReactJKgK: 0,
      reactantMassKg: 0,
      productMassKg: 0,
      massBalanceDiffPct: 0,
      isMassBalanced: false,
      isExothermic: false,
      isPhysicallyValid: false,
      equationText: formatStoichiometryEquation(validReactants, validProducts),
    };
  }

  const deltaHRefKj = hReactKj - hProdKj; // positive for exothermic reaction
  const deltaHRefJKg = (deltaHRefKj * 1000) / reactantMassKg;
  const cpProdJKgK = cpProdJk / reactantMassKg;
  const cpReactJKgK = cpReactJk / reactantMassKg;
  const deltaCpRefJKgK = cpProdJKgK - cpReactJKgK;
  const massBalanceDiffPct = ((productMassKg - reactantMassKg) / reactantMassKg) * 100;

  const isMassBalanced = Math.abs(massBalanceDiffPct) <= 5.0;
  const isExothermic = Number.isFinite(deltaHRefJKg) && deltaHRefJKg > 1e5; // > 0.1 MJ/kg
  const isPhysicallyValid = isMassBalanced && isExothermic && Number.isFinite(deltaCpRefJKgK) && cpProdJKgK > 0;

  return {
    deltaHRefJKg,
    deltaCpRefJKgK,
    cpProdJKgK,
    cpReactJKgK,
    reactantMassKg,
    productMassKg,
    massBalanceDiffPct,
    isMassBalanced,
    isExothermic,
    isPhysicallyValid,
    equationText: formatStoichiometryEquation(validReactants, validProducts),
  };
}

export interface PropellantLikeForThermo {
  id: number;
  name: string;
  thermochemistry?: PropellantThermochemistry;
}

export function resolvePropellantThermochemistry(
  prop: PropellantLikeForThermo
): ResolvedPropellantThermochemistry {
  const builtin = BUILTIN_PROPELLANT_THERMOCHEMICAL_MAP[prop.id];
  const thermo = prop.thermochemistry ?? builtin;

  if (!thermo || thermo.mode === 'none') {
    return {
      hasVerifiedData: false,
      mode: 'none',
      sourceLabel: thermo?.source || 'Sin composición química',
      deltaHRefJKg: 0,
      deltaCpRefJKgK: 0,
      massBalanceDiffPct: null,
      equationText: null,
      raw: thermo,
    };
  }

  if (thermo.mode === 'direct') {
    const dH = Number(thermo.deltaHRefJKg);
    const dCp = Number(thermo.deltaCpRefJKgK);
    const cpProdRaw = thermo.cpProdJKgK !== undefined ? Number(thermo.cpProdJKgK) : undefined;
    const valid = Number.isFinite(dH) && dH > 1e5 && Number.isFinite(dCp) && dCp > -1000 && dCp < 4000;
    const validCpProd = cpProdRaw !== undefined && Number.isFinite(cpProdRaw) && cpProdRaw > 300 && cpProdRaw < 6000;
    return {
      hasVerifiedData: valid,
      mode: valid ? 'direct' : 'none',
      sourceLabel: thermo.source || 'Constantes termoquímicas directas',
      deltaHRefJKg: valid ? dH : 0,
      deltaCpRefJKgK: valid ? dCp : 0,
      ...(valid && validCpProd ? { cpProdJKgK: cpProdRaw } : {}),
      massBalanceDiffPct: null,
      equationText: null,
      raw: thermo,
    };
  }

  // mode === 'stoichiometry'
  const calc = computeKirchhoffFromStoichiometry(thermo.reactants || [], thermo.products || []);
  return {
    hasVerifiedData: calc.isPhysicallyValid,
    mode: calc.isPhysicallyValid ? 'stoichiometry' : 'none',
    sourceLabel: thermo.source || 'Estequiometría (Kirchhoff)',
    deltaHRefJKg: calc.isPhysicallyValid ? calc.deltaHRefJKg : 0,
    deltaCpRefJKgK: calc.isPhysicallyValid ? calc.deltaCpRefJKgK : 0,
    ...(calc.isPhysicallyValid ? { cpProdJKgK: calc.cpProdJKgK, cpReactJKgK: calc.cpReactJKgK } : {}),
    massBalanceDiffPct: calc.reactantMassKg > 0 ? calc.massBalanceDiffPct : null,
    equationText: calc.equationText || null,
    raw: thermo,
  };
}

export interface MotorThermochemistryCoverage {
  isComplete: boolean;
  verifiedCount: number;
  totalCount: number;
  missingPropellants: string[];
  perGrainThermo: ResolvedPropellantThermochemistry[];
}

export function checkMotorThermochemistryCoverage(
  grains: Array<{ propellantType: number }>,
  allPropellants: PropellantLikeForThermo[]
): MotorThermochemistryCoverage {
  const byId = new Map<number, PropellantLikeForThermo>(
    allPropellants.map((p) => [Number(p.id), p])
  );

  const perGrainThermo: ResolvedPropellantThermochemistry[] = [];
  const missingSet = new Set<string>();
  let verifiedCount = 0;

  for (const g of grains) {
    const prop = byId.get(Number(g.propellantType)) || {
      id: Number(g.propellantType),
      name: `Propellant #${g.propellantType}`,
    };
    const resolved = resolvePropellantThermochemistry(prop);
    perGrainThermo.push(resolved);
    if (resolved.hasVerifiedData) {
      verifiedCount++;
    } else {
      missingSet.add(prop.name);
    }
  }

  return {
    isComplete: grains.length > 0 && missingSet.size === 0,
    verifiedCount,
    totalCount: grains.length,
    missingPropellants: Array.from(missingSet),
    perGrainThermo,
  };
}
