// Browser-side Invoice Image Preprocessor & Local Tesseract OCR
// Prepares high-contrast document image and extracts text offline using local /tessdata/

export interface InvoiceOcrScanResult {
  rawText: string;
  confidence: number;
  previewDataUrl: string;
  visionDataUrl: string;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Nie udało się odczytać zdjęcia faktury."));
    reader.readAsDataURL(file);
  });
}

/**
 * Produces both:
 * - visionDataUrl: crisp RGB JPEG (~1600px max) ideal for Gemini Vision API
 * - ocrDataUrl: grayscale high-contrast canvas ideal for local Tesseract document OCR
 */
async function preprocessInvoiceImage(dataUrl: string): Promise<{
  visionDataUrl: string;
  ocrDataUrl: string;
}> {
  const img = await loadImg(dataUrl);

  // 1) Vision JPEG (preserve full color & legibility, max 1600px)
  const maxVision = 1600;
  const vScale = Math.min(1, maxVision / Math.max(img.width, img.height));
  const vCanvas = document.createElement("canvas");
  vCanvas.width = Math.max(1, Math.round(img.width * vScale));
  vCanvas.height = Math.max(1, Math.round(img.height * vScale));
  const vCtx = vCanvas.getContext("2d")!;
  vCtx.drawImage(img, 0, 0, vCanvas.width, vCanvas.height);
  const visionDataUrl = vCanvas.toDataURL("image/jpeg", 0.88);

  // 2) OCR Canvas (target ~1800px width for crisp small invoice font)
  const targetWidth = Math.min(2200, Math.max(1400, img.width));
  const oScale = targetWidth / img.width;
  const oCanvas = document.createElement("canvas");
  oCanvas.width = Math.round(img.width * oScale);
  oCanvas.height = Math.round(img.height * oScale);
  const oCtx = oCanvas.getContext("2d")!;
  oCtx.drawImage(img, 0, 0, oCanvas.width, oCanvas.height);

  // Adaptive contrast enhancement for paper documents (dark text on light background)
  const imgData = oCtx.getImageData(0, 0, oCanvas.width, oCanvas.height);
  const d = imgData.data;

  // Sample 5th and 95th luminance percentiles to stretch contrast robustly
  const hist = new Uint32Array(256);
  const totalPixels = oCanvas.width * oCanvas.height;
  for (let i = 0; i < d.length; i += 4) {
    const gray = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
    hist[gray]++;
  }

  let acc = 0;
  let low = 0;
  let high = 255;
  for (let i = 0; i < 256; i++) {
    acc += hist[i];
    if (acc >= totalPixels * 0.03) {
      low = i;
      break;
    }
  }
  acc = 0;
  for (let i = 255; i >= 0; i--) {
    acc += hist[i];
    if (acc >= totalPixels * 0.08) {
      high = i;
      break;
    }
  }
  const span = Math.max(25, high - low);

  for (let i = 0; i < d.length; i += 4) {
    const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    let norm = ((gray - low) / span) * 255;
    // Slight S-curve to push paper background to pure white and keep print sharp dark
    if (norm > 185) norm = 255;
    else if (norm < 110) norm = norm * 0.72;
    const v = Math.max(0, Math.min(255, Math.round(norm)));
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  oCtx.putImageData(imgData, 0, 0);

  return {
    visionDataUrl,
    ocrDataUrl: oCanvas.toDataURL("image/png"),
  };
}

export async function scanInvoicePhotoInBrowser(
  file: File,
  onProgress?: (label: string) => void
): Promise<InvoiceOcrScanResult> {
  onProgress?.("Wczytuję i poprawiam kontrast zdjęcia faktury...");
  const originalDataUrl = await readFileAsDataUrl(file);
  const { visionDataUrl, ocrDataUrl } = await preprocessInvoiceImage(originalDataUrl);

  let rawText = "";
  let confidence = 0;

  try {
    onProgress?.("Uruchamiam lokalny skaner OCR dokumentów...");
    const Tesseract = await import("tesseract.js");
    const langPath =
      typeof window !== "undefined" ? `${window.location.origin}/tessdata` : "/tessdata";

    const worker = await Tesseract.createWorker("eng", 1, {
      langPath,
      gzip: true,
      logger: (m: any) => {
        if (m?.status === "recognizing text" && typeof m?.progress === "number") {
          onProgress?.(`Rozpoznaję tekst z faktury (${Math.round(m.progress * 100)}%)...`);
        }
      },
    });

    try {
      await worker.setParameters({
        tessedit_pageseg_mode: "6" as any, // Uniform block of text / table rows
        preserve_interword_spaces: "1",
      });
      const res = await worker.recognize(ocrDataUrl);
      rawText = res?.data?.text || "";
      confidence = Math.round(res?.data?.confidence || 0);
    } finally {
      await worker.terminate();
    }
  } catch (err) {
    console.warn("Local invoice OCR fallback warning:", err);
  }

  return {
    rawText,
    confidence,
    previewDataUrl: originalDataUrl,
    visionDataUrl,
  };
}
