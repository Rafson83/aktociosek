import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export interface ParsedInvoiceItem {
  id: string;
  selected: boolean;
  sku: string;
  name: string;
  brand: string;
  category: string;
  quantity: number;
  unit: string;
  purchasePrice: number;
  sellPrice: number;
}

const KNOWN_BRANDS = [
  "Mann-Filter",
  "Mann",
  "Bosch",
  "ATE",
  "TRW",
  "Brembo",
  "INA",
  "SKF",
  "Continental",
  "ContiTech",
  "Febi",
  "Lemforder",
  "Lemförder",
  "Sachs",
  "LuK",
  "Motul",
  "Castrol",
  "Shell",
  "Liqui Moly",
  "Valvoline",
  "Total",
  "Elf",
  "Mobil",
  "Filtron",
  "Knecht",
  "Mahle",
  "Purflux",
  "NGK",
  "Denso",
  "Valeo",
  "Varta",
  "Exide",
  "KYB",
  "Bilstein",
  "Monroe",
  "Meyle",
  "Swag",
  "Delphi",
  "Dayco",
  "Gates",
  "Textar",
  "Zimmermann",
  "Ferodo",
  "SNR",
  "FAG",
  "Michelin",
  "Pirelli",
  "Hankook",
  "Goodyear",
  "Dunlop",
  "Bridgestone",
  "Schrader",
  "Hella",
  "Osram",
  "Philips",
  "Elring",
  "Victor Reinz",
];

function detectCategory(text: string): string {
  const lower = text.toLowerCase();
  if (/(filtr|filter|wkład filtra|wklad filtra|kabinow|powietrz|paliw)/i.test(lower)) {
    return "Filtry";
  }
  if (/(olej|oil|5w30|5w40|0w20|0w30|10w40|płyn|plyn|chłodnic|chlodnic|hamulcow.*dot|adblue|smar|zmywacz)/i.test(lower)) {
    return "Oleje i płyny";
  }
  if (/(klock|tarcz|szczęk|szczek|zacisk|bęben|beben|czujnik zużycia|prowadnic|hamulc)/i.test(lower)) {
    return "Hamulce";
  }
  if (/(wahacz|amortyz|sprężyn|sprezyn|łącznik|lacznik|sworzeń|sworzen|tulej|łożysk|lozysk|piast|końcówk|koncowk|drążek|drazek|przegub|osłona|oslona)/i.test(lower)) {
    return "Zawieszenie";
  }
  if (/(rozrząd|rozrzad|pasek|napinacz|rolk|pompa wody|łańcuch|lancuch|zestaw roz)/i.test(lower)) {
    return "Rozrząd";
  }
  if (/(opon|felg|zawór|zawor|tpms|ciężar|ciezar|wentyl|kołpak|kolpak)/i.test(lower)) {
    return "Opony i felgi";
  }
  if (/(akumulator|świec|swiec|cewk|żarówk|zarowk|czujnik|alternator|rozrusznik|przekaźnik|bezpiecznik|sonda)/i.test(lower)) {
    return "Elektryka";
  }
  return "Inne";
}

function detectBrand(text: string): string {
  const lower = text.toLowerCase();
  for (const b of KNOWN_BRANDS) {
    const escaped = b.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, "i").test(lower)) {
      return b === "Mann" ? "Mann-Filter" : b;
    }
  }
  return "";
}

function parsePolishNumber(token: string): number {
  const clean = token.replace(/\s+/g, "").replace(",", ".");
  const val = parseFloat(clean);
  return Number.isFinite(val) ? val : 0;
}

function parseOcrTextHeuristically(rawText: string, marginPercent: number): {
  supplier: string;
  invoiceNumber: string;
  invoiceDate: string;
  items: ParsedInvoiceItem[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter((l) => l.length > 0);

  // 1) Invoice number
  let invoiceNumber = "";
  const invMatch = rawText.match(
    /(?:Faktura(?:\s+VAT)?(?:\s+nr\.?)?|NR\s*[:.]?\s*|FV|FS|FA)\s*[:.]?\s*([A-Z0-9]{1,6}[/-][A-Z0-9/-]{3,22})/i
  );
  if (invMatch) {
    invoiceNumber = invMatch[1].trim();
  }

  // 2) Invoice date
  let invoiceDate = new Date().toISOString().split("T")[0];
  const isoDateMatch = rawText.match(/\b(20\d{2})[-./](0[1-9]|1[0-2])[-./](0[1-9]|[12]\d|3[01])\b/);
  const plDateMatch = rawText.match(/\b(0[1-9]|[12]\d|3[01])[-./](0[1-9]|1[0-2])[-./](20\d{2})\b/);
  if (isoDateMatch) {
    invoiceDate = `${isoDateMatch[1]}-${isoDateMatch[2]}-${isoDateMatch[3]}`;
  } else if (plDateMatch) {
    invoiceDate = `${plDateMatch[3]}-${plDateMatch[2]}-${plDateMatch[1]}`;
  }

  // 3) Supplier detection
  let supplier = "";
  const knownSuppliers = [
    { re: /inter\s*cars/i, name: "Inter Cars S.A." },
    { re: /auto\s*partner/i, name: "Auto Partner S.A." },
    { re: /gordon/i, name: "Hurtownia Motoryzacyjna Gordon" },
    { re: /\bhart\b/i, name: "Hart Sp. z o.o." },
    { re: /moto[-\s]*profil/i, name: "Moto-Profil Sp. z o.o." },
    { re: /\belit\b/i, name: "ELIT Polska" },
    { re: /auto\s*land/i, name: "Auto Land Polska" },
    { re: /oponeo/i, name: "Oponeo.pl S.A." },
  ];
  for (const s of knownSuppliers) {
    if (s.re.test(rawText)) {
      supplier = s.name;
      break;
    }
  }
  if (!supplier) {
    const sellerIdx = lines.findIndex((l) => /sprzedawca|wystawca/i.test(l));
    if (sellerIdx >= 0 && lines[sellerIdx + 1]) {
      supplier = lines[sellerIdx + 1].slice(0, 60);
    }
  }

  // 4) Line items extraction
  const skipLineRe =
    /(razem|do zap[łl]aty|s[łl]ownie|podsumowanie|og[óo][łl]em|warto[śs][ćc]\s+netto|warto[śs][ćc]\s+brutto|stawka\s+vat|sprzedawca|nabywca|odbiorca|nip\b|regon|bdo\b|nr\s+konta|iban|bank|termin\s+p[łl]atno|spos[óo]b\s+p[łl]atno|data\s+wystaw|data\s+sprzed|faktura\s+vat|lp\.?\s+nazwa|pkwiu|podpis|strona\s+\d)/i;

  const items: ParsedInvoiceItem[] = [];
  const marginMult = 1 + (marginPercent || 30) / 100;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.length < 8) continue;
    if (skipLineRe.test(line)) continue;

    // Look for decimal prices like 152,00 or 34.50 in the line
    const priceTokens: string[] = Array.from(line.match(/\b\d{1,5}[,.]\d{2}\b/g) || []);
    const firstPriceToken = priceTokens[0];
    if (!firstPriceToken) continue;

    // Must contain some alphabetic product description (at least 4 letters)
    const lettersOnly = line.replace(/[^a-zA-ZąćęłńóśźżĄĆĘŁŃÓŚŹŻ]/g, "");
    if (lettersOnly.length < 4) continue;

    // Ignore pure VAT summary rows like "23% 450,00 103,50 553,50"
    if (/^\d{1,2}\s*%/.test(line) || /^zw\b/i.test(line)) continue;

    // Parse quantity and unit if present (e.g., "2 szt", "1 kpl", "4 op", "5 l")
    let quantity = 1;
    let unit = "szt.";
    const qtyUnitMatch = line.match(
      /\b(\d{1,3}(?:[,.]\d{1,2})?)\s*(szt\.?|kpl\.?|kompl\.?|op\.?|opak\.?|l\b|litr|kg|mb|m\b|pcs)\b/i
    );
    if (qtyUnitMatch) {
      const parsedQ = parsePolishNumber(qtyUnitMatch[1]);
      if (parsedQ > 0 && parsedQ <= 500) {
        quantity = parsedQ;
      }
      const rawUnit = qtyUnitMatch[2].toLowerCase().replace(/\.$/, "");
      if (rawUnit.startsWith("kpl") || rawUnit.startsWith("kompl")) unit = "kpl.";
      else if (rawUnit.startsWith("op")) unit = "op.";
      else if (rawUnit === "l" || rawUnit.startsWith("litr")) unit = "l";
      else unit = "szt.";
    } else {
      // Fallback: standalone integer right before the first decimal price
      const firstPriceIdx = line.indexOf(firstPriceToken);
      const beforePrice = line.slice(0, firstPriceIdx).trim();
      const tailIntMatch = beforePrice.match(/\s(\d{1,2})$/);
      if (tailIntMatch) {
        const q = Number(tailIntMatch[1]);
        if (q >= 1 && q <= 99) quantity = q;
      }
    }

    // Determine unit purchase price from price tokens:
    // Typical Polish invoice columns: [Cena jedn. netto] [Wartość netto] [Kwota VAT] [Wartość brutto]
    // First decimal number is usually the unit price (or if last is brutto total, check consistency)
    const parsedPrices = priceTokens.map(parsePolishNumber).filter((n) => n > 0 && n < 50000);
    if (parsedPrices.length === 0) continue;

    let purchasePrice = parsedPrices[0];
    // If there are >= 2 prices and first looks like 23.00 (VAT rate) skip it
    if (parsedPrices.length >= 2 && Math.abs(parsedPrices[0] - 23) < 0.01 && parsedPrices[1] > 0) {
      purchasePrice = parsedPrices[1];
    }
    // If quantity > 1 and there's only 1 price, it might be line total -> divide by qty? Keep as unit price if small, else compute
    if (parsedPrices.length === 1 && quantity > 1 && parsedPrices[0] > 400) {
      purchasePrice = Math.round((parsedPrices[0] / quantity) * 100) / 100;
    }

    // Extract clean name: strip leading line number ("1.", "2 ") and trailing numeric columns
    const firstPriceIdx = line.indexOf(firstPriceToken);
    let namePart = line.slice(0, firstPriceIdx).trim();
    namePart = namePart
      .replace(/^\d{1,2}[.)]?\s+/, "")
      .replace(
        /\b\d{1,3}(?:[,.]\d{1,2})?\s*(szt\.?|kpl\.?|kompl\.?|op\.?|opak\.?|l\b|litr|kg|mb|pcs)\b.*$/i,
        ""
      )
      .replace(/\s+\d{1,2}$/, "")
      .replace(/\s+\d{1,2}\s*%.*$/, "")
      .replace(/[|]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    if (namePart.length < 3) continue;

    // Try extracting a SKU token (alphanumeric code with digits & uppercase, e.g., HU7020Z, DF6602, 13.0460-7293.2)
    let sku = "";
    const skuMatch = namePart.match(
      /\b([A-Z]{1,4}[-.\s]?\d{3,6}[A-Z0-9.-]{0,6}|\d{2}[.-]\d{4}[.-]\d{4}(?:\.\d)?|\d{4,10}[A-Z]?)\b/
    );
    if (skuMatch && !/^(5W30|5W40|0W20|0W30|10W40|15W40|202\d)$/i.test(skuMatch[1])) {
      sku = skuMatch[1].trim();
    }

    const brand = detectBrand(namePart);
    const category = detectCategory(namePart);
    const sellPrice = Math.round(purchasePrice * marginMult);

    items.push({
      id: `inv-item-${i}-${Date.now()}`,
      selected: true,
      sku,
      name: namePart,
      brand,
      category,
      quantity,
      unit,
      purchasePrice: Math.round(purchasePrice * 100) / 100,
      sellPrice,
    });
  }

  return { supplier, invoiceNumber, invoiceDate, items };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      imageBase64,
      imageMimeType = "image/jpeg",
      ocrText = "",
      defaultMarginPercent = 30,
    } = body;

    const db = getDb();
    const keyRow = db
      .prepare("SELECT value FROM settings WHERE key = 'geminiApiKey'")
      .get() as { value: string } | undefined;
    const geminiApiKey = (keyRow?.value || process.env.GEMINI_API_KEY || "").trim();
    const marginMult = 1 + (Number(defaultMarginPercent) || 30) / 100;

    // PATH 1: Gemini Vision API (highest accuracy for any invoice photo/layout when API key is configured)
    if (geminiApiKey && imageBase64) {
      try {
        const cleanBase64 = String(imageBase64).replace(/^data:[^;]+;base64,/, "");
        const prompt = `Jesteś ekspertem ds. księgowości i magazynu części w polskim warsztacie samochodowym Auto Ciosek.
Przeanalizuj to zdjęcie polskiej faktury zakupowej za części samochodowe / materiały warsztatowe.
Zwróć WYŁĄCZNIE poprawny JSON (bez bloków markdown) w dokładnie takiej strukturze:
{
  "supplier": "Nazwa sprzedawcy/hurtowni z faktury",
  "invoiceNumber": "Numer faktury",
  "invoiceDate": "YYYY-MM-DD",
  "items": [
    {
      "sku": "Indeks / numer katalogowy części (lub pusty string)",
      "name": "Pełna nazwa części lub materiału po polsku",
      "brand": "Producent/marka części np. Mann-Filter, Bosch, ATE, TRW, Motul (lub pusty string)",
      "category": "Jedna z kategorii: Filtry | Oleje i płyny | Hamulce | Zawieszenie | Rozrząd | Opony i felgi | Elektryka | Inne",
      "quantity": 1,
      "unit": "szt. | kpl. | op. | l",
      "purchasePrice": 120.50
    }
  ]
}
Ważne zasady:
- Pomiń wiersze podsumowań, koszty przesyłki/kuriera, kaucje, dane o VAT.
- purchasePrice to cena jednostkowa za 1 sztukę/komplet (preferuj cenę netto lub brutto jeśli netto brak, jako liczba z kropką).
- quantity to liczba sztuk/kompletów/opakowań jako liczba.`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
            geminiApiKey
          )}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    { text: prompt },
                    {
                      inline_data: {
                        mime_type: imageMimeType,
                        data: cleanBase64,
                      },
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.1,
                responseMimeType: "application/json",
              },
            }),
          }
        );

        if (geminiRes.ok) {
          const gData = await geminiRes.json();
          const rawJson = gData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
          const cleaned = rawJson
            .replace(/^```json\s*/i, "")
            .replace(/^```\s*/i, "")
            .replace(/```\s*$/i, "")
            .trim();
          const parsed = JSON.parse(cleaned);
          if (parsed && Array.isArray(parsed.items)) {
            const items: ParsedInvoiceItem[] = parsed.items
              .filter((it: any) => it && it.name)
              .map((it: any, idx: number) => {
                const purchasePrice = Math.max(0, Number(it.purchasePrice) || 0);
                return {
                  id: `gem-item-${idx}-${Date.now()}`,
                  selected: true,
                  sku: String(it.sku || "").trim(),
                  name: String(it.name || "").trim(),
                  brand: String(it.brand || detectBrand(String(it.name || ""))).trim(),
                  category: String(it.category || detectCategory(String(it.name || ""))).trim(),
                  quantity: Math.max(0.01, Number(it.quantity) || 1),
                  unit: String(it.unit || "szt.").trim(),
                  purchasePrice: Math.round(purchasePrice * 100) / 100,
                  sellPrice: Math.round(purchasePrice * marginMult),
                };
              });

            return NextResponse.json({
              success: true,
              method: "gemini_vision",
              supplier: String(parsed.supplier || ""),
              invoiceNumber: String(parsed.invoiceNumber || ""),
              invoiceDate: String(parsed.invoiceDate || new Date().toISOString().split("T")[0]),
              items,
              rawText: ocrText,
            });
          }
        }
      } catch (gemErr) {
        console.warn("Gemini Vision invoice parse fallback to local OCR:", gemErr);
      }
    }

    // PATH 2: Local Offline OCR Text Parser (works out of the box without any API key)
    const parsedLocal = parseOcrTextHeuristically(
      String(ocrText || ""),
      Number(defaultMarginPercent) || 30
    );

    return NextResponse.json({
      success: true,
      method: "local_ocr",
      supplier: parsedLocal.supplier,
      invoiceNumber: parsedLocal.invoiceNumber,
      invoiceDate: parsedLocal.invoiceDate,
      items: parsedLocal.items,
      rawText: String(ocrText || ""),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
