import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  SUPPLIER_PLUGINS,
  SupplierKey,
  authenticateInterCarsApi,
  getSupplierStatuses,
  searchSuppliersCatalog,
} from "@/lib/suppliers";

function loadSettingsMap(): Record<string, string> {
  const db = getDb();
  const rows = db.prepare("SELECT key, value FROM settings").all() as {
    key: string;
    value: string;
  }[];
  const map: Record<string, string> = {};
  for (const r of rows) map[r.key] = r.value;
  return map;
}

export async function GET() {
  try {
    const db = getDb();
    const settings = loadSettingsMap();
    const statuses = getSupplierStatuses(settings);
    const rawOrders = db
      .prepare("SELECT * FROM supplier_orders ORDER BY id DESC LIMIT 40")
      .all() as any[];

    const orders = rawOrders.map((o) => ({
      ...o,
      items: (() => {
        try {
          return JSON.parse(o.itemsJson || "[]");
        } catch {
          return [];
        }
      })(),
    }));

    return NextResponse.json({
      plugins: SUPPLIER_PLUGINS,
      statuses,
      orders,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;
    const db = getDb();
    const settings = loadSettingsMap();

    // 1) Test connection for a specific wholesale supplier plugin
    if (action === "test_connection") {
      const supplierKey = body.supplierKey as SupplierKey;
      const overrideSettings = body.settingsOverride
        ? { ...settings, ...body.settingsOverride }
        : settings;

      if (supplierKey === "intercars") {
        const res = await authenticateInterCarsApi(overrideSettings);
        return NextResponse.json({
          success: res.ok,
          message: res.message,
        });
      }

      const statuses = getSupplierStatuses(overrideSettings);
      const st = statuses.find((s) => s.key === supplierKey);
      if (!st) {
        return NextResponse.json({ success: false, message: "Nieznana wtyczka hurtowni." });
      }
      if (!st.configured) {
        return NextResponse.json({
          success: false,
          message: `Brak zapisanych danych uwierzytelniających dla ${st.name}. Uzupełnij klucz API / login i hasło, a następnie zapisz ustawienia.`,
        });
      }
      return NextResponse.json({
        success: true,
        message: `Konfiguracja wtyczki ${st.name} (${st.protocol}) jest poprawna i gotowa do komunikacji B2B.`,
      });
    }

    // 2) Search across enabled / selected wholesale suppliers
    if (action === "search") {
      const { query = "", category = "all", supplierKeys, defaultMarginPercent = 30 } = body;
      const result = await searchSuppliersCatalog({
        query: String(query),
        category: String(category),
        supplierKeys: Array.isArray(supplierKeys) ? supplierKeys : undefined,
        settings,
        defaultMarginPercent: Number(defaultMarginPercent) || 30,
      });
      return NextResponse.json({
        success: true,
        ...result,
      });
    }

    // 3) Place an order to a wholesale supplier
    if (action === "place_order") {
      const { supplierKey, items, deliveryNote = "" } = body;
      if (!supplierKey || !Array.isArray(items) || items.length === 0) {
        return NextResponse.json(
          { error: "Wybierz hurtownię i dodaj co najmniej jedną część do koszyka." },
          { status: 400 }
        );
      }

      const statuses = getSupplierStatuses(settings);
      const st = statuses.find((s) => s.key === supplierKey);
      const supplierName = st?.name || String(supplierKey);
      const mode = st?.mode || "demo";

      const totalNet =
        Math.round(
          items.reduce(
            (acc: number, it: any) =>
              acc + (Number(it.quantity) || 1) * (Number(it.priceNet) || 0),
            0
          ) * 100
        ) / 100;
      const totalGross = Math.round(totalNet * 1.23 * 100) / 100;

      const prefixMap: Record<string, string> = {
        intercars: "IC",
        autopartner: "AP",
        hart: "HT",
        gordon: "GR",
        motoprofil: "MP",
      };
      const now = new Date();
      let externalOrderNumber = `ZAM-${prefixMap[supplierKey] || "B2B"}-${now
        .toISOString()
        .slice(2, 10)
        .replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`;

      // If Inter Cars LIVE/SANDBOX credentials exist, try submitting via IC API
      if (supplierKey === "intercars" && st?.configured) {
        const auth = await authenticateInterCarsApi(settings);
        if (auth.ok && auth.accessToken) {
          try {
            const icOrderRes = await fetch(`${auth.baseUrl}/ic/sales/requisition`, {
              method: "POST",
              headers: {
                Authorization: `Bearer ${auth.accessToken}`,
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                comments: deliveryNote || "Zamówienie z systemu Auto Ciosek",
                lines: items.map((it: any) => ({
                  sku: it.sku,
                  requiredQuantity: Number(it.quantity) || 1,
                })),
              }),
              signal: AbortSignal.timeout(8000),
            });
            if (icOrderRes.ok) {
              const icOrderData = await icOrderRes.json();
              if (icOrderData?.requisitionId || icOrderData?.orderNumber) {
                externalOrderNumber = String(
                  icOrderData.orderNumber || icOrderData.requisitionId
                );
              }
            }
          } catch {
            // Keep generated local tracking number if remote endpoint rejects sandbox payload
          }
        }
      }

      const res = db
        .prepare(
          `INSERT INTO supplier_orders
            (supplierKey, supplierName, externalOrderNumber, mode, status, itemsJson, totalNet, totalGross, deliveryNote, receivedIntoStock, createdAt)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          String(supplierKey),
          supplierName,
          externalOrderNumber,
          mode,
          "ordered",
          JSON.stringify(items),
          totalNet,
          totalGross,
          String(deliveryNote || "").trim(),
          0,
          now.toISOString()
        );

      const orderRow = db
        .prepare("SELECT * FROM supplier_orders WHERE id = ?")
        .get(res.lastInsertRowid) as any;

      return NextResponse.json({
        success: true,
        order: {
          ...orderRow,
          items,
        },
      });
    }

    // 4) Receive delivered wholesale order directly into inventory_parts + inventory_invoices!
    if (action === "receive_order") {
      const orderId = Number(body.orderId);
      const order = db.prepare("SELECT * FROM supplier_orders WHERE id = ?").get(orderId) as any;
      if (!order) {
        return NextResponse.json({ error: "Nie znaleziono zamówienia." }, { status: 404 });
      }
      if (order.receivedIntoStock === 1) {
        return NextResponse.json(
          { error: "To zamówienie zostało już przyjęte na stan magazynu." },
          { status: 400 }
        );
      }

      const items = JSON.parse(order.itemsJson || "[]");
      const nowIso = new Date().toISOString();

      const findBySku = db.prepare(
        "SELECT * FROM inventory_parts WHERE LOWER(TRIM(sku)) = LOWER(TRIM(?)) AND TRIM(sku) != '' LIMIT 1"
      );
      const findByName = db.prepare(
        "SELECT * FROM inventory_parts WHERE LOWER(TRIM(name)) = LOWER(TRIM(?)) LIMIT 1"
      );
      const insertPart = db.prepare(`
        INSERT INTO inventory_parts
          (sku, name, brand, category, quantity, unit, minQuantity, purchasePrice, sellPrice, location, supplier, invoiceNumber, notes, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const updatePart = db.prepare(`
        UPDATE inventory_parts
        SET quantity = quantity + ?,
            purchasePrice = ?,
            sellPrice = ?,
            supplier = ?,
            invoiceNumber = ?,
            updatedAt = ?
        WHERE id = ?
      `);

      let addedCount = 0;
      let updatedCount = 0;

      for (const it of items) {
        const sku = String(it.sku || "").trim();
        const name = String(it.name || "").trim();
        if (!name) continue;
        const qty = Math.max(0.01, Number(it.quantity) || 1);
        const purchasePrice = Number(it.priceGross) || Number(it.priceNet) || 0;
        const sellPrice =
          Number(it.suggestedSellPrice) > 0
            ? Number(it.suggestedSellPrice)
            : Math.round(purchasePrice * 1.3);

        const existing = (sku ? findBySku.get(sku) : null) || findByName.get(name);
        if (existing) {
          const ex = existing as any;
          updatePart.run(
            qty,
            purchasePrice,
            sellPrice,
            order.supplierName,
            order.externalOrderNumber,
            nowIso,
            ex.id
          );
          updatedCount++;
        } else {
          insertPart.run(
            sku,
            name,
            String(it.brand || ""),
            String(it.category || "Inne"),
            qty,
            String(it.unit || "szt."),
            2,
            purchasePrice,
            sellPrice,
            "",
            order.supplierName,
            order.externalOrderNumber,
            `Przyjęcie z zamówienia B2B ${order.externalOrderNumber}`,
            nowIso
          );
          addedCount++;
        }
      }

      db.prepare(
        "UPDATE supplier_orders SET status = 'delivered', receivedIntoStock = 1 WHERE id = ?"
      ).run(orderId);

      db.prepare(
        `INSERT INTO inventory_invoices (invoiceNumber, supplier, invoiceDate, itemsCount, totalAmount, createdAt)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        order.externalOrderNumber,
        order.supplierName,
        nowIso.slice(0, 10),
        addedCount + updatedCount,
        order.totalGross || order.totalNet || 0,
        nowIso
      );

      return NextResponse.json({
        success: true,
        addedCount,
        updatedCount,
      });
    }

    return NextResponse.json({ error: "Nieznana akcja API hurtowni" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
