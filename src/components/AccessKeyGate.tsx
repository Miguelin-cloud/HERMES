/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

import React, { useState } from 'react';
import { ArrowLeft, KeyRound, Lock, Mail, ShieldAlert, Unlock } from 'lucide-react';
import { Language } from '../lib/i18n';
import {
  HERMES_CONTACT_EMAIL,
  HERMES_FULL_NAME,
  HERMES_ORGANIZATION,
  HERMES_SHORT_NAME,
  HERMES_VERSION,
} from '../lib/projectMetadata';
import {
  VerifiedLicenseInfo,
  getActiveClubKeyHash,
  getActiveLicensePublicKey,
  verifyAndUnlockAccessKey,
} from '../lib/accessControl';

interface AccessKeyGateProps {
  lang: Language;
  onUnlocked: (license: VerifiedLicenseInfo | null) => void;
  onBackToSplash?: () => void;
}

export const AccessKeyGate: React.FC<AccessKeyGateProps> = ({
  lang,
  onUnlocked,
  onBackToSplash,
}) => {
  const [candidate, setCandidate] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const isLicenseMode = Boolean(getActiveLicensePublicKey().key || getActiveClubKeyHash().hash);

  const isEs = lang === 'es';
  const isFr = lang === 'fr';
  const isIt = lang === 'it';

  const pick = <T,>(es: T, en: T, fr: T, it: T): T => {
    if (isEs) return es;
    if (isFr) return fr;
    if (isIt) return it;
    return en;
  };

  const title = isLicenseMode
    ? pick(
        'Activación de Licencia · HERMES',
        'License Activation · HERMES',
        'Activation de Licence · HERMES',
        'Attivazione Licenza · HERMES'
      )
    : pick(
        'Acceso Restringido · Llave de Aula',
        'Authorized Access · Classroom Key',
        'Accès Restreint · Clé de Session',
        'Accesso Riservato · Chiave di Sessione'
      );

  const subtitle = isLicenseMode
    ? pick(
        'Introduce tu clave nominal personal (Universidad, Empresa o Independiente) o la clave de miembro COHETEROS. Se verifica 100 % sin conexión, es ilimitada y solo se solicita una vez.',
        'Enter your personal nominal license (University, Company, or Independent) or the COHETEROS member key. Verified 100% offline with unlimited validity; requested once.',
        'Saisissez votre clé nominale (Université, Entreprise, Indépendant) ou la clé membre COHETEROS. Vérification 100 % hors ligne, validité illimitée.',
        'Inserisci la tua chiave nominale (Università, Azienda, Indipendente) o la chiave membri COHETEROS. Verifica 100% offline, validità illimitata.'
      )
    : pick(
        'Introduce la llave de acceso facilitada para utilizar el simulador en este dispositivo. Solo se solicita una vez.',
        'Enter the provided access key to unlock the simulator on this browser. Stored locally after first verification.',
        'Saisissez la clé d’accès fournie pour déverrouiller le simulateur sur cet appareil.',
        'Inserisci la chiave di accesso fornita per sbloccare il simulatore su questo dispositivo.'
      );

  const placeholder = isLicenseMode
    ? pick(
        'Pega tu licencia HERMES1... o clave de miembro',
        'Paste your HERMES1... license or member key',
        'Collez votre clé HERMES1... ou clé membre',
        'Incolla la licenza HERMES1... o chiave membri'
      )
    : pick(
        'Llave de acceso...',
        'Enter access key...',
        'Clé d’accès...',
        'Chiave di accesso...'
      );

  const unlockLabel = isLicenseMode
    ? pick('Validar y Entrar', 'Verify & Enter', 'Valider et Entrer', 'Verifica ed Entra')
    : pick('Desbloquear', 'Unlock', 'Déverrouiller', 'Sblocca');

  const wrongKeyLabel = isLicenseMode
    ? pick(
        'Licencia o clave de acceso no válida. Comprueba que la has copiado completa o solicita la tuya en info@coheteros.com.',
        'Invalid license or member key. Make sure it is copied completely or request one at info@coheteros.com.',
        'Licence ou clé invalide. Vérifiez la copie complète ou contactez info@coheteros.com.',
        'Licenza o chiave non valida. Verifica di averla copiata correttamente o contatta info@coheteros.com.'
      )
    : pick(
        'Llave incorrecta. Verifica la clave o utiliza el enlace de invitación.',
        'Invalid access key. Check the passphrase or use the invitation link.',
        'Clé invalide. Vérifiez la clé ou utilisez le lien d’invitation.',
        'Chiave non valida. Controlla la chiave o usa il link di invito.'
      );

  const mailtoHref = `mailto:${HERMES_CONTACT_EMAIL}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isChecking) return;
    setErrorMsg(null);
    setIsChecking(true);
    try {
      const res = await verifyAndUnlockAccessKey(candidate);
      if (res.ok) {
        onUnlocked(res.license);
      } else {
        setErrorMsg(wrongKeyLabel);
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[110] bg-[#0b101b] text-slate-100 flex flex-col justify-between items-center px-6 py-10 font-sans overflow-y-auto">
      <div className="w-full max-w-lg flex items-center justify-between text-[11px] font-mono tracking-[0.2em] text-slate-500 uppercase">
        <span>{HERMES_SHORT_NAME} · v{HERMES_VERSION}</span>
        <span>{HERMES_ORGANIZATION}</span>
      </div>

      <div className="w-full max-w-lg rounded-lg border border-slate-800 bg-slate-900/90 p-6 sm:p-8 shadow-2xl space-y-5 my-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-blue-400">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{title}</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-50">
              {HERMES_SHORT_NAME}
            </h1>
            <p className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              {HERMES_FULL_NAME}
            </p>
          </div>
          {onBackToSplash && (
            <button
              type="button"
              onClick={onBackToSplash}
              className="h-8 px-2.5 rounded border border-slate-700 bg-slate-950/70 hover:bg-slate-800 text-[11px] font-mono text-slate-300 inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{pick('Volver', 'Back', 'Retour', 'Indietro')}</span>
            </button>
          )}
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">
          {subtitle}
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="relative">
            <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              spellCheck={false}
              autoComplete="off"
              value={candidate}
              onChange={(e) => {
                setCandidate(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={placeholder}
              className="w-full h-10 pl-9 pr-3 rounded-md border border-slate-700 bg-slate-950 text-xs sm:text-sm font-mono text-slate-100 placeholder:text-slate-500 placeholder:font-sans focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isChecking || candidate.trim().length === 0}
            className="w-full h-10 rounded-md bg-slate-100 hover:bg-white text-slate-950 font-semibold text-xs uppercase tracking-[0.16em] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Unlock className="w-3.5 h-3.5 shrink-0" />
            <span>{unlockLabel}</span>
          </button>
        </form>

        <div className="pt-4 border-t border-slate-800 space-y-2 text-[11px] text-slate-300 leading-relaxed">
          <p className="text-slate-200 font-medium">
            {pick(
              'Acceso gratuito con fines educativos, universitarios y de cohetería experimental.',
              'Free access for educational, university, and experimental rocketry use.',
              'Accès gratuit à caractère éducatif, universitaire et expérimental.',
              'Accesso gratuito a carattere educativo, universitario e sperimentale.'
            )}
          </p>
          <p className="text-slate-400">
            {pick(
              '¿No dispones de licencia? Escribe con tus datos básicos (nombre, apellidos, uso previsto y universidad/empresa si aplica) a:',
              'Need a license? Send your basic details (full name, intended use, and university/company if applicable) to:',
              'Pas encore de licence ? Envoyez vos informations de base à :',
              'Non hai una licenza? Invia i tuoi dati essenziali a:'
            )}
          </p>
          <a
            href={mailtoHref}
            className="inline-flex items-center gap-1.5 font-mono text-blue-400 hover:text-blue-300 hover:underline font-medium"
          >
            <Mail className="w-3.5 h-3.5 shrink-0" />
            <span>{HERMES_CONTACT_EMAIL}</span>
          </a>
        </div>
      </div>

      <p className="text-[11px] font-mono text-slate-500 text-center">
        {HERMES_ORGANIZATION} · {HERMES_SHORT_NAME} v{HERMES_VERSION}
      </p>
    </div>
  );
};
