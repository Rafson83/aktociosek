"use client";

import React, { useState, useRef } from "react";
import { scanInvoicePhotoInBrowser } from "@/lib/invoiceOcr";
import {
  Camera,
  FileText,
  Sparkles,
  CheckCircle2,
  Plus,
  Trash2,
  X,
  Upload,
  Package,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

export const INVENTORY_CATEGORIES = [
  "Filtry",
  "Oleje i płyny",
  "Hamulce",
  "Zawieszenie",
  "Rozrząd",
  "Opony i felgi",
  "Elektryka",
  "Inne",
];

interface ParsedItem {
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

interface InvoiceScannerModalProps {
  onClose: () => void;
  onImported: (summary: { addedCount: number; updatedCount: number; totalAmount: number }) => void;
}

export default function InvoiceScannerModal({ onClose, onImported }: InvoiceScannerModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [scanning, setScanning] = useState(false);
  const [progressLabel, setProgressLabel] = useState("");
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [parseMethod, setParseMethod] = useState<string>("");
  const [rawOcrText, setRawOcrText] = useState<string>("");
  const [showRawText, setShowRawText] = useState(false);
  const [manualTextInput, setManualTextInput] = useState("");

  const [supplier, setSupplier] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoiceDate, setInvoiceDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [marginPercent, setMarginPercent] = useState<number>(30);
  const [items, setItems] = useState<ParsedItem[]>([]);
  const [hasScanned, setHasScanned] = useState(false);

  const runServerParse = async (payload: {
    imageBase64?: string;
    imageMimeType?: string;
    ocrText: string;
  }) => {
    setProgressLabel("Analizuję pozycje, indeksy SKU i ceny z faktury...");
    const res = await fetch("/api/inventory/parse-invoice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...payload,
        defaultMarginPercent: marginPercent,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Błąd podczas analizy faktury");
    }
    setParseMethod(data.method || "local_ocr");
    setSupplier(data.supplier || "");
    setInvoiceNumber(data.invoiceNumber || "");
    setInvoiceDate(data.invoiceDate || new Date().toISOString().split("T")[0]);
    setRawOcrText(data.rawText || payload.ocrText || "");
    setItems(Array.isArray(data.items) ? data.items : []);
    setHasScanned(true);
  };

  const handleFileSelected = async (file: File) => {
    setError(null);
    setScanning(true);
    try {
      const ocrRes = await scanInvoicePhotoInBrowser(file, (lbl) => setProgressLabel(lbl));
      setPreviewUrl(ocrRes.previewDataUrl);
      await runServerParse({
        imageBase64: ocrRes.visionDataUrl,
        imageMimeType: "image/jpeg",
        ocrText: ocrRes.rawText,
      });
    } catch (err: any) {
      setError(err?.message || "Nie udało się przeanalizować zdjęcia faktury.");
    } finally {
      setScanning(false);
      setProgressLabel("");
    }
  };

  const handleParsePastedText = async () => {
    if (!manualTextInput.trim()) return;
    setError(null);
    setScanning(true);
    try {
      await runServerParse({ ocrText: manualTextInput });
    } catch (err: any) {
      setError(err?.message || "Nie udało się przeanalizować tekstu faktury.");
    } finally {
      setScanning(false);
      setProgressLabel("");
    }
  };

  const updateItem = (idx: number, patch: Partial<ParsedItem>) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const next = { ...it, ...patch };
        if (patch.purchasePrice !== undefined && patch.sellPrice === undefined) {
          next.sellPrice = Math.round(next.purchasePrice * (1 + marginPercent / 100));
        }
        return next;
      })
    );
  };

  const recalcAllMargins = (newMargin: number) => {
    setMarginPercent(newMargin);
    setItems((prev) =>
      prev.map((it) => ({
        ...it,
        sellPrice: Math.round((Number(it.purchasePrice) || 0) * (1 + newMargin / 100)),
      }))
    );
  };

  const addEmptyRow = () => {
    setItems((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        selected: true,
        sku: "",
        name: "",
        brand: "",
        category: "Inne",
        quantity: 1,
        unit: "szt.",
        purchasePrice: 0,
        sellPrice: 0,
      },
    ]);
  };

  const handleConfirmImport = async () => {
    const selectedItems = items.filter((it) => it.selected && it.name.trim().length > 0);
    if (selectedItems.length === 0) {
      setError("Zaznacz i uzupełnij przynajmniej jedną pozycję do zaimportowania.");
      return;
    }

    setError(null);
    setImporting(true);
    try {
      const res = await fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "import_invoice",
          invoiceNumber,
          supplier,
          invoiceDate,
          items: selectedItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Nie udało się zapisać pozycji do magazynu.");
        return;
      }
      onImported({
        addedCount: data.addedCount || 0,
        updatedCount: data.updatedCount || 0,
        totalAmount: data.totalAmount || 0,
      });
    } catch {
      setError("Błąd połączenia z serwerem magazynu.");
    } finally {
      setImporting(false);
    }
  };

  const selectedCount = items.filter((it) => it.selected && it.name.trim().length > 0).length;
  const selectedTotal = items
    .filter((it) => it.selected)
    .reduce((acc, it) => acc + (Number(it.quantity) || 0) * (Number(it.purchasePrice) || 0), 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-5xl w-full p-5 sm:p-7 space-y-5 shadow-2xl my-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-brand-500 text-dark-950 flex items-center justify-center shadow-lg shrink-0">
              <Camera className="w-6 h-6 stroke-[2.3]" />
            </div>
            <div>
              <h3 className="text-lg sm:text-xl font-black text-white">
                Skaner Faktur Zakupowych — Auto-Import do Magazynu
              </h3>
              <p className="text-xs text-gray-400">
                Zrób lub wgraj zdjęcie faktury (np. Inter Cars, Auto Partner, Gordon) — system odczyta pozycje, ceny i ilości, a istniejące części automatycznie doliczy do stanu.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-dark-800 text-gray-400 hover:text-white border border-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="bg-red-500/15 border border-red-500/40 text-red-300 rounded-2xl p-3.5 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFileSelected(f);
            e.target.value = "";
          }}
          className="hidden"
        />

        {/* Upload / Scanning Step */}
        {!hasScanned && !scanning && (
          <div className="grid md:grid-cols-12 gap-5">
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleFileSelected(f);
              }}
              className="md:col-span-7 border-2 border-dashed border-brand-500/40 hover:border-brand-400 bg-dark-950/70 hover:bg-brand-500/5 rounded-3xl p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all space-y-4"
            >
              <div className="w-16 h-16 rounded-2xl bg-brand-500/15 border border-brand-500/40 text-brand-400 flex items-center justify-center">
                <Upload className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h4 className="font-black text-white text-base">
                  Wgraj zdjęcie faktury lub zrób foto aparatem
                </h4>
                <p className="text-xs text-gray-400 max-w-md">
                  Obsługiwane formaty: JPG, PNG, WebP. Działa w pełni lokalnie przez OCR (lub jeszcze dokładniej z kluczem Gemini Vision z zakładki Ustawienia).
                </p>
              </div>
              <button
                type="button"
                className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs px-5 py-3 rounded-2xl flex items-center gap-2 shadow-lg"
              >
                <Camera className="w-4 h-4" />
                <span>Wybierz lub zrób zdjęcie faktury</span>
              </button>
            </div>

            <div className="md:col-span-5 bg-dark-950/70 border border-white/10 rounded-3xl p-5 flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400 flex items-center gap-1.5">
                  <FileText className="w-4 h-4" />
                  <span>Lub wklej tekst e-faktury / PDF</span>
                </span>
                <p className="text-[11px] text-gray-400">
                  Masz fakturę w e-mailu lub PDF? Skopiuj tabelę pozycji i wklej poniżej, aby automatycznie ją zaczytać:
                </p>
                <textarea
                  rows={6}
                  value={manualTextInput}
                  onChange={(e) => setManualTextInput(e.target.value)}
                  placeholder={`Przykład:\n1. Filtr oleju Mann HU 7020 z  5 szt.  34,00  170,00\n2. Olej Motul 5W30 5L  4 op.  152,00  608,00`}
                  className="w-full bg-dark-900 border border-white/15 focus:border-brand-500 rounded-xl p-3 text-xs text-white font-mono outline-none"
                />
              </div>
              <button
                type="button"
                disabled={!manualTextInput.trim()}
                onClick={handleParsePastedText}
                className="w-full bg-dark-800 hover:bg-brand-500 disabled:opacity-40 text-brand-300 hover:text-dark-950 border border-brand-500/40 font-black text-xs py-3 rounded-xl transition-all"
              >
                Rozpoznaj pozycje z wklejonego tekstu
              </button>
            </div>
          </div>
        )}

        {/* Scanning Spinner */}
        {scanning && (
          <div className="bg-dark-950 border border-brand-500/30 rounded-3xl p-10 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-brand-500/15 border border-brand-500/40 text-brand-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8 animate-spin" />
            </div>
            <div>
              <h4 className="font-black text-white text-base">
                Rozpoznaję fakturę i wyciągam pozycje części...
              </h4>
              <p className="text-xs text-brand-300 mt-1 font-semibold">
                {progressLabel || "Przetwarzanie obrazu..."}
              </p>
            </div>
          </div>
        )}

        {/* Parsed Review & Edit Table */}
        {hasScanned && !scanning && (
          <div className="space-y-5">
            {/* Top summary + thumbnail + invoice metadata */}
            <div className="grid lg:grid-cols-12 gap-4 bg-dark-950 border border-white/10 rounded-2xl p-4">
              {previewUrl && (
                <div className="lg:col-span-3 flex flex-col items-center gap-2">
                  <img
                    src={previewUrl}
                    alt="Podgląd faktury"
                    className="max-h-36 w-full object-contain rounded-xl border border-white/15 bg-black/40"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] font-bold text-brand-400 hover:underline flex items-center gap-1"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Wgraj inne zdjęcie</span>
                  </button>
                </div>
              )}

              <div className={`${previewUrl ? "lg:col-span-9" : "lg:col-span-12"} space-y-3`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      Silnik:{" "}
                      {parseMethod === "gemini_vision"
                        ? "Gemini Vision AI (pełna analiza zdjęcia)"
                        : "Lokalny OCR Dokumentów + Parser Faktur"}
                    </span>
                  </span>
                  <span className="text-xs text-gray-400">
                    Rozpoznano pozycji: <strong className="text-white">{items.length}</strong>
                  </span>
                </div>

                <div className="grid sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-gray-400 mb-1">Dostawca / Hurtownia</label>
                    <input
                      type="text"
                      value={supplier}
                      onChange={(e) => setSupplier(e.target.value)}
                      placeholder="np. Inter Cars S.A."
                      className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">Numer faktury</label>
                    <input
                      type="text"
                      value={invoiceNumber}
                      onChange={(e) => setInvoiceNumber(e.target.value)}
                      placeholder="np. FV/2026/12/001"
                      className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">Data faktury</label>
                    <input
                      type="date"
                      value={invoiceDate}
                      onChange={(e) => setInvoiceDate(e.target.value)}
                      className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-gray-400">Domyślna marża sprzedaży:</span>
                    <input
                      type="number"
                      min={0}
                      max={300}
                      value={marginPercent}
                      onChange={(e) => recalcAllMargins(Number(e.target.value) || 0)}
                      className="w-20 bg-dark-900 border border-brand-500/40 rounded-lg px-2 py-1 text-xs font-bold text-brand-400 text-right"
                    />
                    <span className="text-gray-400">%</span>
                  </div>
                  <button
                    type="button"
                    onClick={addEmptyRow}
                    className="text-xs font-bold bg-dark-800 hover:bg-dark-700 text-brand-300 border border-brand-500/30 px-3 py-1.5 rounded-xl flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Dodaj pozycję ręcznie</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Editable Parsed Line Items */}
            {items.length === 0 ? (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-6 text-center space-y-3">
                <p className="text-xs sm:text-sm text-amber-200 font-semibold">
                  Nie udało się automatycznie wyodrębnić wierszy tabeli z tego ujęcia (zdjęcie mogło być niewyraźne lub pod dużym kątem).
                </p>
                <p className="text-xs text-gray-400">
                  Możesz dodać pozycje ręcznie poniżej, wgrać wyraźniejsze zdjęcie lub rozwinąć surowy odczyt OCR. Dla zdjęć pod kątem warto też dodać klucz Gemini API w zakładce Ustawienia.
                </p>
                <button
                  type="button"
                  onClick={addEmptyRow}
                  className="bg-brand-500 text-dark-950 font-black text-xs px-4 py-2 rounded-xl inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Dodaj pierwszą pozycję z faktury</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto bg-dark-950 border border-white/10 rounded-2xl">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-white/10 bg-dark-900/90 text-[10px] uppercase text-gray-400">
                      <th className="p-2.5 w-8 text-center">✓</th>
                      <th className="p-2.5 min-w-[110px]">Indeks / SKU</th>
                      <th className="p-2.5 min-w-[220px]">Nazwa części *</th>
                      <th className="p-2.5 min-w-[100px]">Marka</th>
                      <th className="p-2.5 min-w-[120px]">Kategoria</th>
                      <th className="p-2.5 w-20">Ilość</th>
                      <th className="p-2.5 w-20">Jedn.</th>
                      <th className="p-2.5 w-24">Zakup (zł)</th>
                      <th className="p-2.5 w-24">Sprzedaż (zł)</th>
                      <th className="p-2.5 w-8"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {items.map((item, idx) => (
                      <tr
                        key={item.id}
                        className={item.selected ? "bg-transparent" : "opacity-45 bg-black/20"}
                      >
                        <td className="p-2 text-center">
                          <input
                            type="checkbox"
                            checked={item.selected}
                            onChange={(e) => updateItem(idx, { selected: e.target.checked })}
                            className="rounded accent-brand-500"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={item.sku}
                            onChange={(e) => updateItem(idx, { sku: e.target.value })}
                            placeholder="SKU"
                            className="w-full bg-dark-900 border border-white/10 rounded-lg px-2 py-1.5 text-white font-mono text-[11px]"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) => updateItem(idx, { name: e.target.value })}
                            placeholder="Nazwa części..."
                            className="w-full bg-dark-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-white font-medium"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="text"
                            value={item.brand}
                            onChange={(e) => updateItem(idx, { brand: e.target.value })}
                            placeholder="Marka"
                            className="w-full bg-dark-900 border border-white/10 rounded-lg px-2 py-1.5 text-gray-200"
                          />
                        </td>
                        <td className="p-2">
                          <select
                            value={item.category}
                            onChange={(e) => updateItem(idx, { category: e.target.value })}
                            className="w-full bg-dark-900 border border-white/10 rounded-lg px-2 py-1.5 text-gray-200"
                          >
                            {INVENTORY_CATEGORIES.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            step="any"
                            min={0.01}
                            value={item.quantity}
                            onChange={(e) =>
                              updateItem(idx, { quantity: Number(e.target.value) || 1 })
                            }
                            className="w-full bg-dark-900 border border-white/15 rounded-lg px-2 py-1.5 text-right text-white font-bold"
                          />
                        </td>
                        <td className="p-2">
                          <select
                            value={item.unit}
                            onChange={(e) => updateItem(idx, { unit: e.target.value })}
                            className="w-full bg-dark-900 border border-white/10 rounded-lg px-1.5 py-1.5 text-gray-200"
                          >
                            <option value="szt.">szt.</option>
                            <option value="kpl.">kpl.</option>
                            <option value="op.">op.</option>
                            <option value="l">l</option>
                          </select>
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            step="0.01"
                            min={0}
                            value={item.purchasePrice}
                            onChange={(e) =>
                              updateItem(idx, { purchasePrice: Number(e.target.value) || 0 })
                            }
                            className="w-full bg-dark-900 border border-white/15 rounded-lg px-2 py-1.5 text-right text-brand-400 font-bold"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            step="1"
                            min={0}
                            value={item.sellPrice}
                            onChange={(e) =>
                              updateItem(idx, { sellPrice: Number(e.target.value) || 0 })
                            }
                            className="w-full bg-dark-900 border border-emerald-500/30 rounded-lg px-2 py-1.5 text-right text-emerald-400 font-bold"
                          />
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-gray-500 hover:text-red-400 p-1"
                            title="Usuń wiersz"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Optional raw OCR text accordion */}
            {rawOcrText && (
              <div className="bg-dark-950 border border-white/10 rounded-2xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowRawText((v) => !v)}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-gray-400 hover:text-white"
                >
                  <span>Pokaż surowy tekst odczytany z faktury (OCR)</span>
                  {showRawText ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
                {showRawText && (
                  <pre className="p-4 border-t border-white/10 text-[11px] text-gray-300 font-mono whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {rawOcrText}
                  </pre>
                )}
              </div>
            )}

            {/* Footer actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-white/10">
              <div className="text-xs text-gray-300 flex items-center gap-2">
                <Package className="w-4 h-4 text-brand-400 shrink-0" />
                <span>
                  Wybrano <strong className="text-white">{selectedCount} pozycji</strong> na łączną kwotę zakupu{" "}
                  <strong className="text-brand-400">{selectedTotal.toFixed(2)} zł</strong>.
                </span>
              </div>
              <div className="flex items-center gap-2.5 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setHasScanned(false);
                    setItems([]);
                    setPreviewUrl("");
                    setRawOcrText("");
                  }}
                  className="bg-dark-800 hover:bg-dark-700 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  Skanuj inną fakturę
                </button>
                <button
                  type="button"
                  disabled={importing || selectedCount === 0}
                  onClick={handleConfirmImport}
                  className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-dark-950 font-black text-xs sm:text-sm px-6 py-2.5 rounded-xl flex items-center gap-2 shadow-lg transition-all"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {importing
                      ? "Zapisywanie do bazy..."
                      : `Zaczytaj do magazynu (${selectedCount})`}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
