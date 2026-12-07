import { MATERIALS, PAINTS, WHEELS, WHEEL_SHEET_URL } from './vanta-data';

export interface ProcessedWheel {
  rimUrl: string;
  calUrl: string;
  thumbUrl: string;
}

export interface VantaAssets {
  sideUrls: string[];
  topUrls: string[];
  interiorUrls: string[];
  swatchUrls: string[];
  wheels: ProcessedWheel[];
  revokeAll: () => void;
}

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    img.onload = async () => {
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
        }
      } catch {
        // Ignore decode rejection if already decoded
      }
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
    img.src = url;
  });
}

function canvasToBlobUrl(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<string> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas toBlob returned null'));
          return;
        }
        resolve(URL.createObjectURL(blob));
      },
      type,
      quality
    );
  });
}

async function decodeUrl(url: string): Promise<void> {
  try {
    const img = new Image();
    img.src = url;
    if (typeof img.decode === 'function') {
      await img.decode();
    }
  } catch {
    // Non-fatal
  }
}

async function processSideImage(url: string, blobUrls: string[]): Promise<string> {
  try {
    const img = await loadImage(url);
    const w = img.naturalWidth || 3840;
    const h = img.naturalHeight || 2160;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return url;
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;

    // Lookup table: round((v - 10) * 255 / 245), clamped 0..255
    const lut = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) {
      lut[v] = clamp(Math.round(((v - 10) * 255) / 245), 0, 255);
    }

    for (let i = 0; i < data.length; i += 4) {
      data[i] = lut[data[i]];
      data[i + 1] = lut[data[i + 1]];
      data[i + 2] = lut[data[i + 2]];
    }
    ctx.putImageData(imgData, 0, 0);

    const blobUrl = await canvasToBlobUrl(canvas, 'image/jpeg', 0.92);
    blobUrls.push(blobUrl);
    await decodeUrl(blobUrl);
    return blobUrl;
  } catch {
    return url;
  }
}

async function processWheelSheet(blobUrls: string[]): Promise<ProcessedWheel[]> {
  const img = await loadImage(WHEEL_SHEET_URL);
  const scale = (img.naturalWidth || 2688) / 2688;

  // Draw sheet once onto an offscreen canvas for pixel access
  const sheetCanvas = document.createElement('canvas');
  sheetCanvas.width = img.naturalWidth || 2688;
  sheetCanvas.height = img.naturalHeight || 1152;
  const sCtx = sheetCanvas.getContext('2d');
  if (!sCtx) throw new Error('2D context unavailable');
  sCtx.drawImage(img, 0, 0);

  const results: ProcessedWheel[] = [];

  for (const wheel of WHEELS) {
    const cx = Math.round(wheel.hubX * scale);
    const cy = Math.round(wheel.hubY * scale);

    // 1) 680x680 crop for rim & caliper layers
    const cropSize = 680;
    const half = 340;
    const cropCanvas = document.createElement('canvas');
    cropCanvas.width = cropSize;
    cropCanvas.height = cropSize;
    const cCtx = cropCanvas.getContext('2d')!;
    cCtx.drawImage(
      sheetCanvas,
      cx - half * scale,
      cy - half * scale,
      cropSize * scale,
      cropSize * scale,
      0,
      0,
      cropSize,
      cropSize
    );

    const srcData = cCtx.getImageData(0, 0, cropSize, cropSize).data;
    const pixelCount = cropSize * cropSize;
    const rawRed = new Float32Array(pixelCount);

    for (let i = 0; i < pixelCount; i++) {
      const idx = i * 4;
      const r = srcData[idx];
      const g = srcData[idx + 1];
      const b = srcData[idx + 2];
      rawRed[i] = clamp((r - 1.5 * Math.max(g, b) - 25) / 40, 0, 1);
    }

    // 7x7 max filter weighted by 1 - 0.12 * max(|dx|, |dy|)
    const grownRed = new Float32Array(pixelCount);
    for (let y = 0; y < cropSize; y++) {
      const yMin = Math.max(0, y - 3);
      const yMax = Math.min(cropSize - 1, y + 3);
      for (let x = 0; x < cropSize; x++) {
        const xMin = Math.max(0, x - 3);
        const xMax = Math.min(cropSize - 1, x + 3);
        let best = 0;
        for (let ny = yMin; ny <= yMax; ny++) {
          const ady = Math.abs(ny - y);
          const rowOff = ny * cropSize;
          for (let nx = xMin; nx <= xMax; nx++) {
            const adx = Math.abs(nx - x);
            const w = 1 - 0.12 * Math.max(adx, ady);
            const val = rawRed[rowOff + nx] * w;
            if (val > best) best = val;
          }
        }
        grownRed[y * cropSize + x] = best;
      }
    }

    const rimCanvas = document.createElement('canvas');
    rimCanvas.width = cropSize;
    rimCanvas.height = cropSize;
    const rimCtx = rimCanvas.getContext('2d')!;
    const rimImg = rimCtx.createImageData(cropSize, cropSize);
    const rimData = rimImg.data;

    const calCanvas = document.createElement('canvas');
    calCanvas.width = cropSize;
    calCanvas.height = cropSize;
    const calCtx = calCanvas.getContext('2d')!;
    const calImg = calCtx.createImageData(cropSize, cropSize);
    const calData = calImg.data;

    for (let y = 0; y < cropSize; y++) {
      const dy = y - half;
      for (let x = 0; x < cropSize; x++) {
        const dx = x - half;
        const dist = Math.hypot(dx, dy);
        const roundAlpha = clamp((330 - dist) / 6, 0, 1);
        const p = y * cropSize + x;
        const idx = p * 4;
        const red = grownRed[p];

        const r = srcData[idx];
        const g = srcData[idx + 1];
        const b = srcData[idx + 2];

        // Rotating rim: blend toward dark disc grey rgb(34, 33, 34)
        rimData[idx] = Math.round(r + (34 - r) * red);
        rimData[idx + 1] = Math.round(g + (33 - g) * red);
        rimData[idx + 2] = Math.round(b + (34 - b) * red);
        rimData[idx + 3] = Math.round(roundAlpha * 255);

        // Static caliper: original pixels with alpha = roundAlpha * grownRed
        calData[idx] = r;
        calData[idx + 1] = g;
        calData[idx + 2] = b;
        calData[idx + 3] = Math.round(roundAlpha * red * 255);
      }
    }

    rimCtx.putImageData(rimImg, 0, 0);
    calCtx.putImageData(calImg, 0, 0);

    // 2) 780x780 crop -> round alpha -> scale to 300x300 thumbnail
    const thumbCrop = 780;
    const thumbHalf = 390;
    const tcCanvas = document.createElement('canvas');
    tcCanvas.width = thumbCrop;
    tcCanvas.height = thumbCrop;
    const tcCtx = tcCanvas.getContext('2d')!;
    tcCtx.drawImage(
      sheetCanvas,
      cx - thumbHalf * scale,
      cy - thumbHalf * scale,
      thumbCrop * scale,
      thumbCrop * scale,
      0,
      0,
      thumbCrop,
      thumbCrop
    );
    const tcImg = tcCtx.getImageData(0, 0, thumbCrop, thumbCrop);
    const tcData = tcImg.data;
    for (let y = 0; y < thumbCrop; y++) {
      const dy = y - thumbHalf;
      for (let x = 0; x < thumbCrop; x++) {
        const dx = x - thumbHalf;
        const dist = Math.hypot(dx, dy);
        const a = clamp((382 - dist) / 4, 0, 1);
        const idx = (y * thumbCrop + x) * 4;
        tcData[idx + 3] = Math.round(tcData[idx + 3] * a);
      }
    }
    tcCtx.putImageData(tcImg, 0, 0);

    const thumbOut = document.createElement('canvas');
    thumbOut.width = 300;
    thumbOut.height = 300;
    const toCtx = thumbOut.getContext('2d')!;
    toCtx.imageSmoothingEnabled = true;
    toCtx.imageSmoothingQuality = 'high';
    toCtx.drawImage(tcCanvas, 0, 0, 300, 300);

    const [rimUrl, calUrl, thumbUrl] = await Promise.all([
      canvasToBlobUrl(rimCanvas, 'image/webp', 0.9),
      canvasToBlobUrl(calCanvas, 'image/webp', 0.9),
      canvasToBlobUrl(thumbOut, 'image/webp', 0.9),
    ]);

    blobUrls.push(rimUrl, calUrl, thumbUrl);
    await Promise.all([decodeUrl(rimUrl), decodeUrl(calUrl), decodeUrl(thumbUrl)]);
    results.push({ rimUrl, calUrl, thumbUrl });
  }

  return results;
}

async function processInteriorAndSwatch(
  url: string,
  blobUrls: string[]
): Promise<{ interiorUrl: string; swatchUrl: string }> {
  try {
    const img = await loadImage(url);
    const s = (img.naturalWidth || 2688) / 2688;
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return { interiorUrl: url, swatchUrl: url };
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 380 * s, 560 * s, 700 * s, 700 * s, 0, 0, 240, 240);
    const swatchUrl = await canvasToBlobUrl(canvas, 'image/webp', 0.9);
    blobUrls.push(swatchUrl);
    await decodeUrl(swatchUrl);
    return { interiorUrl: url, swatchUrl };
  } catch {
    return { interiorUrl: url, swatchUrl: url };
  }
}

export async function buildVantaAssets(): Promise<VantaAssets> {
  const blobUrls: string[] = [];

  const sidePromise = Promise.all(PAINTS.map((p) => processSideImage(p.sideUrl, blobUrls)));
  const topPromise = Promise.all(
    PAINTS.map(async (p) => {
      try {
        await loadImage(p.topUrl);
      } catch {
        // Non-fatal
      }
      return p.topUrl;
    })
  );
  const wheelPromise = processWheelSheet(blobUrls);
  const interiorPromise = Promise.all(
    MATERIALS.map((m) => processInteriorAndSwatch(m.url, blobUrls))
  );

  const [sideUrls, topUrls, wheels, interiorPairs] = await Promise.all([
    sidePromise,
    topPromise,
    wheelPromise,
    interiorPromise,
    document.fonts ? document.fonts.ready.catch(() => undefined) : Promise.resolve(),
  ]);

  return {
    sideUrls,
    topUrls,
    interiorUrls: interiorPairs.map((p) => p.interiorUrl),
    swatchUrls: interiorPairs.map((p) => p.swatchUrl),
    wheels,
    revokeAll: () => {
      for (const u of blobUrls) {
        URL.revokeObjectURL(u);
      }
    },
  };
}
