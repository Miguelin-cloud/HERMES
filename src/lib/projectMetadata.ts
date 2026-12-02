/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import { Language } from './i18n';

export const HERMES_VERSION = '2.1.0';
export const HERMES_RELEASE_YEAR = 2026;
export const HERMES_LAST_UPDATED = '2026-12-02';
export const HERMES_SHORT_NAME = 'HERMES';
export const HERMES_FULL_NAME = 'High Efficiency Rocket Motor Emulation System';
export const HERMES_ORGANIZATION = 'COHETEROS';
export const HERMES_AUTHOR_NAME = 'Miguel Tejera Lesmes';
export const HERMES_AUTHOR_SIGNATURE =
  `HERMES v${HERMES_VERSION} | Author: ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION}) | Updated: ${HERMES_LAST_UPDATED}`;
export const HERMES_COLLABORATORS = ['Jesús Sáez Barragán', 'Pablo Sánchez Mora'] as const;

export const HERMES_CONTACT_EMAIL = 'info@coheteros.com';

export interface ProjectLegalLabels {
  brandLine: string;
  responsibleUseTitle: string;
  responsibleUseBody: string;
  licenseTitle: string;
  licenseBody: string;
  pdfDisclaimerLine: string;
  internalAuthorMeta: string;
}

export function getProjectLegalLabels(lang: Language): ProjectLegalLabels {
  if (lang === 'es') {
    return {
      brandLine: `${HERMES_SHORT_NAME} v${HERMES_VERSION} · ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION})`,
      responsibleUseTitle: 'Uso Responsable y Descargo Técnico',
      responsibleUseBody:
        'HERMES es un simulador numérico para diseño preliminar, docencia universitaria e investigación en cohetería experimental. Los resultados dependen de la precisión de los datos introducidos (propulsante, geometría, tobera y aerodinámica) y no sustituyen pruebas hidrostáticas de carcasa, ensayos estáticos en banco instrumentado ni protocolos de seguridad de lanzamiento.',
      licenseTitle: 'Licencia y Propiedad Intelectual',
      licenseBody:
        `© ${HERMES_RELEASE_YEAR} ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION}). Actualización: ${HERMES_LAST_UPDATED}. Uso académico, docente y experimental autorizado. Queda prohibida la redistribución comercial o apropiación como obra propia sin autorización expresa y cita de referencia.`,
      pdfDisclaimerLine:
        'Aviso técnico: Resultados numéricos de diseño e investigación; no sustituyen pruebas hidrostáticas ni ensayos en banco estático.',
      internalAuthorMeta: `${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION})`,
    };
  }
  if (lang === 'fr') {
    return {
      brandLine: `${HERMES_SHORT_NAME} v${HERMES_VERSION} · ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION})`,
      responsibleUseTitle: 'Usage Responsable et Clause Technique',
      responsibleUseBody:
        "HERMES est un simulateur numérique destiné à l'avant-projet, à l'enseignement universitaire et à la recherche en fuséologie expérimentale. Les résultats dépendent de la précision des paramètres saisis et ne remplacent en aucun cas les épreuves hydrostatiques, les essais au banc statique ni les procédures de sécurité de tir.",
      licenseTitle: 'Licence et Propriété Intellectuelle',
      licenseBody:
        `© ${HERMES_RELEASE_YEAR} ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION}). Mise à jour : ${HERMES_LAST_UPDATED}. Usage académique, pédagogique et expérimental autorisé. Toute redistribution commerciale ou appropriation sans autorisation expresse et citation est interdite.`,
      pdfDisclaimerLine:
        'Avis technique : résultats numériques de conception et recherche ; ne remplace pas les essais hydrostatiques ni les tirs au banc.',
      internalAuthorMeta: `${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION})`,
    };
  }
  if (lang === 'it') {
    return {
      brandLine: `${HERMES_SHORT_NAME} v${HERMES_VERSION} · ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION})`,
      responsibleUseTitle: 'Uso Responsabile e Nota Tecnica',
      responsibleUseBody:
        'HERMES è un simulatore numerico per la progettazione preliminare, la didattica universitaria e la ricerca nella missilistica sperimentale. I risultati dipendono dalla qualità dei dati inseriti e non sostituiscono collaudi idrostatici, prove al banco statico o protocolli di sicurezza di lancio.',
      licenseTitle: 'Licenza e Proprietà Intellettuale',
      licenseBody:
        `© ${HERMES_RELEASE_YEAR} ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION}). Aggiornato: ${HERMES_LAST_UPDATED}. Uso accademico, didattico e sperimentale autorizzato. È vietata la redistribuzione commerciale o appropriazione senza autorizzazione espressa e citazione.`,
      pdfDisclaimerLine:
        'Avviso tecnico: risultati numerici di progetto e ricerca; non sostituiscono prove idrostatiche né test al banco statico.',
      internalAuthorMeta: `${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION})`,
    };
  }
  return {
    brandLine: `${HERMES_SHORT_NAME} v${HERMES_VERSION} · ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION})`,
    responsibleUseTitle: 'Responsible Use & Technical Disclaimer',
    responsibleUseBody:
      'HERMES is a numerical simulator for preliminary engineering, university instruction, and experimental rocketry research. Outputs depend on input data accuracy and must never replace physical casing hydrotesting, instrumented static test-stand firings, or certified launch-range safety procedures.',
    licenseTitle: 'License & Intellectual Property',
    licenseBody:
      `© ${HERMES_RELEASE_YEAR} ${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION}). Updated: ${HERMES_LAST_UPDATED}. Authorized for academic, educational, and experimental use. Commercial redistribution or misrepresentation without explicit permission and citation is prohibited.`,
    pdfDisclaimerLine:
      'Engineering notice: Numerical simulation outputs for design/research; does not replace hydrotesting or static test-stand verification.',
    internalAuthorMeta: `${HERMES_AUTHOR_NAME} (${HERMES_ORGANIZATION})`,
  };
}

export type CitationFormat = 'bibtex' | 'ieee' | 'apa';

export function buildAcademicCitation(format: CitationFormat): string {
  if (format === 'bibtex') {
    return `@software{tejera_hermes_${HERMES_RELEASE_YEAR},
  author       = {Tejera Lesmes, Miguel},
  title        = {{HERMES}: High Efficiency Rocket Motor Emulation System},
  year         = {${HERMES_RELEASE_YEAR}},
  version      = {${HERMES_VERSION}},
  organization = {${HERMES_ORGANIZATION}},
  note         = {Propulsion, Thermochemistry T0(t), De Laval Nozzle and Coupled Flight Simulator}
}`;
  }
  if (format === 'ieee') {
    return `M. Tejera Lesmes, "HERMES: High Efficiency Rocket Motor Emulation System (v${HERMES_VERSION})," ${HERMES_ORGANIZATION}, ${HERMES_RELEASE_YEAR}. [Computer software].`;
  }
  // APA 7
  return `Tejera Lesmes, M. (${HERMES_RELEASE_YEAR}). HERMES: High Efficiency Rocket Motor Emulation System (Version ${HERMES_VERSION}) [Computer software]. ${HERMES_ORGANIZATION}.`;
}
