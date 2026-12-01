"use client";

import React, { useState, useEffect, useCallback } from "react";
import { INVENTORY_CATEGORIES } from "@/components/InvoiceScannerModal";
import type { SupplierKey, SupplierStatusInfo, WholesaleOffer } from "@/lib/suppliers";
import {
  Search,
  ShoppingCart,
  Truck,
  Settings,
  CheckCircle2,
  Package,
  Plus,
  Minus,
  Trash2,
  Sparkles,
  Zap,
  Award,
  Clock,
  RefreshCw,
  ArrowDownToLine,
} from "lucide-react";

interface CartLine extends WholesaleOffer {
  quantity: number;
}

interface SupplierOrderRecord {
  id: number;
  supplierKey: SupplierKey;
  supplierName: string;
  externalOrderNumber: string;
  mode: string;
  status: string;
  items: {
    sku: string;
    name: string;
    brand: string;
    category: string;
    quantity: number;
    unit: string;
    priceNet: number;
    priceGross: number;
  }[];
  totalNet: number;
  totalGross: number;
  deliveryNote: string;
  receivedIntoStock: number;
  createdAt: string;
}

interface SupplierPartsBrowserProps {
  initialQuery?: string;
  onOpenApiSettings: () => void;
  onInventoryUpdated: (msg: string) => void;
}

const QUICK_SEARCH_TAGS = [
  "Filtr oleju",
  "Olej 5W30",
  "Klocki",
  "Tarcza 312",
  "Rozrząd INA",
  "Wahacz",
  "Akumulator",
  "TPMS",
];

export default function SupplierPartsBrowser({
  initialQuery = "",
  onOpenApiSettings,
  onInventoryUpdated,
}: SupplierPartsBrowserProps) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState("all");
  const [selectedSuppliers, setSelectedSuppliers] = useState<SupplierKey[]>([]);
  const [statuses, setStatuses] = useState<SupplierStatusInfo[]>([]);
  const [offers, setOffers] = useState<WholesaleOffer[]>([]);
  const [orders, setOrders] = useState<SupplierOrderRecord[]>([]);
  const [liveNotes, setLiveNotes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  // Cart state
  const [cart, setCart] = useState<CartLine[]>([]);
  const [deliveryNote, setDeliveryNote] = useState("Dostawa na warsztat Auto Ciosek — jak najszybciej");
  const [placingSupplier, setPlacingSupplier] = useState<string | null>(null);
  const [receivingOrderId, setReceivingOrderId] = useState<number | null>(null);

  const loadStatusAndOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/suppliers");
      const data = await res.json();
      if (data.statuses) {
        setStatuses(data.statuses);
        setSelectedSuppliers((prev) =>
          prev.length > 0
            ? prev
            : data.statuses
                .filter((s: SupplierStatusInfo) => s.enabled)
                .map((s: SupplierStatusInfo) => s.key)
        );
      }
      if (data.orders) setOrders(data.orders);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const runSearch = useCallback(
    async (customQuery?: string, customCategory?: string, customSuppliers?: SupplierKey[]) => {
      setLoading(true);
      try {
        const res = await fetch("/api/suppliers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "search",
            query: customQuery !== undefined ? customQuery : query,
            category: customCategory !== undefined ? customCategory : category,
            supplierKeys:
              customSuppliers !== undefined
                ? customSuppliers
                : selectedSuppliers.length > 0
                ? selectedSuppliers
                : undefined,
          }),
        });
        const data = await res.json();
        if (data.offers) setOffers(data.offers);
        if (data.statuses) setStatuses(data.statuses);
        if (data.liveNotes) setLiveNotes(data.liveNotes);
      } finally {
        setLoading(false);
      }
    },
    [query, category, selectedSuppliers]
  );

  useEffect(() => {
    loadStatusAndOrders().then(() => {
      runSearch(initialQuery, "all");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      runSearch(initialQuery, "all");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const toggleSupplierFilter = (key: SupplierKey) => {
    const next = selectedSuppliers.includes(key)
      ? selectedSuppliers.filter((k) => k !== key)
      : [...selectedSuppliers, key];
    setSelectedSuppliers(next);
    runSearch(query, category, next);
  };

  const addToCart = (offer: WholesaleOffer) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.offerId === offer.offerId);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [...prev, { ...offer, quantity: 1 }];
    });
  };

  const updateCartQty = (offerId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.offerId === offerId ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const removeFromCart = (offerId: string) => {
    setCart((prev) => prev.filter((c) => c.offerId !== offerId));
  };

  const handlePlaceOrderForSupplier = async (supplierKey: SupplierKey) => {
    const supplierItems = cart.filter((c) => c.supplierKey === supplierKey);
    if (supplierItems.length === 0) return;
    setPlacingSupplier(supplierKey);
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "place_order",
          supplierKey,
          items: supplierItems,
          deliveryNote,
        }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setCart((prev) => prev.filter((c) => c.supplierKey !== supplierKey));
        await loadStatusAndOrders();
        onInventoryUpdated(
          `Wysłano zamówienie ${data.order.externalOrderNumber} do ${data.order.supplierName}!`
        );
      }
    } finally {
      setPlacingSupplier(null);
    }
  };

  const handleReceiveOrderIntoStock = async (orderId: number) => {
    setReceivingOrderId(orderId);
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "receive_order", orderId }),
      });
      const data = await res.json();
      if (res.ok) {
        await loadStatusAndOrders();
        onInventoryUpdated(
          `Przyjęto dostawę na magazyn! Nowych pozycji: ${data.addedCount}, zwiększonych stanów: ${data.updatedCount}.`
        );
      }
    } finally {
      setReceivingOrderId(null);
    }
  };

  // Group offers by SKU so user sees side-by-side comparison of wholesalers for each part!
  const groupedByPart = Object.values(
    offers.reduce<
      Record<
        string,
        {
          sku: string;
          name: string;
          brand: string;
          category: string;
          fitment: string;
          oeNumbers: string[];
          unit: string;
          rows: WholesaleOffer[];
        }
      >
    >((acc, offer) => {
      const key = `${offer.sku}__${offer.brand}`;
      if (!acc[key]) {
        acc[key] = {
          sku: offer.sku,
          name: offer.name,
          brand: offer.brand,
          category: offer.category,
          fitment: offer.fitment,
          oeNumbers: offer.oeNumbers,
          unit: offer.unit,
          rows: [],
        };
      }
      acc[key].rows.push(offer);
      return acc;
    }, {})
  );

  // Group cart by supplier
  const cartBySupplier = cart.reduce<Record<string, CartLine[]>>((acc, item) => {
    if (!acc[item.supplierKey]) acc[item.supplierKey] = [];
    acc[item.supplierKey].push(item);
    return acc;
  }, {});

  const configuredCount = statuses.filter((s) => s.configured).length;

  return (
    <div className="space-y-6">
      {/* Connected Supplier Plugins Status Bar */}
      <div className="bg-dark-900 border border-brand-500/25 rounded-3xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-400">
              Porównywarka Hurtowni B2B & Zamówienia Bezpośrednie
            </span>
            <h3 className="text-xl font-black text-white mt-0.5">
              Przeglądarka Części w Hurtowniach (API)
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {configuredCount > 0
                ? `Podłączonych wtyczek z kluczami API: ${configuredCount}. Pozostałe aktywne hurtownie działają w podglądzie symulacyjnym.`
                : "Tryb podglądu katalogu (DEMO) — dodaj klucze API hurtowni w Ustawieniach, aby pobierać ceny po swoich rabatach i wysyłać prawdziwe zamówienia B2B."}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenApiSettings}
            className="bg-dark-800 hover:bg-brand-500 text-brand-300 hover:text-dark-950 border border-brand-500/40 font-extrabold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 shrink-0 transition-all"
          >
            <Settings className="w-4 h-4" />
            <span>Konfiguruj klucze API hurtowni</span>
          </button>
        </div>

        {/* Supplier Filter Toggles */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] text-gray-400 font-semibold mr-1">Przeszukuj wtyczki:</span>
          {statuses.map((st) => {
            const active = selectedSuppliers.includes(st.key);
            return (
              <button
                key={st.key}
                type="button"
                onClick={() => toggleSupplierFilter(st.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-2 transition-all ${
                  active
                    ? "bg-brand-500/20 border-brand-500 text-white"
                    : "bg-dark-950 border-white/10 text-gray-400 hover:border-white/25"
                }`}
              >
                <span>{st.shortName}</span>
                <span
                  className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded-full ${
                    st.mode === "live"
                      ? "bg-emerald-500 text-dark-950"
                      : st.mode === "sandbox"
                      ? "bg-blue-500 text-white"
                      : "bg-dark-800 text-gray-400"
                  }`}
                >
                  {st.mode === "live" ? "LIVE" : st.mode === "sandbox" ? "SANDBOX" : "DEMO"}
                </span>
              </button>
            );
          })}
        </div>

        {liveNotes.length > 0 && (
          <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl px-3.5 py-2 text-[11px] text-blue-200 space-y-0.5">
            {liveNotes.map((n, i) => (
              <div key={i}>ℹ️ {n}</div>
            ))}
          </div>
        )}
      </div>

      {/* Search Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query, category);
        }}
        className="bg-dark-900 border border-white/10 rounded-3xl p-4 sm:p-5 space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-gray-500 absolute left-4 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Wpisz nazwę części, indeks SKU, numer OE (np. HU 7020 z, 5Q0698151B, olej 5W30, klocki)..."
              className="w-full bg-dark-950 border border-white/15 focus:border-brand-500 rounded-2xl pl-11 pr-4 py-3 text-xs sm:text-sm text-white outline-none"
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              runSearch(query, e.target.value);
            }}
            className="bg-dark-950 border border-white/15 rounded-2xl px-3.5 py-3 text-xs text-white outline-none"
          >
            <option value="all">Wszystkie kategorie</option>
            {INVENTORY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={loading}
            className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs sm:text-sm px-6 py-3 rounded-2xl flex items-center justify-center gap-2 shadow-lg transition-all"
          >
            {loading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Search className="w-4 h-4 stroke-[2.5]" />
            )}
            <span>Szukaj w hurtowniach</span>
          </button>
        </div>

        {/* Quick Search Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-gray-500 mr-1">Popularne:</span>
          {QUICK_SEARCH_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                setQuery(tag);
                runSearch(tag, "all");
                setCategory("all");
              }}
              className="text-[11px] bg-dark-950 hover:bg-brand-500/20 hover:text-brand-300 text-gray-300 border border-white/10 hover:border-brand-500/40 px-2.5 py-1 rounded-lg transition-all"
            >
              {tag}
            </button>
          ))}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
                runSearch("", "all");
              }}
              className="text-[11px] text-red-400 hover:underline ml-2"
            >
              Wyczyść filtr
            </button>
          )}
        </div>
      </form>

      {/* Main Split: Comparison Results (left) + Active B2B Cart (right) */}
      <div className="grid xl:grid-cols-12 gap-6 items-start">
        {/* Results Column */}
        <div className={`${cart.length > 0 ? "xl:col-span-8" : "xl:col-span-12"} space-y-4`}>
          {loading ? (
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-12 text-center space-y-3">
              <Sparkles className="w-8 h-8 text-brand-400 animate-spin mx-auto" />
              <p className="text-xs sm:text-sm text-gray-300 font-semibold">
                Odpytuję aktywne wtyczki hurtowni o stany magazynowe i ceny...
              </p>
            </div>
          ) : groupedByPart.length === 0 ? (
            <div className="bg-dark-900 border border-dashed border-white/15 rounded-3xl p-12 text-center space-y-2">
              <Package className="w-10 h-10 text-gray-600 mx-auto" />
              <p className="text-sm text-gray-400">
                Brak ofert dla wybranych filtrów. Włącz przynajmniej jedną hurtownię lub zmień frazę wyszukiwania.
              </p>
            </div>
          ) : (
            groupedByPart.map((group) => {
              const sortedRows = [...group.rows].sort((a, b) => a.priceNet - b.priceNet);
              const bestPrice = sortedRows[0]?.priceNet;
              const bestDeliveryRank = Math.min(...sortedRows.map((r) => r.deliveryRank));

              return (
                <div
                  key={`${group.sku}-${group.brand}`}
                  className="bg-dark-900 border border-white/10 rounded-3xl overflow-hidden shadow-xl"
                >
                  {/* Part Header */}
                  <div className="p-4 sm:p-5 bg-dark-800/70 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-black bg-brand-500 text-dark-950 px-2.5 py-0.5 rounded-lg">
                          {group.sku}
                        </span>
                        {group.brand && (
                          <span className="text-xs font-bold text-white bg-dark-950 border border-white/10 px-2.5 py-0.5 rounded-lg">
                            {group.brand}
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-brand-300 bg-brand-500/10 border border-brand-500/25 px-2 py-0.5 rounded-lg">
                          {group.category}
                        </span>
                      </div>
                      <h4 className="font-black text-white text-sm sm:text-base">{group.name}</h4>
                      <p className="text-[11px] text-gray-400 mt-0.5">{group.fitment}</p>
                      {group.oeNumbers.length > 0 && (
                        <div className="text-[10px] font-mono text-gray-500 mt-1">
                          OE / Zamienniki: {group.oeNumbers.join(" • ")}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Per-Supplier Comparison Rows */}
                  <div className="divide-y divide-white/5">
                    {sortedRows.map((offer) => {
                      const isCheapest = sortedRows.length > 1 && offer.priceNet === bestPrice;
                      const isFastest =
                        sortedRows.length > 1 && offer.deliveryRank === bestDeliveryRank;
                      const inCart = cart.find((c) => c.offerId === offer.offerId);

                      return (
                        <div
                          key={offer.offerId}
                          className="p-3.5 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-dark-800/30 transition-colors"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-white text-xs sm:text-sm">
                                {offer.supplierName}
                              </span>
                              <span
                                className={`text-[9px] uppercase font-black px-1.5 py-0.5 rounded-full ${
                                  offer.mode === "live"
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                    : offer.mode === "sandbox"
                                    ? "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                                    : "bg-dark-950 text-gray-400 border border-white/10"
                                }`}
                              >
                                {offer.mode.toUpperCase()}
                              </span>
                              {isCheapest && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full">
                                  <Award className="w-3 h-3" />
                                  <span>Najtaniej</span>
                                </span>
                              )}
                              {isFastest && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-black bg-brand-500/20 text-brand-300 border border-brand-500/40 px-2 py-0.5 rounded-full">
                                  <Zap className="w-3 h-3" />
                                  <span>Najszybsza dostawa</span>
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
                              <span className="flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-brand-400" />
                                <strong className="text-gray-200">{offer.deliveryEta}</strong>
                              </span>
                              <span>
                                Filia:{" "}
                                <strong
                                  className={
                                    offer.stockBranch > 0 ? "text-emerald-400" : "text-amber-400"
                                  }
                                >
                                  {offer.stockBranch} {offer.unit}
                                </strong>
                              </span>
                              <span>
                                Centrala:{" "}
                                <strong className="text-gray-200">
                                  {offer.stockCentral} {offer.unit}
                                </strong>
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between md:justify-end gap-4 shrink-0">
                            <div className="text-right">
                              <div className="text-sm sm:text-base font-black text-white">
                                {offer.priceNet.toFixed(2)} zł{" "}
                                <span className="text-[10px] font-normal text-gray-400">netto</span>
                              </div>
                              <div className="text-[11px] text-gray-400">
                                {offer.priceGross.toFixed(2)} zł brutto • klient ~
                                <strong className="text-emerald-400">
                                  {offer.suggestedSellPrice} zł
                                </strong>
                              </div>
                            </div>

                            {inCart ? (
                              <div className="flex items-center gap-1.5 bg-brand-500/15 border border-brand-500/40 rounded-xl p-1">
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(offer.offerId, -1)}
                                  className="w-7 h-7 rounded-lg bg-dark-900 hover:bg-dark-800 text-white flex items-center justify-center"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="w-7 text-center font-black text-xs text-brand-300">
                                  {inCart.quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQty(offer.offerId, 1)}
                                  className="w-7 h-7 rounded-lg bg-brand-500 text-dark-950 flex items-center justify-center"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => addToCart(offer)}
                                className="bg-dark-800 hover:bg-brand-500 text-brand-300 hover:text-dark-950 border border-brand-500/40 font-black text-xs px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all"
                              >
                                <ShoppingCart className="w-3.5 h-3.5" />
                                <span>Do koszyka</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Sticky B2B Cart Column (appears when at least 1 item is added) */}
        {cart.length > 0 && (
          <div className="xl:col-span-4 bg-dark-900 border border-brand-500/40 rounded-3xl p-5 space-y-4 sticky top-24 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h4 className="font-black text-white text-base flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-brand-400" />
                <span>Koszyk zamówień B2B ({cart.reduce((a, c) => a + c.quantity, 0)})</span>
              </h4>
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-[11px] text-gray-400 hover:text-red-400"
              >
                Wyczyść
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-400 mb-1">
                Uwagi do dostawy dla kierowcy / hurtowni:
              </label>
              <input
                type="text"
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
              />
            </div>

            <div className="space-y-4">
              {Object.entries(cartBySupplier).map(([supKey, lines]) => {
                const supName = lines[0]?.supplierName || supKey;
                const supMode = lines[0]?.mode || "demo";
                const sumNet = lines.reduce((acc, l) => acc + l.quantity * l.priceNet, 0);
                const sumGross = Math.round(sumNet * 1.23 * 100) / 100;

                return (
                  <div
                    key={supKey}
                    className="bg-dark-950 border border-white/10 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-black text-brand-400 text-xs">{supName}</span>
                      <span className="text-[10px] uppercase font-bold text-gray-400">
                        {supMode}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {lines.map((line) => (
                        <div
                          key={line.offerId}
                          className="flex items-start justify-between gap-2 text-xs pb-2 border-b border-white/5 last:border-0 last:pb-0"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-white truncate">{line.name}</div>
                            <div className="text-[11px] text-gray-400 font-mono">
                              {line.sku} • {line.quantity} × {line.priceNet.toFixed(2)} zł netto
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFromCart(line.offerId)}
                            className="text-gray-500 hover:text-red-400 p-0.5 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                      <span className="text-gray-400">Razem netto / brutto:</span>
                      <div className="text-right">
                        <strong className="text-white block">{sumNet.toFixed(2)} zł netto</strong>
                        <span className="text-[11px] text-emerald-400 font-bold">
                          {sumGross.toFixed(2)} zł brutto
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={placingSupplier === supKey}
                      onClick={() => handlePlaceOrderForSupplier(supKey as SupplierKey)}
                      className="w-full bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-dark-950 font-black text-xs py-2.5 rounded-xl flex items-center justify-center gap-1.5 shadow-lg transition-all"
                    >
                      <Truck className="w-4 h-4" />
                      <span>
                        {placingSupplier === supKey
                          ? "Wysyłanie zamówienia..."
                          : `Zamów w ${lines[0]?.supplierName.split(" ")[0]}`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Wholesale B2B Orders History + One-Click Receive Into Warehouse Stock */}
      <div className="bg-dark-900 border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4">
        <h4 className="font-black text-white text-base flex items-center gap-2">
          <Truck className="w-5 h-5 text-brand-400" />
          <span>Zamówienia wysłane do hurtowni ({orders.length})</span>
        </h4>

        {orders.length === 0 ? (
          <p className="text-xs text-gray-500">
            Brak zamówień z przeglądarki hurtowni. Dodaj części do koszyka powyżej i kliknij „Zamów”.
          </p>
        ) : (
          <div className="space-y-3">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="bg-dark-950 border border-white/10 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-black text-brand-400">
                      {ord.externalOrderNumber}
                    </span>
                    <span className="font-bold text-white">{ord.supplierName}</span>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        ord.receivedIntoStock === 1
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                      }`}
                    >
                      {ord.receivedIntoStock === 1
                        ? "Przyjęto na magazyn"
                        : "Zamówione (w drodze)"}
                    </span>
                    <span className="text-[10px] text-gray-500 uppercase">[{ord.mode}]</span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {ord.items.map((it, idx) => (
                      <span
                        key={idx}
                        className="bg-dark-900 border border-white/10 px-2 py-0.5 rounded-lg text-[11px] text-gray-200"
                      >
                        {it.quantity}× {it.name} ({it.sku})
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0 justify-between lg:justify-end">
                  <div className="text-right">
                    <div className="font-black text-white">{ord.totalGross.toFixed(2)} zł brutto</div>
                    <div className="text-[11px] text-gray-500">
                      {new Date(ord.createdAt).toLocaleString("pl-PL")}
                    </div>
                  </div>

                  {ord.receivedIntoStock === 1 ? (
                    <span className="inline-flex items-center gap-1 text-emerald-400 font-bold text-xs px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Na stanie</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={receivingOrderId === ord.id}
                      onClick={() => handleReceiveOrderIntoStock(ord.id)}
                      className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-dark-950 font-black text-xs px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow transition-all"
                    >
                      <ArrowDownToLine className="w-4 h-4" />
                      <span>
                        {receivingOrderId === ord.id
                          ? "Przyjmowanie..."
                          : "Przyjmij dostawę na magazyn"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
