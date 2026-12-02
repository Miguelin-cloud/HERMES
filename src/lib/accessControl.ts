/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

/**
 * HERMES Access & Offline Nominal Licensing Utility
 * Supports:
 * 1) Asymmetric Ed25519 Signed Nominal Licenses (100% offline, unlimited lifetime)
 *    - 3 tiers: University (`uni`), Company (`emp`), Independent (`ind`)
 *    - Public verification key ONLY is compiled via VITE_HERMES_LICENSE_PUBLIC_KEY
 * 2) Coheteros Club Member Access via salted SHA-256 hash (`VITE_HERMES_CLUB_KEY_HASH`)
 * 3) Optional Classroom Lock via SHA-256 hash (`VITE_HERMES_ACCESS_KEY_HASH` or local lock)
 *
 * Zero private signing keys or plaintext passcodes ever exist in client source code.
 */

import { Language } from './i18n';

const LOCAL_CUSTOM_HASH_STORAGE_KEY = 'hermes_classroom_key_hash_v1';
const UNLOCKED_HASH_STORAGE_KEY = 'hermes_access_unlocked_hash_v1';
const LOCAL_TEST_PUBKEY_STORAGE_KEY = 'hermes_license_test_pubkey_v1';
const LOCAL_TEST_CLUB_HASH_STORAGE_KEY = 'hermes_license_test_club_hash_v1';
const SAVED_LICENSE_TOKEN_STORAGE_KEY = 'hermes_signed_license_token_v1';
const SAVED_CLUB_PROOF_STORAGE_KEY = 'hermes_club_unlock_proof_v1';

const SHA256_REGEX = /^[a-f0-9]{64}$/i;
const TOKEN_PREFIX = 'HERMES1';
const CLUB_HASH_PREFIX = 'HERMES-CLUB-V1:';
const CLUB_SESSION_PROOF_PREFIX = 'HERMES-CLUB-PROOF-V1:';
// Public salted SHA-256 verification digest for COHETEROS member access (non-reversible one-way hash; zero plaintext secret in source).
const DEFAULT_CLUB_KEY_HASH = 'abaeba5984913810943783af1e32d0bbc6af49b77a821fa0e7e6159f191328ed';
const ED25519_SPKI_PREFIX = new Uint8Array([
  0x30, 0x2a, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x03, 0x21, 0x00,
]);

export type NominalLicenseType = 'uni' | 'emp' | 'ind' | 'club';

export interface VerifiedLicenseInfo {
  id: string;
  type: NominalLicenseType;
  name: string;
  organization?: string;
  issuedAt: string;
  token: string;
}

export interface BootAccessState {
  unlocked: boolean;
  mode: 'open' | 'license' | 'classroom';
  license: VerifiedLicenseInfo | null;
}

interface DesktopBridge {
  isDesktop?: boolean;
  readActivation?: () => { token?: string; clubProof?: string } | null;
  writeActivation?: (payload: { token?: string; clubProof?: string } | null) => boolean;
}

function getDesktopBridge(): DesktopBridge | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as { hermesDesktop?: DesktopBridge }).hermesDesktop ?? null;
}

export function isDesktopRuntime(): boolean {
  return Boolean(getDesktopBridge()?.isDesktop);
}

function normalizeHash(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toLowerCase();
  return SHA256_REGEX.test(trimmed) ? trimmed : null;
}

function normalizeBase64UrlKey(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().replace(/^"+|"+$/g, '');
  if (!trimmed || !/^[A-Za-z0-9_-]{40,100}$/.test(trimmed)) return null;
  return trimmed;
}

function fromBase64Url(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '==='.slice((base64.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function utf8Decode(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

function sha256FallbackHex(input: string): string {
  const bytes = new TextEncoder().encode(input);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

export async function sha256Hex(rawKey: string): Promise<string> {
  const normalized = rawKey.trim();
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(normalized);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return sha256FallbackHex(normalized);
    }
  }
  return sha256FallbackHex(normalized);
}

export async function computeClubCodeHash(rawCode: string): Promise<string> {
  return sha256Hex(`${CLUB_HASH_PREFIX}${rawCode.trim().toUpperCase()}`);
}

export function getEnvLicensePublicKey(): string | null {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
    return normalizeBase64UrlKey(metaEnv?.VITE_HERMES_LICENSE_PUBLIC_KEY);
  } catch {
    return null;
  }
}

export function getLocalTestLicensePublicKey(): string | null {
  if (typeof window === 'undefined' || isDesktopRuntime()) return null;
  try {
    return normalizeBase64UrlKey(window.localStorage.getItem(LOCAL_TEST_PUBKEY_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function getActiveLicensePublicKey(): { key: string | null; source: 'none' | 'env' | 'local' } {
  const envKey = getEnvLicensePublicKey();
  if (envKey) return { key: envKey, source: 'env' };
  const localKey = getLocalTestLicensePublicKey();
  if (localKey) return { key: localKey, source: 'local' };
  return { key: null, source: 'none' };
}

export function getEnvClubKeyHash(): string | null {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
    return normalizeHash(metaEnv?.VITE_HERMES_CLUB_KEY_HASH);
  } catch {
    return null;
  }
}

export function getLocalTestClubKeyHash(): string | null {
  if (typeof window === 'undefined' || isDesktopRuntime()) return null;
  try {
    return normalizeHash(window.localStorage.getItem(LOCAL_TEST_CLUB_HASH_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function getActiveClubKeyHash(): { hash: string | null; source: 'none' | 'env' | 'local' | 'default' } {
  const envHash = getEnvClubKeyHash();
  if (envHash) return { hash: envHash, source: 'env' };
  const localHash = getLocalTestClubKeyHash();
  if (localHash) return { hash: localHash, source: 'local' };
  const defaultHash = normalizeHash(DEFAULT_CLUB_KEY_HASH);
  if (defaultHash) return { hash: defaultHash, source: 'default' };
  return { hash: null, source: 'none' };
}

export function getEnvAccessKeyHash(): string | null {
  try {
    const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> })?.env;
    return normalizeHash(metaEnv?.VITE_HERMES_ACCESS_KEY_HASH);
  } catch {
    return null;
  }
}

export function getLocalAccessKeyHash(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return normalizeHash(window.localStorage.getItem(LOCAL_CUSTOM_HASH_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function getActiveAccessKeyHash(): { hash: string | null; source: 'none' | 'env' | 'local' } {
  const envHash = getEnvAccessKeyHash();
  if (envHash) return { hash: envHash, source: 'env' };
  const localHash = getLocalAccessKeyHash();
  if (localHash) return { hash: localHash, source: 'local' };
  return { hash: null, source: 'none' };
}

/**
 * Web remains open for visitors unless a Classroom key (`VITE_HERMES_ACCESS_KEY_HASH` / local lock)
 * or a local test license public key/club hash was explicitly activated.
 * Desktop `.exe` builds lock automatically whenever license/club verification keys are present.
 */
export function isLicensingOrGateConfigured(): boolean {
  const hasClassroom = Boolean(getActiveAccessKeyHash().hash);
  if (hasClassroom) return true;

  const hasLocalTestLicense =
    getActiveLicensePublicKey().source === 'local' ||
    getActiveClubKeyHash().source === 'local';
  if (hasLocalTestLicense) return true;

  if (isDesktopRuntime()) {
    return Boolean(getActiveLicensePublicKey().key || getActiveClubKeyHash().hash);
  }
  return false;
}

export function getLicenseTypeLabel(type: NominalLicenseType, lang: Language): string {
  const isEs = lang === 'es';
  const isFr = lang === 'fr';
  const isIt = lang === 'it';
  const pick = (es: string, en: string, fr: string, it: string) =>
    isEs ? es : isFr ? fr : isIt ? it : en;

  if (type === 'uni') return pick('Licencia Universitaria', 'University License', 'Licence Universitaire', 'Licenza Universitaria');
  if (type === 'emp') return pick('Licencia Empresa', 'Enterprise License', 'Licence Entreprise', 'Licenza Aziendale');
  if (type === 'club') return pick('Licencia Miembros COHETEROS', 'COHETEROS Member License', 'Licence Membres COHETEROS', 'Licenza Membri COHETEROS');
  return pick('Licencia Individual', 'Individual License', 'Licence Individuelle', 'Licenza Individuale');
}

export function formatLicenseHolderLabel(
  license: Pick<VerifiedLicenseInfo, 'type' | 'name' | 'organization'>,
  lang: Language = 'es'
): string {
  if (license.type === 'club') {
    return getLicenseTypeLabel('club', lang);
  }
  const typeTag = getLicenseTypeLabel(license.type, lang);
  const holder = license.organization ? `${license.name} (${license.organization})` : license.name;
  return `${typeTag} · ${holder}`;
}

async function importEd25519PublicKey(publicKeyB64u: string): Promise<CryptoKey> {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API unavailable for offline signature verification.');
  }
  const decoded = fromBase64Url(publicKeyB64u);
  let spkiBytes: Uint8Array;
  if (decoded.length === 32) {
    spkiBytes = new Uint8Array(ED25519_SPKI_PREFIX.length + 32);
    spkiBytes.set(ED25519_SPKI_PREFIX, 0);
    spkiBytes.set(decoded, ED25519_SPKI_PREFIX.length);
  } else if (decoded.length === 44) {
    spkiBytes = decoded;
  } else {
    throw new Error('Invalid Ed25519 public key length.');
  }

  return window.crypto.subtle.importKey(
    'spki',
    spkiBytes.buffer as ArrayBuffer,
    { name: 'Ed25519' },
    false,
    ['verify']
  );
}

export async function verifyNominalLicenseToken(
  rawToken: string,
  publicKeyOverride?: string
): Promise<VerifiedLicenseInfo | null> {
  const pubKeyB64u = normalizeBase64UrlKey(publicKeyOverride ?? getActiveLicensePublicKey().key);
  if (!pubKeyB64u) return null;

  const token = rawToken.trim();
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) return null;

  const [, payloadB64u, sigB64u] = parts;
  if (!payloadB64u || !sigB64u) return null;

  try {
    const key = await importEd25519PublicKey(pubKeyB64u);
    const signedBytes = new TextEncoder().encode(`${TOKEN_PREFIX}.${payloadB64u}`);
    const sigBytes = fromBase64Url(sigB64u);
    if (sigBytes.length !== 64) return null;

    const ok = await window.crypto.subtle.verify(
      'Ed25519',
      key,
      sigBytes.buffer as ArrayBuffer,
      signedBytes.buffer as ArrayBuffer
    );
    if (!ok) return null;

    const jsonStr = utf8Decode(fromBase64Url(payloadB64u));
    const parsed = JSON.parse(jsonStr) as Record<string, unknown>;
    if (parsed.v !== 1) return null;

    const rawType = typeof parsed.t === 'string' ? parsed.t.trim() : 'ind';
    const type: NominalLicenseType =
      rawType === 'uni' || rawType === 'emp' || rawType === 'ind' ? rawType : 'ind';
    const name = typeof parsed.n === 'string' ? parsed.n.trim() : '';
    const id = typeof parsed.id === 'string' ? parsed.id.trim() : '';
    const issuedAt = typeof parsed.i === 'string' ? parsed.i.trim() : '';
    const organization = typeof parsed.o === 'string' ? parsed.o.trim() : '';

    if (name.length < 2 || name.length > 80 || !id || !issuedAt || organization.length > 80) {
      return null;
    }

    return {
      id,
      type,
      name,
      ...(organization ? { organization } : {}),
      issuedAt,
      token,
    };
  } catch {
    return null;
  }
}

function buildClubLicenseInfo(): VerifiedLicenseInfo {
  return {
    id: 'COHETEROS-CLUB',
    type: 'club',
    name: 'COHETEROS',
    organization: 'COHETEROS',
    issuedAt: '2026',
    token: 'CLUB',
  };
}

export async function resolveBootAccessState(): Promise<BootAccessState> {
  const gateActive = isLicensingOrGateConfigured();
  const { key: licensePubKey } = getActiveLicensePublicKey();
  const { hash: clubHash } = getActiveClubKeyHash();
  const desktopDisk = getDesktopBridge()?.readActivation?.() ?? null;

  if (gateActive && (licensePubKey || clubHash)) {
    if (typeof window !== 'undefined') {
      try {
        if (licensePubKey) {
          const savedToken = window.localStorage.getItem(SAVED_LICENSE_TOKEN_STORAGE_KEY) || desktopDisk?.token || null;
          if (savedToken) {
            const verified = await verifyNominalLicenseToken(savedToken, licensePubKey);
            if (verified) {
              window.localStorage.setItem(SAVED_LICENSE_TOKEN_STORAGE_KEY, verified.token);
              return { unlocked: true, mode: 'license', license: verified };
            }
            window.localStorage.removeItem(SAVED_LICENSE_TOKEN_STORAGE_KEY);
          }
        }
        if (clubHash) {
          const savedProof =
            normalizeHash(window.localStorage.getItem(SAVED_CLUB_PROOF_STORAGE_KEY)) ||
            normalizeHash(desktopDisk?.clubProof);
          const expectedProof = await sha256Hex(`${CLUB_SESSION_PROOF_PREFIX}${clubHash}`);
          if (savedProof && savedProof === expectedProof) {
            window.localStorage.setItem(SAVED_CLUB_PROOF_STORAGE_KEY, savedProof);
            return { unlocked: true, mode: 'license', license: buildClubLicenseInfo() };
          }
        }
      } catch {
        // ignore storage errors
      }
    }
    return { unlocked: false, mode: 'license', license: null };
  }

  const { hash } = getActiveAccessKeyHash();
  if (hash) {
    let unlocked = false;
    if (typeof window !== 'undefined') {
      try {
        const saved = normalizeHash(window.localStorage.getItem(UNLOCKED_HASH_STORAGE_KEY));
        unlocked = saved === hash;
      } catch {
        unlocked = false;
      }
    }
    return { unlocked, mode: 'classroom', license: null };
  }

  return { unlocked: true, mode: 'open', license: null };
}

export function isAccessGateUnlocked(): boolean {
  return !isLicensingOrGateConfigured();
}

export async function verifyAndUnlockAccessKey(candidateKey: string): Promise<{
  ok: boolean;
  license: VerifiedLicenseInfo | null;
}> {
  const trimmed = candidateKey.trim();
  if (!trimmed) return { ok: false, license: null };

  // 1) Check Ed25519 signed nominal license
  const { key: licensePubKey } = getActiveLicensePublicKey();
  if (licensePubKey) {
    const verified = await verifyNominalLicenseToken(trimmed, licensePubKey);
    if (verified) {
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(SAVED_LICENSE_TOKEN_STORAGE_KEY, verified.token);
          getDesktopBridge()?.writeActivation?.({ token: verified.token });
        } catch {
          // ignore
        }
      }
      return { ok: true, license: verified };
    }
  }

  // 2) Check Coheteros club access key hash (zero plaintext secret in source)
  const { hash: clubHash } = getActiveClubKeyHash();
  if (clubHash) {
    const candidateClubHash = await computeClubCodeHash(trimmed);
    if (candidateClubHash === clubHash) {
      if (typeof window !== 'undefined') {
        try {
          const proof = await sha256Hex(`${CLUB_SESSION_PROOF_PREFIX}${clubHash}`);
          window.localStorage.setItem(SAVED_CLUB_PROOF_STORAGE_KEY, proof);
          getDesktopBridge()?.writeActivation?.({ clubProof: proof });
        } catch {
          // ignore
        }
      }
      return { ok: true, license: buildClubLicenseInfo() };
    }
  }

  // 3) Check optional classroom lock hash
  const { hash: classroomHash } = getActiveAccessKeyHash();
  if (classroomHash) {
    const candidateHash = await sha256Hex(trimmed);
    if (candidateHash === classroomHash) {
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(UNLOCKED_HASH_STORAGE_KEY, classroomHash);
        } catch {
          // ignore
        }
      }
      return { ok: true, license: null };
    }
  }

  if (!isLicensingOrGateConfigured()) {
    return { ok: true, license: null };
  }

  return { ok: false, license: null };
}

export async function configureLocalTestLicensePublicKey(publicKeyB64u: string): Promise<string> {
  const normalized = normalizeBase64UrlKey(publicKeyB64u);
  if (!normalized) {
    throw new Error('Invalid Ed25519 SPKI public key.');
  }
  await importEd25519PublicKey(normalized);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_TEST_PUBKEY_STORAGE_KEY, normalized);
  }
  return normalized;
}

export async function configureLocalTestClubCode(rawCode: string): Promise<string> {
  const trimmed = rawCode.trim();
  if (trimmed.length < 4) {
    throw new Error('Club code must be at least 4 characters.');
  }
  const hash = await computeClubCodeHash(trimmed);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_TEST_CLUB_HASH_STORAGE_KEY, hash);
  }
  return hash;
}

export function clearLocalTestLicenseConfig(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_TEST_PUBKEY_STORAGE_KEY);
    window.localStorage.removeItem(LOCAL_TEST_CLUB_HASH_STORAGE_KEY);
    if (!getEnvLicensePublicKey()) {
      window.localStorage.removeItem(SAVED_LICENSE_TOKEN_STORAGE_KEY);
    }
    if (!getEnvClubKeyHash()) {
      window.localStorage.removeItem(SAVED_CLUB_PROOF_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export async function configureLocalClassroomKey(newKey: string): Promise<string> {
  const trimmed = newKey.trim();
  if (trimmed.length < 4) {
    throw new Error('Access key must be at least 4 characters');
  }
  const hash = await sha256Hex(trimmed);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(LOCAL_CUSTOM_HASH_STORAGE_KEY, hash);
    window.localStorage.setItem(UNLOCKED_HASH_STORAGE_KEY, hash);
  }
  return hash;
}

export function clearLocalClassroomKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_CUSTOM_HASH_STORAGE_KEY);
    if (!getEnvAccessKeyHash()) {
      window.localStorage.removeItem(UNLOCKED_HASH_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

export function lockCurrentDeviceSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(UNLOCKED_HASH_STORAGE_KEY);
    window.localStorage.removeItem(SAVED_LICENSE_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(SAVED_CLUB_PROOF_STORAGE_KEY);
    getDesktopBridge()?.writeActivation?.(null);
  } catch {
    // ignore
  }
}

export function extractInviteKeyFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const url = new URL(window.location.href);
    const keyParam = url.searchParams.get('key') || url.searchParams.get('access');
    if (keyParam && keyParam.trim()) {
      url.searchParams.delete('key');
      url.searchParams.delete('access');
      window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
      return keyParam.trim();
    }
  } catch {
    // ignore malformed URLs
  }
  return null;
}

export function buildInviteUrl(rawKey: string): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.searchParams.delete('key');
  url.searchParams.delete('access');
  url.searchParams.set('key', rawKey.trim());
  return url.toString();
}
