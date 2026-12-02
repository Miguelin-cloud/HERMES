#!/usr/bin/env node
/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

/**
 * HERMES / COHETEROS Offline License Tool (Ed25519 + Club Hash)
 *
 * Security model:
 *  - Private signing key stays strictly on the author's machine inside:
 *      owner-secrets/coheteros-license-private.pem  (gitignored & excluded from Electron builds)
 *  - Public verification key ONLY + salted Club hash are saved into `.env.local`:
 *      VITE_HERMES_LICENSE_PUBLIC_KEY=<base64url SPKI Ed25519 public key>
 *      VITE_HERMES_CLUB_KEY_HASH=<salted sha256 hex digest>
 *  - Supports 3 nominal license types (`uni`, `emp`, `ind`) verified 100% offline:
 *      - uni: Universidad / centro educativo (`--org` required)
 *      - emp: Empresa / uso profesional (`--org` required)
 *      - ind: Usuario independiente (`--org` optional, e.g. club/city)
 *
 * Commands:
 *   node scripts/hermes-license.mjs init [--club-code "CODE"] [--force]
 *   node scripts/hermes-license.mjs club --code "CODE"
 *   node scripts/hermes-license.mjs issue --type uni --name "Name" --org "University"
 *   node scripts/hermes-license.mjs issue --type emp --name "Name" --org "Company"
 *   node scripts/hermes-license.mjs issue --type ind --name "Name" [--org "Club"]
 *   node scripts/hermes-license.mjs verify "HERMES1...."
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PRIVATE_KEY_DIR = path.join(ROOT_DIR, 'owner-secrets');
const PRIVATE_KEY_PATH = path.join(PRIVATE_KEY_DIR, 'coheteros-license-private.pem');
const PUBLIC_KEY_FILE_PATH = path.join(PRIVATE_KEY_DIR, 'coheteros-license-public.txt');
const ENV_LOCAL_PATH = path.join(ROOT_DIR, '.env.local');
const TOKEN_PREFIX = 'HERMES1';
const CLUB_HASH_PREFIX = 'HERMES-CLUB-V1:';

const VALID_TYPES = new Set(['uni', 'emp', 'ind']);
const TYPE_LABELS = {
  uni: 'Licencia Universitaria',
  emp: 'Licencia Empresa',
  ind: 'Licencia Individual',
};

function toBase64Url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  return Buffer.from(padded, 'base64');
}

function computeClubHash(rawCode) {
  const normalized = String(rawCode || '').trim().toUpperCase();
  return crypto.createHash('sha256').update(`${CLUB_HASH_PREFIX}${normalized}`, 'utf8').digest('hex');
}

function parseCliArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg.startsWith('--')) {
      const eqIdx = arg.indexOf('=');
      if (eqIdx !== -1) {
        out[arg.slice(2, eqIdx)] = arg.slice(eqIdx + 1);
      } else {
        const next = argv[i + 1];
        if (next && !next.startsWith('--')) {
          out[arg.slice(2)] = next;
          i++;
        } else {
          out[arg.slice(2)] = true;
        }
      }
    } else {
      out._.push(arg);
    }
  }
  return out;
}

function readPublicKeyFromEnvLocal() {
  if (fs.existsSync(ENV_LOCAL_PATH)) {
    const raw = fs.readFileSync(ENV_LOCAL_PATH, 'utf8');
    const match = raw.match(/^\s*VITE_HERMES_LICENSE_PUBLIC_KEY\s*=\s*"?([^"\r\n#]+)"?/m);
    if (match && match[1]) return match[1].trim();
  }
  if (fs.existsSync(PUBLIC_KEY_FILE_PATH)) {
    return fs.readFileSync(PUBLIC_KEY_FILE_PATH, 'utf8').trim();
  }
  return '';
}

function upsertEnvLocalVar(key, value) {
  let content = '';
  if (fs.existsSync(ENV_LOCAL_PATH)) {
    content = fs.readFileSync(ENV_LOCAL_PATH, 'utf8');
  }
  const line = `${key}="${value}"`;
  const regex = new RegExp(`^\\s*${key}\\s*=.*$`, 'm');
  if (regex.test(content)) {
    content = content.replace(regex, line);
  } else {
    content = content.trimEnd() ? `${content.trimEnd()}\n${line}\n` : `${line}\n`;
  }
  fs.writeFileSync(ENV_LOCAL_PATH, content, 'utf8');
}

function publicKeyObjFromB64u(publicKeyB64u) {
  const raw = fromBase64Url(publicKeyB64u.trim());
  const spkiDer =
    raw.length === 32
      ? Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), raw])
      : raw;
  return crypto.createPublicKey({ key: spkiDer, format: 'der', type: 'spki' });
}

function verifyTokenWithPublicKey(token, publicKeyB64u) {
  const trimmed = String(token || '').trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== TOKEN_PREFIX) {
    throw new Error('Formato de clave inválido (se esperaba HERMES1.<datos>.<firma>).');
  }
  const [, payloadB64u, sigB64u] = parts;
  const pubKey = publicKeyObjFromB64u(publicKeyB64u);
  const message = Buffer.from(`${TOKEN_PREFIX}.${payloadB64u}`, 'utf8');
  const signature = fromBase64Url(sigB64u);
  if (!crypto.verify(null, message, pubKey, signature)) {
    throw new Error('Firma criptográfica Ed25519 inválida o clave alterada.');
  }
  return JSON.parse(fromBase64Url(payloadB64u).toString('utf8'));
}

function runInit(args) {
  const force = Boolean(args.force);
  const clubCode = typeof args['club-code'] === 'string' ? args['club-code'].trim() : '';

  if (fs.existsSync(PRIVATE_KEY_PATH) && !force) {
    const existingPub = readPublicKeyFromEnvLocal();
    console.log('[HERMES] Ya existe un par de claves de autoría en owner-secrets/.');
    console.log(`  Privada (NO compartir): ${PRIVATE_KEY_PATH}`);
    if (existingPub) {
      console.log(`  Pública (.env.local):   ${existingPub}`);
    }
    if (clubCode) {
      const clubHash = computeClubHash(clubCode);
      upsertEnvLocalVar('VITE_HERMES_CLUB_KEY_HASH', clubHash);
      console.log(`  Hash de clave de miembros COHETEROS actualizado en .env.local: ${clubHash}`);
    }
    console.log('\nUsa --force SOLO si quieres rotar el par Ed25519 (invalidaría licencias anteriores).');
    return;
  }

  fs.mkdirSync(PRIVATE_KEY_DIR, { recursive: true, mode: 0o700 });
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const privatePem = privateKey.export({ format: 'pem', type: 'pkcs8' });
  const publicSpki = publicKey.export({ format: 'der', type: 'spki' });
  const publicB64u = toBase64Url(publicSpki);

  fs.writeFileSync(PRIVATE_KEY_PATH, privatePem, { encoding: 'utf8', mode: 0o600 });
  fs.writeFileSync(PUBLIC_KEY_FILE_PATH, `${publicB64u}\n`, 'utf8');
  upsertEnvLocalVar('VITE_HERMES_LICENSE_PUBLIC_KEY', publicB64u);

  if (clubCode) {
    const clubHash = computeClubHash(clubCode);
    upsertEnvLocalVar('VITE_HERMES_CLUB_KEY_HASH', clubHash);
  }

  console.log('\n[HERMES · COHETEROS] Configuración inicial completada:\n');
  console.log(`  1. Clave PRIVADA (solo tú, excluida de builds): ${PRIVATE_KEY_PATH}`);
  console.log(`  2. Clave PÚBLICA (en .env.local):               ${publicB64u}`);
  if (clubCode) {
    console.log('  3. Hash de miembros COHETEROS guardado en .env.local (VITE_HERMES_CLUB_KEY_HASH).');
  } else {
    console.log('  3. Para activar la clave de miembros Coheteros, ejecuta: npm run license:club -- --code "TU_CLAVE"');
  }
  console.log('');
}

function runClub(args) {
  const code = typeof args.code === 'string' ? args.code.trim() : typeof args._[1] === 'string' ? args._[1].trim() : '';
  if (!code || code.length < 4) {
    console.error('[ERROR] Indica una clave de club válida: npm run license:club -- --code "TU_CLAVE"');
    process.exit(1);
  }
  const clubHash = computeClubHash(code);
  upsertEnvLocalVar('VITE_HERMES_CLUB_KEY_HASH', clubHash);
  console.log('\n[HERMES · COHETEROS] Clave de miembros registrada en .env.local:');
  console.log(`  VITE_HERMES_CLUB_KEY_HASH="${clubHash}"\n`);
  console.log('Los ejecutables compilados a partir de ahora aceptarán esa clave de miembros sin guardarla en claro en el código.\n');
}

function runIssue(args) {
  if (!fs.existsSync(PRIVATE_KEY_PATH)) {
    console.error('[ERROR] No se encontró owner-secrets/coheteros-license-private.pem.');
    console.error('Ejecuta primero: npm run license:init');
    process.exit(1);
  }

  const rawType = typeof args.type === 'string' ? args.type.trim().toLowerCase() : 'ind';
  const type = VALID_TYPES.has(rawType) ? rawType : null;
  if (!type) {
    console.error('[ERROR] --type debe ser uno de: uni (Universidad), emp (Empresa) o ind (Individual).');
    process.exit(1);
  }

  const name = typeof args.name === 'string' ? args.name.trim() : '';
  const org = typeof args.org === 'string' ? args.org.trim() : '';

  if (!name || name.length < 2 || name.length > 80) {
    console.error('[ERROR] Debes indicar --name "Nombre Apellidos" (2-80 caracteres).');
    process.exit(1);
  }
  if ((type === 'uni' || type === 'emp') && (!org || org.length < 2)) {
    console.error(`[ERROR] Para tipo "${type}" debes indicar --org "${type === 'uni' ? 'Universidad' : 'Empresa'}".`);
    process.exit(1);
  }
  if (org.length > 80) {
    console.error('[ERROR] --org no puede superar 80 caracteres.');
    process.exit(1);
  }

  const id = `COH-${type.toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const issuedAt = new Date().toISOString().slice(0, 10);
  const payloadObj = org
    ? { v: 1, t: type, id, n: name, o: org, i: issuedAt }
    : { v: 1, t: type, id, n: name, i: issuedAt };

  const payloadB64u = toBase64Url(Buffer.from(JSON.stringify(payloadObj), 'utf8'));
  const signingInput = Buffer.from(`${TOKEN_PREFIX}.${payloadB64u}`, 'utf8');

  const privatePem = fs.readFileSync(PRIVATE_KEY_PATH, 'utf8');
  const privateKey = crypto.createPrivateKey(privatePem);
  const signature = crypto.sign(null, signingInput, privateKey);
  const token = `${TOKEN_PREFIX}.${payloadB64u}.${toBase64Url(signature)}`;

  const envPub = readPublicKeyFromEnvLocal();
  if (!envPub) {
    console.error('[AVISO] No se encontró VITE_HERMES_LICENSE_PUBLIC_KEY en .env.local para auto-verificar.');
    process.exit(1);
  }
  const verifiedPayload = verifyTokenWithPublicKey(token, envPub);
  const holderLabel = verifiedPayload.o
    ? `${verifiedPayload.n} (${verifiedPayload.o})`
    : verifiedPayload.n;

  console.log('\n════════════════════════════════════════════════════════════════════');
  console.log(` HERMES · ${TYPE_LABELS[type].toUpperCase()} EMITIDA (100% OFFLINE)`);
  console.log('════════════════════════════════════════════════════════════════════');
  console.log(` Modalidad:  ${TYPE_LABELS[type]} (${verifiedPayload.t})`);
  console.log(` Titular:    ${holderLabel}`);
  console.log(` ID / Fecha: ${verifiedPayload.id} · ${verifiedPayload.i} · Duración: Ilimitada`);
  console.log(' Estado:     VERIFICADA OK con la clave pública de .env.local\n');
  console.log(' Clave personal para enviar al usuario:\n');
  console.log(token);
  console.log('\n── Texto sugerido para responder desde info@coheteros.com ───────────');
  console.log(
    `Hola ${verifiedPayload.n},\n\n` +
      `Adjunto tu ${TYPE_LABELS[type]} (duración ilimitada, verificación 100 % offline) para activar HERMES V2.1.0:\n\n` +
      `${token}\n\n` +
      `Al abrir la aplicación y pulsar START, introduce esta clave una única vez.\n\n` +
      `Un saludo,\nCOHETEROS (info@coheteros.com)`
  );
  console.log('════════════════════════════════════════════════════════════════════\n');
}

function runVerify(args) {
  const token = args.token || args._[1] || '';
  const pub = typeof args.pub === 'string' && args.pub.trim() ? args.pub.trim() : readPublicKeyFromEnvLocal();
  if (!token) {
    console.error('Uso: npm run license:verify -- "HERMES1...."');
    process.exit(1);
  }
  if (!pub) {
    console.error('[ERROR] Falta VITE_HERMES_LICENSE_PUBLIC_KEY en .env.local (o pasa --pub <clave_publica>).');
    process.exit(1);
  }
  try {
    const payload = verifyTokenWithPublicKey(token, pub);
    console.log('\n[OK] Licencia válida y auténtica:');
    console.log(`  Tipo:         ${TYPE_LABELS[payload.t || 'ind'] || payload.t}`);
    console.log(`  Titular:      ${payload.n}`);
    if (payload.o) console.log(`  Entidad:      ${payload.o}`);
    console.log(`  ID / Fecha:   ${payload.id} · ${payload.i}`);
    console.log('  Validez:      Ilimitada (100 % offline)\n');
  } catch (err) {
    console.error(`\n[INVÁLIDA] ${err.message}\n`);
    process.exit(1);
  }
}

const args = parseCliArgs(process.argv.slice(2));
const cmd = args._[0] || 'help';

if (cmd === 'init') runInit(args);
else if (cmd === 'club') runClub(args);
else if (cmd === 'issue') runIssue(args);
else if (cmd === 'verify') runVerify(args);
else {
  console.log(`
HERMES · COHETEROS Offline License Tool

Comandos:
  npm run license:init -- --club-code "CLAVE_MIEMBROS"
  npm run license:club -- --code "CLAVE_MIEMBROS"
  npm run license:issue -- --type uni --name "Nombre Apellidos" --org "Universidad"
  npm run license:issue -- --type emp --name "Nombre Apellidos" --org "Empresa"
  npm run license:issue -- --type ind --name "Nombre Apellidos" [--org "Club opcional"]
  npm run license:verify -- "HERMES1...."
`);
}
