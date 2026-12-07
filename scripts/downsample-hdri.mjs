import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { FloatType } from "three";
import { RGBELoader } from "three/examples/jsm/loaders/RGBELoader.js";

function floatToRgbe(r, g, b) {
  const maxVal = Math.max(r, g, b);
  if (maxVal < 1e-32) {
    return [0, 0, 0, 0];
  }
  const exp = Math.floor(Math.log2(maxVal)) + 1;
  const scale = Math.pow(2, -exp) * 256;
  return [
    Math.min(255, Math.max(0, Math.floor(r * scale))),
    Math.min(255, Math.max(0, Math.floor(g * scale))),
    Math.min(255, Math.max(0, Math.floor(b * scale))),
    Math.min(255, Math.max(0, exp + 128)),
  ];
}

function rleEncodeChannel(values) {
  const out = [];
  const n = values.length;
  let i = 0;

  while (i < n) {
    // Check for run of identical bytes (min length 4)
    let runLen = 1;
    while (i + runLen < n && runLen < 127 && values[i + runLen] === values[i]) {
      runLen += 1;
    }

    if (runLen >= 4) {
      out.push(128 + runLen, values[i]);
      i += runLen;
    } else {
      const start = i;
      let litLen = 0;
      while (i + litLen < n && litLen < 128) {
        let nextRun = 1;
        while (
          i + litLen + nextRun < n &&
          nextRun < 4 &&
          values[i + litLen + nextRun] === values[i + litLen]
        ) {
          nextRun += 1;
        }
        if (nextRun >= 4 && litLen > 0) {
          break;
        }
        litLen += 1;
      }
      out.push(litLen);
      for (let k = 0; k < litLen; k += 1) {
        out.push(values[start + k]);
      }
      i += litLen;
    }
  }

  return out;
}

function encodeRadianceHdr(floatRgba, width, height) {
  const header = Buffer.from(
    `#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`,
    "ascii",
  );

  const chunks = [header];
  const rLine = new Uint8Array(width);
  const gLine = new Uint8Array(width);
  const bLine = new Uint8Array(width);
  const eLine = new Uint8Array(width);

  // Three.js RGBELoader keeps Radiance -Y scanline order (top-to-bottom) in data.
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const idx = (y * width + x) * 4;
      const [r, g, b, e] = floatToRgbe(
        floatRgba[idx],
        floatRgba[idx + 1],
        floatRgba[idx + 2],
      );
      rLine[x] = r;
      gLine[x] = g;
      bLine[x] = b;
      eLine[x] = e;
    }

    const scanlineHeader = Buffer.from([
      2,
      2,
      (width >> 8) & 0xff,
      width & 0xff,
    ]);
    chunks.push(
      scanlineHeader,
      Buffer.from(rleEncodeChannel(rLine)),
      Buffer.from(rleEncodeChannel(gLine)),
      Buffer.from(rleEncodeChannel(bLine)),
      Buffer.from(rleEncodeChannel(eLine)),
    );
  }

  return Buffer.concat(chunks);
}

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcPath = join(rootDir, "public", "hdri", "studio_small_08_1k.hdr");
const dstPath = join(rootDir, "public", "hdri", "studio_small_08_512.hdr");

const loader = new RGBELoader();
loader.setDataType(FloatType);

const srcBuf = readFileSync(srcPath);
const srcArrayBuffer = srcBuf.buffer.slice(
  srcBuf.byteOffset,
  srcBuf.byteOffset + srcBuf.byteLength,
);
const parsed = loader.parse(srcArrayBuffer);
const { width, height, data } = parsed;

const dstW = width / 2;
const dstH = height / 2;
const downsampled = new Float32Array(dstW * dstH * 4);

for (let y = 0; y < dstH; y += 1) {
  for (let x = 0; x < dstW; x += 1) {
    let r = 0;
    let g = 0;
    let b = 0;
    for (let dy = 0; dy < 2; dy += 1) {
      for (let dx = 0; dx < 2; dx += 1) {
        const idx = ((y * 2 + dy) * width + (x * 2 + dx)) * 4;
        r += data[idx];
        g += data[idx + 1];
        b += data[idx + 2];
      }
    }
    const dstIdx = (y * dstW + x) * 4;
    downsampled[dstIdx] = r * 0.25;
    downsampled[dstIdx + 1] = g * 0.25;
    downsampled[dstIdx + 2] = b * 0.25;
    downsampled[dstIdx + 3] = 1;
  }
}

const outBuf = encodeRadianceHdr(downsampled, dstW, dstH);
writeFileSync(dstPath, outBuf);

// Verify round-trip parse with Three.js RGBELoader
const verifyBuf = readFileSync(dstPath);
const verifyParsed = loader.parse(
  verifyBuf.buffer.slice(
    verifyBuf.byteOffset,
    verifyBuf.byteOffset + verifyBuf.byteLength,
  ),
);

let srcTopLum = 0;
let srcBotLum = 0;
for (let y = 0; y < height; y += 1) {
  for (let x = 0; x < width; x += 1) {
    const i = (y * width + x) * 4;
    const lum = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    if (y < height / 2) srcTopLum += lum;
    else srcBotLum += lum;
  }
}

let dstTopLum = 0;
let dstBotLum = 0;
for (let y = 0; y < verifyParsed.height; y += 1) {
  for (let x = 0; x < verifyParsed.width; x += 1) {
    const i = (y * verifyParsed.width + x) * 4;
    const lum =
      0.2126 * verifyParsed.data[i] +
      0.7152 * verifyParsed.data[i + 1] +
      0.0722 * verifyParsed.data[i + 2];
    if (y < verifyParsed.height / 2) dstTopLum += lum;
    else dstBotLum += lum;
  }
}

console.log({
  srcSize: `${width}x${height}`,
  srcBytes: srcBuf.length,
  dstSize: `${verifyParsed.width}x${verifyParsed.height}`,
  dstBytes: outBuf.length,
  srcTopHalfLum: (srcTopLum / ((width * height) / 2)).toFixed(4),
  dstTopHalfLum: (dstTopLum / ((verifyParsed.width * verifyParsed.height) / 2)).toFixed(4),
  srcBotHalfLum: (srcBotLum / ((width * height) / 2)).toFixed(4),
  dstBotHalfLum: (dstBotLum / ((verifyParsed.width * verifyParsed.height) / 2)).toFixed(4),
});
