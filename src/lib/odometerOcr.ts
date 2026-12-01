import { createWorker } from "tesseract.js";

export interface CropRect {
  /** Normalized 0..1 coordinates relative to image dimensions */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface OdometerScanResult {
  mileage: number | null;
  confidence: number;
  method: string;
  candidates: { value: number; confidence: number; source: string }[];
  detectedCrop: CropRect;
  croppedPreviewUrl: string;
}

const SPEEDOMETER_VALUES = new Set([
  20, 40, 60, 80, 90, 100, 110, 120, 130, 140, 160, 180, 200, 220, 240, 260, 280, 300,
]);

function isLikelyYear(num: number): boolean {
  return num >= 1990 && num <= 2035;
}

/**
 * Automatically locates the full bright rectangular LCD odometer display on a dark instrument cluster
 * (leaving inner line isolation to the horizontal projection analyzer below).
 */
export function detectLcdOdometerRegion(img: HTMLImageElement): CropRect {
  const probeW = 360;
  const scale = probeW / Math.max(1, img.naturalWidth);
  const probeH = Math.max(40, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = probeW;
  canvas.height = probeH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { x: 0.25, y: 0.35, w: 0.5, h: 0.25 };

  ctx.drawImage(img, 0, 0, probeW, probeH);
  const data = ctx.getImageData(0, 0, probeW, probeH).data;

  const isBright = new Uint8Array(probeW * probeH);
  for (let y = 0; y < probeH; y++) {
    for (let x = 0; x < probeW; x++) {
      const idx = (y * probeW + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const isRedWarning = r > 150 && g < 70 && b < 70;
      if (lum > 105 && !isRedWarning) {
        isBright[y * probeW + x] = 1;
      }
    }
  }

  const visited = new Uint8Array(probeW * probeH);
  let bestBlob: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    area: number;
    score: number;
  } | null = null;

  const queueX = new Int32Array(probeW * probeH);
  const queueY = new Int32Array(probeW * probeH);

  for (let y = Math.floor(probeH * 0.08); y < Math.floor(probeH * 0.9); y++) {
    for (let x = Math.floor(probeW * 0.08); x < Math.floor(probeW * 0.92); x++) {
      const p = y * probeW + x;
      if (!isBright[p] || visited[p]) continue;

      let head = 0;
      let tail = 0;
      queueX[tail] = x;
      queueY[tail] = y;
      tail++;
      visited[p] = 1;

      let minX = x,
        maxX = x,
        minY = y,
        maxY = y,
        count = 0;

      while (head < tail) {
        const cx = queueX[head];
        const cy = queueY[head];
        head++;
        count++;
        if (cx < minX) minX = cx;
        if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;

        const neighbors = [
          [cx + 1, cy],
          [cx - 1, cy],
          [cx, cy + 1],
          [cx, cy - 1],
        ];
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || nx >= probeW || ny < 0 || ny >= probeH) continue;
          const np = ny * probeW + nx;
          if (isBright[np] && !visited[np]) {
            visited[np] = 1;
            queueX[tail] = nx;
            queueY[tail] = ny;
            tail++;
          }
        }
      }

      const bw = maxX - minX + 1;
      const bh = maxY - minY + 1;
      const aspect = bw / Math.max(1, bh);
      const fillRatio = count / Math.max(1, bw * bh);
      const centerX = (minX + maxX) / 2 / probeW;
      const centerY = (minY + maxY) / 2 / probeH;

      if (
        bw >= probeW * 0.14 &&
        bw <= probeW * 0.78 &&
        bh >= probeH * 0.08 &&
        bh <= probeH * 0.48 &&
        aspect >= 1.35 &&
        aspect <= 6.5 &&
        fillRatio >= 0.42
      ) {
        const distFromCenter = Math.hypot(centerX - 0.5, centerY - 0.5);
        const score = fillRatio * 50 + (1 - distFromCenter) * 40 + (bw / probeW) * 20;
        if (!bestBlob || score > bestBlob.score) {
          bestBlob = { minX, maxX, minY, maxY, area: count, score };
        }
      }
    }
  }

  if (bestBlob) {
    const bw = bestBlob.maxX - bestBlob.minX;
    const bh = bestBlob.maxY - bestBlob.minY;
    // Slight inward inset (2%) to cleanly remove the dark plastic bezel without clipping the first digit!
    return {
      x: Math.max(0, (bestBlob.minX + bw * 0.015) / probeW),
      y: Math.max(0, (bestBlob.minY + bh * 0.03) / probeH),
      w: Math.min(1, (bw * 0.97) / probeW),
      h: Math.min(1, (bh * 0.94) / probeH),
    };
  }

  return { x: 0.22, y: 0.34, w: 0.56, h: 0.28 };
}

/**
 * Uses horizontal & vertical dark-pixel projection inside the LCD box to automatically
 * strip small labels like "total" / "ODO" / "km" above or below the main digits,
 * keeping ONLY the tallest digit row with full width (never clipping the first digit!).
 */
function isolateMainDigitBand(
  img: HTMLImageElement,
  crop: CropRect
): {
  canvas: HTMLCanvasElement;
  bgColor: [number, number, number];
  threshold: number;
  isDarkBackground: boolean;
} {
  const sx = Math.max(0, Math.round(crop.x * img.naturalWidth));
  const sy = Math.max(0, Math.round(crop.y * img.naturalHeight));
  const sw = Math.max(24, Math.round(crop.w * img.naturalWidth));
  const sh = Math.max(20, Math.round(crop.h * img.naturalHeight));

  // Work at clean 2x resolution for crisp band detection
  const workW = Math.max(240, Math.min(480, sw * 2));
  const workH = Math.max(70, Math.round((sh / sw) * workW));

  const workCanvas = document.createElement("canvas");
  workCanvas.width = workW;
  workCanvas.height = workH;
  const wctx = workCanvas.getContext("2d")!;
  wctx.drawImage(img, sx, sy, sw, sh, 0, 0, workW, workH);

  const imgData = wctx.getImageData(0, 0, workW, workH);
  const px = imgData.data;

  // Compute luminance distribution to distinguish light-LCD vs dark-digital display
  const lums: number[] = [];
  for (let i = 0; i < px.length; i += 16) {
    lums.push(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
  }
  lums.sort((a, b) => a - b);
  const p20 = lums[Math.floor(lums.length * 0.2)] || 50;
  const p50 = lums[Math.floor(lums.length * 0.5)] || 140;
  const p80 = lums[Math.floor(lums.length * 0.8)] || 190;
  const isDarkBackground = p50 < 95;
  const threshold = (p80 + p20) * 0.5;

  // Estimate background RGB (bright pixels for light LCD, dark pixels for dark screen)
  let sumR = 0,
    sumG = 0,
    sumB = 0,
    cnt = 0;
  for (let i = 0; i < px.length; i += 16) {
    const lum = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    if ((!isDarkBackground && lum >= p80 - 10) || (isDarkBackground && lum <= p20 + 10)) {
      sumR += px[i];
      sumG += px[i + 1];
      sumB += px[i + 2];
      cnt++;
    }
  }
  const bgColor: [number, number, number] = cnt
    ? [Math.round(sumR / cnt), Math.round(sumG / cnt), Math.round(sumB / cnt)]
    : isDarkBackground
    ? [15, 20, 28]
    : [196, 190, 160];

  // Horizontal projection: count foreground (ink) pixels in each row
  // Ignore 3% edge columns to avoid bezel shadows affecting row emptiness
  const xMargin = Math.max(2, Math.floor(workW * 0.02));
  const rowInk = new Int32Array(workH);
  for (let y = 0; y < workH; y++) {
    let ink = 0;
    for (let x = xMargin; x < workW - xMargin; x++) {
      const idx = (y * workW + x) * 4;
      const lum = 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
      const isInk = isDarkBackground ? lum > threshold + 12 : lum < threshold - 12;
      if (isInk) ink++;
    }
    rowInk[y] = ink;
  }

  // Find contiguous horizontal text bands (e.g. "total" band vs "264659" main digits band)
  const minRowInk = Math.max(3, Math.floor((workW - 2 * xMargin) * 0.025));
  const bands: { y0: number; y1: number; height: number; inkSum: number }[] = [];
  let inBand = false;
  let yStart = 0;
  let inkSum = 0;

  for (let y = 0; y < workH; y++) {
    if (rowInk[y] >= minRowInk) {
      if (!inBand) {
        inBand = true;
        yStart = y;
        inkSum = 0;
      }
      inkSum += rowInk[y];
    } else if (inBand) {
      bands.push({ y0: yStart, y1: y - 1, height: y - yStart, inkSum });
      inBand = false;
    }
  }
  if (inBand) {
    bands.push({ y0: yStart, y1: workH - 1, height: workH - yStart, inkSum });
  }

  // Pick the tallest horizontal band (the main large odometer digits, automatically excluding "total" / "ODO")
  let bestY0 = 0;
  let bestY1 = workH - 1;
  const meaningfulBands = bands.filter((b) => b.height >= workH * 0.18);
  if (meaningfulBands.length > 0) {
    meaningfulBands.sort((a, b) => b.height * 2 + b.inkSum * 0.01 - (a.height * 2 + a.inkSum * 0.01));
    const main = meaningfulBands[0];
    bestY0 = Math.max(0, main.y0 - 3);
    bestY1 = Math.min(workH - 1, main.y1 + 3);
  }

  // Vertical projection inside the main band to preserve every single digit (including first '2'!)
  const bandH = Math.max(12, bestY1 - bestY0 + 1);
  let bestX0 = 0;
  let bestX1 = workW - 1;
  const colInk = new Int32Array(workW);
  for (let x = 0; x < workW; x++) {
    let ink = 0;
    for (let y = bestY0; y <= bestY1; y++) {
      const idx = (y * workW + x) * 4;
      const lum = 0.299 * px[idx] + 0.587 * px[idx + 1] + 0.114 * px[idx + 2];
      const isInk = isDarkBackground ? lum > threshold + 12 : lum < threshold - 12;
      if (isInk) ink++;
    }
    colInk[x] = ink;
  }

  const minColInk = Math.max(2, Math.floor(bandH * 0.06));
  // Skip thin dark bezel edge if it's touching x=0 with full height (>85% solid vertical line)
  let scanLeft = 0;
  while (scanLeft < workW * 0.08 && colInk[scanLeft] > bandH * 0.88) scanLeft++;
  let scanRight = workW - 1;
  while (scanRight > workW * 0.92 && colInk[scanRight] > bandH * 0.88) scanRight--;

  for (let x = scanLeft; x <= scanRight; x++) {
    if (colInk[x] >= minColInk) {
      bestX0 = Math.max(scanLeft, x - 4);
      break;
    }
  }
  for (let x = scanRight; x >= scanLeft; x--) {
    if (colInk[x] >= minColInk) {
      bestX1 = Math.min(scanRight, x + 4);
      break;
    }
  }

  const outW = Math.max(40, bestX1 - bestX0 + 1);
  const outH = Math.max(20, bestY1 - bestY0 + 1);

  const isolated = document.createElement("canvas");
  isolated.width = outW;
  isolated.height = outH;
  const ictx = isolated.getContext("2d")!;
  ictx.drawImage(workCanvas, bestX0, bestY0, outW, outH, 0, 0, outW, outH);

  return { canvas: isolated, bgColor, threshold, isDarkBackground };
}

/**
 * Builds padded OCR variants from the isolated main digit band.
 * Includes a 3x3 morphological dilation variant to bridge tiny gaps in 7-segment LCD digits!
 */
function buildOcrVariantCanvas(
  isolated: HTMLCanvasElement,
  bgColor: [number, number, number],
  threshold: number,
  isDarkBackground: boolean,
  mode: "lcd_clean" | "lcd_dilated" | "high_contrast"
): HTMLCanvasElement {
  const targetH = 88;
  const targetW = Math.max(100, Math.round((isolated.width / isolated.height) * targetH));
  const padX = 64;
  const padY = 44;

  const scaled = document.createElement("canvas");
  scaled.width = targetW;
  scaled.height = targetH;
  const sctx = scaled.getContext("2d")!;
  sctx.drawImage(isolated, 0, 0, targetW, targetH);

  const out = document.createElement("canvas");
  out.width = targetW + padX * 2;
  out.height = targetH + padY * 2;
  const ctx = out.getContext("2d")!;

  if (mode === "lcd_clean") {
    ctx.fillStyle = `rgb(${bgColor[0]},${bgColor[1]},${bgColor[2]})`;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(scaled, padX, padY);
    return out;
  }

  // Binary black-digits-on-white-background image
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, out.width, out.height);
  const imgData = sctx.getImageData(0, 0, targetW, targetH);
  const px = imgData.data;

  const bin = new Uint8Array(targetW * targetH);
  for (let i = 0; i < targetW * targetH; i++) {
    const lum = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
    const isInk = isDarkBackground ? lum > threshold : lum < threshold;
    bin[i] = isInk ? 1 : 0;
  }

  let finalBin = bin;
  if (mode === "lcd_dilated") {
    // 1-pixel morphological dilation connects hairline gaps between 7-segment LCD bars!
    const dilated = new Uint8Array(targetW * targetH);
    for (let y = 1; y < targetH - 1; y++) {
      for (let x = 1; x < targetW - 1; x++) {
        const p = y * targetW + x;
        if (
          bin[p] ||
          bin[p - 1] ||
          bin[p + 1] ||
          bin[p - targetW] ||
          bin[p + targetW]
        ) {
          dilated[p] = 1;
        }
      }
    }
    finalBin = dilated;
  }

  for (let i = 0; i < targetW * targetH; i++) {
    const v = finalBin[i] ? 0 : 255;
    px[i * 4] = v;
    px[i * 4 + 1] = v;
    px[i * 4 + 2] = v;
    px[i * 4 + 3] = 255;
  }
  sctx.putImageData(imgData, 0, 0);
  ctx.drawImage(scaled, padX, padY);
  return out;
}

function extractNumbers(rawText: string): number[] {
  const lines = String(rawText || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const found: number[] = [];
  for (const line of lines) {
    const digitsOnly = line.replace(/\s+/g, "").replace(/[^0-9]/g, "");
    if (digitsOnly.length >= 4 && digitsOnly.length <= 7) {
      const n = Number(digitsOnly);
      if (Number.isFinite(n) && n >= 1000 && n <= 1999999) {
        found.push(n);
      }
    }
    const tokens = line.match(/\d{4,7}/g) || [];
    for (const t of tokens) {
      const n = Number(t);
      if (Number.isFinite(n) && n >= 1000 && n <= 1999999 && !found.includes(n)) {
        found.push(n);
      }
    }
  }
  return found;
}

/**
 * Runs multi-model offline browser OCR (7-segment `letsgodigital` + standard `eng`)
 * on the automatically isolated main digit band (with "total"/"ODO" stripped out).
 */
export async function scanOdometerImageInBrowser(
  imageDataUrl: string,
  customCrop?: CropRect,
  previousMileage?: number
): Promise<OdometerScanResult> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = reject;
    el.src = imageDataUrl;
  });

  const crop = customCrop || detectLcdOdometerRegion(img);
  const { canvas: isolated, bgColor, threshold, isDarkBackground } = isolateMainDigitBand(
    img,
    crop
  );

  const cleanCanvas = buildOcrVariantCanvas(isolated, bgColor, threshold, isDarkBackground, "lcd_clean");
  const hcCanvas = buildOcrVariantCanvas(isolated, bgColor, threshold, isDarkBackground, "high_contrast");
  const dilatedCanvas = buildOcrVariantCanvas(isolated, bgColor, threshold, isDarkBackground, "lcd_dilated");

  const croppedPreviewUrl = cleanCanvas.toDataURL("image/png");
  const candidates: { value: number; confidence: number; source: string }[] = [];
  const langPath = `${window.location.origin}/tessdata`;

  // Pass 1: Specialized 7-segment LCD model (`letsgodigital`)
  try {
    const w7 = await createWorker("letsgodigital", 0, { langPath });
    await w7.setParameters({
      tessedit_char_whitelist: "0123456789",
      tessedit_pageseg_mode: "7" as any,
    });

    for (const [label, cnv] of [
      ["7-segment LCD", cleanCanvas],
      ["7-segment kontrast", hcCanvas],
      ["7-segment złączony", dilatedCanvas],
    ] as const) {
      const res = await w7.recognize(cnv);
      const nums = extractNumbers(res.data.text);
      for (const n of nums) {
        candidates.push({
          value: n,
          confidence: Math.max(15, Number(res.data.confidence) || 45),
          source: label,
        });
      }
    }
    await w7.terminate();
  } catch {
    // continue to eng model
  }

  // Pass 2: Neural `eng` model (works great on dilated 7-segment AND modern TFT Virtual Cockpit)
  try {
    const wEng = await createWorker("eng", 1, { langPath });
    await wEng.setParameters({
      tessedit_char_whitelist: "0123456789",
      tessedit_pageseg_mode: "7" as any,
    });

    for (const [label, cnv] of [
      ["Cyfrowy złączony", dilatedCanvas],
      ["Cyfrowy ekran", cleanCanvas],
    ] as const) {
      const res = await wEng.recognize(cnv);
      const nums = extractNumbers(res.data.text);
      for (const n of nums) {
        candidates.push({
          value: n,
          confidence: Math.max(15, Number(res.data.confidence) || 45),
          source: label,
        });
      }
    }
    await wEng.terminate();
  } catch {
    // ignore
  }

  const filtered = candidates.filter(
    (c) => !SPEEDOMETER_VALUES.has(c.value) && !isLikelyYear(c.value)
  );

  // Score candidates: strongly prefer full 6-digit readings over truncated 5-digit readings!
  const scoreMap = new Map<
    number,
    { value: number; confidence: number; source: string; score: number }
  >();

  for (const c of filtered) {
    const digits = String(c.value).length;
    let s = c.confidence;
    if (digits === 6) s += 55;
    else if (digits === 5) s += 20;
    else if (digits === 4) s -= 20;
    if (c.source.startsWith("7-segment")) s += 16;
    if (previousMileage && previousMileage > 1000) {
      if (c.value >= previousMileage && c.value <= previousMileage + 250000) {
        s += 35;
      } else if (c.value < previousMileage * 0.6) {
        s -= 30;
      }
    }

    const existing = scoreMap.get(c.value);
    if (existing) {
      existing.score += 40;
      if (c.confidence > existing.confidence) existing.confidence = c.confidence;
    } else {
      scoreMap.set(c.value, { ...c, score: s });
    }
  }

  const ranked = Array.from(scoreMap.values()).sort((a, b) => b.score - a.score);
  const best = ranked[0] || null;

  return {
    mileage: best ? best.value : null,
    confidence: best ? best.confidence : 0,
    method: best ? best.source : "Brak jednoznacznego odczytu",
    candidates: ranked.slice(0, 4).map(({ value, confidence, source }) => ({
      value,
      confidence,
      source,
    })),
    detectedCrop: crop,
    croppedPreviewUrl,
  };
}
