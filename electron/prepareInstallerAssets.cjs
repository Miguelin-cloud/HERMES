/**
 * @file HERMES V2.1.0 — High Efficiency Rocket Motor Emulation System
 * @author Miguel Tejera Lesmes (COHETEROS)
 * @copyright Copyright (c) 2026 Miguel Tejera Lesmes. All rights reserved.
 * @updated 2026-12-02
 * @license Proprietary — Academic & Experimental Use Only (info@coheteros.com)
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT_DIR = path.resolve(__dirname, '..');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const HEADER_PATH = path.join(BUILD_DIR, 'installerHeader.bmp');
const SIDEBAR_PATH = path.join(BUILD_DIR, 'installerSidebar.bmp');
const LOGO_COHETEROS_PATH = path.join(ROOT_DIR, 'src', 'assets', 'coheteros_logo.png');

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodePng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error(`Invalid PNG signature: ${filePath}`);
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) break;

    if (type === 'IHDR') {
      width = buf.readUInt32BE(dataStart);
      height = buf.readUInt32BE(dataStart + 4);
      bitDepth = buf[dataStart + 8];
      colorType = buf[dataStart + 9];
      interlace = buf[dataStart + 12];
    } else if (type === 'IDAT') {
      idatChunks.push(buf.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (bitDepth !== 8 || interlace !== 0) {
    throw new Error(`Unsupported PNG format (bitDepth=${bitDepth}, interlace=${interlace}) in ${filePath}`);
  }

  const channelsMap = { 0: 1, 2: 3, 4: 2, 6: 4 };
  const channels = channelsMap[colorType];
  if (!channels) {
    throw new Error(`Unsupported PNG colorType=${colorType} in ${filePath}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const stride = width * channels;
  const pixels = new Uint8Array(width * height * 4);
  const prevRow = new Uint8Array(stride);
  const curRow = new Uint8Array(stride);

  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filterType = raw[pos++];
    for (let x = 0; x < stride; x++) {
      const val = raw[pos++];
      const a = x >= channels ? curRow[x - channels] : 0;
      const b = prevRow[x];
      const c = x >= channels ? prevRow[x - channels] : 0;
      let recon = val;
      if (filterType === 1) recon = (val + a) & 0xff;
      else if (filterType === 2) recon = (val + b) & 0xff;
      else if (filterType === 3) recon = (val + ((a + b) >> 1)) & 0xff;
      else if (filterType === 4) recon = (val + paethPredictor(a, b, c)) & 0xff;
      curRow[x] = recon;
    }

    for (let x = 0; x < width; x++) {
      const srcIdx = x * channels;
      const dstIdx = (y * width + x) * 4;
      if (channels === 4) {
        pixels[dstIdx] = curRow[srcIdx];
        pixels[dstIdx + 1] = curRow[srcIdx + 1];
        pixels[dstIdx + 2] = curRow[srcIdx + 2];
        pixels[dstIdx + 3] = curRow[srcIdx + 3];
      } else if (channels === 3) {
        pixels[dstIdx] = curRow[srcIdx];
        pixels[dstIdx + 1] = curRow[srcIdx + 1];
        pixels[dstIdx + 2] = curRow[srcIdx + 2];
        pixels[dstIdx + 3] = 255;
      } else if (channels === 2) {
        pixels[dstIdx] = curRow[srcIdx];
        pixels[dstIdx + 1] = curRow[srcIdx];
        pixels[dstIdx + 2] = curRow[srcIdx];
        pixels[dstIdx + 3] = curRow[srcIdx + 1];
      } else {
        pixels[dstIdx] = curRow[srcIdx];
        pixels[dstIdx + 1] = curRow[srcIdx];
        pixels[dstIdx + 2] = curRow[srcIdx];
        pixels[dstIdx + 3] = 255;
      }
    }
    prevRow.set(curRow);
  }

  return { width, height, pixels };
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function writePng24(filePath, canvas) {
  const { width, height, data } = canvas;
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 3 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0; // filter none
    const srcStart = y * width * 3;
    Buffer.from(data.subarray(srcStart, srcStart + width * 3)).copy(raw, rowStart + 1);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  const png = Buffer.concat([
    PNG_SIG,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressed),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, png);
}

function createCanvas(width, height, fillFn) {
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const [r, g, b] = fillFn(x, y, width, height);
      const idx = (y * width + x) * 3;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
    }
  }
  return { width, height, data };
}

function blendPixel(canvas, x, y, r, g, b, alpha01) {
  if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height || alpha01 <= 0) return;
  const idx = (y * canvas.width + x) * 3;
  const inv = 1 - alpha01;
  canvas.data[idx] = Math.round(canvas.data[idx] * inv + r * alpha01);
  canvas.data[idx + 1] = Math.round(canvas.data[idx + 1] * inv + g * alpha01);
  canvas.data[idx + 2] = Math.round(canvas.data[idx + 2] * inv + b * alpha01);
}

function drawRect(canvas, rx, ry, rw, rh, color, alpha01 = 1) {
  const x0 = Math.max(0, Math.floor(rx));
  const y0 = Math.max(0, Math.floor(ry));
  const x1 = Math.min(canvas.width - 1, Math.floor(rx + rw - 1));
  const y1 = Math.min(canvas.height - 1, Math.floor(ry + rh - 1));
  const [cr, cg, cb] = color;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      blendPixel(canvas, x, y, cr, cg, cb, alpha01);
    }
  }
}

/**
 * Draws a monochrome/cutout logo cleanly using area supersampling.
 * When `tintColor` is provided (e.g. crisp white on dark slate), dark foreground strokes
 * take `tintColor` while bright cutout gaps remain transparent so the background shows through.
 */
function drawLogoResampled(canvas, img, dx, dy, dw, dh, tintColor = null) {
  const scaleX = img.width / dw;
  const scaleY = img.height / dh;

  for (let ty = 0; ty < dh; ty++) {
    const sy0 = Math.floor(ty * scaleY);
    const sy1 = Math.min(img.height, Math.max(sy0 + 1, Math.ceil((ty + 1) * scaleY)));
    for (let tx = 0; tx < dw; tx++) {
      const sx0 = Math.floor(tx * scaleX);
      const sx1 = Math.min(img.width, Math.max(sx0 + 1, Math.ceil((tx + 1) * scaleX)));

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;
      let sumFg = 0;
      let count = 0;

      for (let sy = sy0; sy < sy1; sy++) {
        for (let sx = sx0; sx < sx1; sx++) {
          const i = (sy * img.width + sx) * 4;
          const r = img.pixels[i];
          const g = img.pixels[i + 1];
          const b = img.pixels[i + 2];
          const a = img.pixels[i + 3] / 255;

          if (tintColor) {
            const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
            const fg = a * Math.max(0, Math.min(1, (0.65 - lum) / 0.65));
            sumFg += fg;
          } else {
            sumR += r * a;
            sumG += g * a;
            sumB += b * a;
            sumA += a;
          }
          count++;
        }
      }

      if (tintColor) {
        const avgFg = count > 0 ? sumFg / count : 0;
        if (avgFg > 0.01) {
          blendPixel(canvas, dx + tx, dy + ty, tintColor[0], tintColor[1], tintColor[2], avgFg);
        }
      } else if (count > 0 && sumA > 0) {
        const avgA = sumA / count;
        const r = Math.min(255, Math.round(sumR / sumA));
        const g = Math.min(255, Math.round(sumG / sumA));
        const b = Math.min(255, Math.round(sumB / sumA));
        blendPixel(canvas, dx + tx, dy + ty, r, g, b, avgA);
      }
    }
  }
}

function writeBmp24(filePath, canvas) {
  const { width, height, data } = canvas;
  const rowBytes = width * 3;
  const paddedRowBytes = (rowBytes + 3) & ~3;
  const pixelDataSize = paddedRowBytes * height;
  const headerSize = 54;
  const fileSize = headerSize + pixelDataSize;
  const out = Buffer.alloc(fileSize);

  out.write('BM', 0, 'ascii');
  out.writeUInt32LE(fileSize, 2);
  out.writeUInt32LE(0, 6);
  out.writeUInt32LE(headerSize, 10);

  out.writeUInt32LE(40, 14);
  out.writeInt32LE(width, 18);
  out.writeInt32LE(height, 22);
  out.writeUInt16LE(1, 26);
  out.writeUInt16LE(24, 28);
  out.writeUInt32LE(0, 30);
  out.writeUInt32LE(pixelDataSize, 34);
  out.writeInt32LE(2835, 38);
  out.writeInt32LE(2835, 42);
  out.writeUInt32LE(0, 46);
  out.writeUInt32LE(0, 50);

  for (let y = 0; y < height; y++) {
    const srcRow = height - 1 - y;
    const dstRowOffset = headerSize + y * paddedRowBytes;
    for (let x = 0; x < width; x++) {
      const srcIdx = (srcRow * width + x) * 3;
      const dstIdx = dstRowOffset + x * 3;
      out[dstIdx] = data[srcIdx + 2];
      out[dstIdx + 1] = data[srcIdx + 1];
      out[dstIdx + 2] = data[srcIdx];
    }
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, out);
}

/**
 * NSIS Top-Right Header (150 x 57 px):
 * Pure white background seamlessly integrating into the Windows installer top band,
 * showcasing ONLY the official COHETEROS emblem and wordmark with generous margins.
 */
function buildHeaderBmp(coheterosImg) {
  const width = 150;
  const height = 57;
  const canvas = createCanvas(width, height, () => [255, 255, 255]);

  if (coheterosImg) {
    const targetH = 41;
    const targetW = Math.round((coheterosImg.width / coheterosImg.height) * targetH);
    const dx = width - targetW - 14;
    const dy = Math.round((height - targetH) / 2);
    // Render crisp dark slate ink (#0F172A) on white header without residual white halo
    drawLogoResampled(canvas, coheterosImg, dx, dy, targetW, targetH, [15, 23, 42]);
  }

  writeBmp24(HEADER_PATH, canvas);
}

/**
 * NSIS Welcome / Finish Sidebar (164 x 314 px):
 * Pure solid black background with ONLY the crisp pure-white COHETEROS logo centered.
 */
function buildSidebarBmp(coheterosImg) {
  const width = 164;
  const height = 314;
  const canvas = createCanvas(width, height, () => [0, 0, 0]);

  if (coheterosImg) {
    const logoW = 132;
    const logoH = Math.round((coheterosImg.height / coheterosImg.width) * logoW);
    const lx = Math.round((width - logoW) / 2);
    const ly = Math.round((height - logoH) / 2);

    // Crisp pure-white COHETEROS insignia directly on pure black
    drawLogoResampled(canvas, coheterosImg, lx, ly, logoW, logoH, [255, 255, 255]);
  }

  writeBmp24(SIDEBAR_PATH, canvas);
}

function isValidBmp(filePath) {
  try {
    const stat = fs.statSync(filePath);
    if (stat.size < 1024) return false;
    const fd = fs.openSync(filePath, 'r');
    const sig = Buffer.alloc(2);
    fs.readSync(fd, sig, 0, 2, 0);
    fs.closeSync(fd);
    return sig.toString('ascii') === 'BM';
  } catch {
    return false;
  }
}

function ensureInstallerAssets({ force = false } = {}) {
  const needsHeader = force || !isValidBmp(HEADER_PATH);
  const needsSidebar = force || !isValidBmp(SIDEBAR_PATH);
  if (!needsHeader && !needsSidebar) {
    return false;
  }

  const coheterosImg = fs.existsSync(LOGO_COHETEROS_PATH) ? decodePng(LOGO_COHETEROS_PATH) : null;

  if (needsHeader) buildHeaderBmp(coheterosImg);
  if (needsSidebar) buildSidebarBmp(coheterosImg);
  return true;
}

function checkEnvLicenseWarning() {
  const envLocalPath = path.join(ROOT_DIR, '.env.local');
  const hasEnvVars =
    Boolean(process.env.VITE_HERMES_LICENSE_PUBLIC_KEY) ||
    Boolean(process.env.VITE_HERMES_CLUB_KEY_HASH);
  if (hasEnvVars) return;

  let fileHasKeys = false;
  if (fs.existsSync(envLocalPath)) {
    try {
      const content = fs.readFileSync(envLocalPath, 'utf8');
      const hasPub = /^VITE_HERMES_LICENSE_PUBLIC_KEY=[A-Za-z0-9_-]{40,}/m.test(content);
      const hasClub = /^VITE_HERMES_CLUB_KEY_HASH=[a-fA-F0-9]{64}/m.test(content);
      fileHasKeys = hasPub || hasClub;
    } catch {
      fileHasKeys = false;
    }
  }

  if (!fileHasKeys) {
    console.log(
      '[HERMES] Verificación de licencia de miembros COHETEROS activa por defecto para escritorio.\n' +
        '  (Opcional para emitir licencias nominales en el futuro: npm run license:init)'
    );
  }
}

if (require.main === module) {
  const force = process.argv.includes('--force');
  const generated = ensureInstallerAssets({ force });
  console.log(
    generated
      ? '[HERMES] Generated COHETEROS NSIS installer BMP & PNG preview assets.'
      : '[HERMES] NSIS installer BMP assets already present.'
  );
  checkEnvLicenseWarning();
}

module.exports = { ensureInstallerAssets };
