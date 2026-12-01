import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const parts = db
      .prepare("SELECT * FROM inventory_parts ORDER BY category ASC, name ASC")
      .all();
    const invoices = db
      .prepare("SELECT * FROM inventory_invoices ORDER BY id DESC LIMIT 30")
      .all();
    return NextResponse.json({ parts, invoices });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const db = getDb();
    const nowIso = new Date().toISOString();

    // Bulk import parsed invoice line items into parts inventory (smart upsert by SKU or exact name)
    if (body.action === "import_invoice") {
      const { invoiceNumber, supplier, invoiceDate, items } = body;
      if (!Array.isArray(items) || items.length === 0) {
        return NextResponse.json(
          { error: "Brak pozycji do zaimportowania z faktury." },
          { status: 400 }
        );
      }

      let addedCount = 0;
      let updatedCount = 0;
      let totalAmount = 0;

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
            brand = CASE WHEN ? != '' THEN ? ELSE brand END,
            category = CASE WHEN ? != '' THEN ? ELSE category END,
            supplier = CASE WHEN ? != '' THEN ? ELSE supplier END,
            invoiceNumber = CASE WHEN ? != '' THEN ? ELSE invoiceNumber END,
            updatedAt = ?
        WHERE id = ?
      `);

      for (const raw of items) {
        const name = String(raw.name || "").trim();
        if (!name) continue;
        const sku = String(raw.sku || "").trim();
        const brand = String(raw.brand || "").trim();
        const category = String(raw.category || "Inne").trim();
        const qty = Math.max(0.01, Number(raw.quantity) || 1);
        const unit = String(raw.unit || "szt.").trim();
        const purchasePrice = Math.max(0, Number(raw.purchasePrice) || 0);
        const sellPrice =
          Number(raw.sellPrice) > 0
            ? Number(raw.sellPrice)
            : Math.round(purchasePrice * 1.3);
        const location = String(raw.location || "").trim();
        const itemSupplier = String(supplier || raw.supplier || "").trim();
        const itemInvNo = String(invoiceNumber || "").trim();

        totalAmount += qty * purchasePrice;

        const existing = (sku ? findBySku.get(sku) : null) || findByName.get(name);
        if (existing) {
          const ex = existing as any;
          updatePart.run(
            qty,
            purchasePrice > 0 ? purchasePrice : ex.purchasePrice,
            sellPrice > 0 ? sellPrice : ex.sellPrice,
            brand,
            brand,
            category,
            category,
            itemSupplier,
            itemSupplier,
            itemInvNo,
            itemInvNo,
            nowIso,
            ex.id
          );
          updatedCount++;
        } else {
          insertPart.run(
            sku,
            name,
            brand,
            category,
            qty,
            unit,
            Number(raw.minQuantity) || 2,
            purchasePrice,
            sellPrice,
            location,
            itemSupplier,
            itemInvNo,
            String(raw.notes || (itemInvNo ? `Przyjęcie z faktury ${itemInvNo}` : "")),
            nowIso
          );
          addedCount++;
        }
      }

      db.prepare(
        `INSERT INTO inventory_invoices (invoiceNumber, supplier, invoiceDate, itemsCount, totalAmount, createdAt)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(
        String(invoiceNumber || `FV-${nowIso.slice(0, 10)}`).trim(),
        String(supplier || "Dostawca części").trim(),
        String(invoiceDate || nowIso.slice(0, 10)).trim(),
        addedCount + updatedCount,
        Math.round(totalAmount * 100) / 100,
        nowIso
      );

      return NextResponse.json({
        success: true,
        addedCount,
        updatedCount,
        totalAmount: Math.round(totalAmount * 100) / 100,
      });
    }

    // Standard single part creation
    const {
      sku,
      name,
      brand,
      category,
      quantity,
      unit,
      minQuantity,
      purchasePrice,
      sellPrice,
      location,
      supplier,
      invoiceNumber,
      notes,
    } = body;

    if (!name || !String(name).trim()) {
      return NextResponse.json({ error: "Podaj nazwę części." }, { status: 400 });
    }

    const res = db
      .prepare(
        `INSERT INTO inventory_parts
          (sku, name, brand, category, quantity, unit, minQuantity, purchasePrice, sellPrice, location, supplier, invoiceNumber, notes, updatedAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(sku || "").trim(),
        String(name).trim(),
        String(brand || "").trim(),
        String(category || "Inne").trim(),
        Number(quantity) || 0,
        String(unit || "szt.").trim(),
        Number(minQuantity) || 2,
        Number(purchasePrice) || 0,
        Number(sellPrice) || Math.round((Number(purchasePrice) || 0) * 1.3),
        String(location || "").trim(),
        String(supplier || "").trim(),
        String(invoiceNumber || "").trim(),
        String(notes || "").trim(),
        nowIso
      );

    const part = db.prepare("SELECT * FROM inventory_parts WHERE id = ?").get(res.lastInsertRowid);
    return NextResponse.json({ success: true, part });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const db = getDb();
    const nowIso = new Date().toISOString();

    // Quick stock adjustment (+1 / -1 / custom delta)
    if (body.action === "adjust_quantity") {
      const id = Number(body.id);
      const delta = Number(body.delta) || 0;
      const existing = db.prepare("SELECT * FROM inventory_parts WHERE id = ?").get(id) as any;
      if (!existing) {
        return NextResponse.json({ error: "Nie znaleziono części." }, { status: 404 });
      }
      const nextQty = Math.max(0, Math.round((Number(existing.quantity) + delta) * 100) / 100);
      db.prepare("UPDATE inventory_parts SET quantity = ?, updatedAt = ? WHERE id = ?").run(
        nextQty,
        nowIso,
        id
      );
      const updated = db.prepare("SELECT * FROM inventory_parts WHERE id = ?").get(id);
      return NextResponse.json({ success: true, part: updated });
    }

    const {
      id,
      sku,
      name,
      brand,
      category,
      quantity,
      unit,
      minQuantity,
      purchasePrice,
      sellPrice,
      location,
      supplier,
      invoiceNumber,
      notes,
    } = body;

    db.prepare(
      `UPDATE inventory_parts
       SET sku = ?, name = ?, brand = ?, category = ?, quantity = ?, unit = ?, minQuantity = ?,
           purchasePrice = ?, sellPrice = ?, location = ?, supplier = ?, invoiceNumber = ?, notes = ?, updatedAt = ?
       WHERE id = ?`
    ).run(
      String(sku || "").trim(),
      String(name || "").trim(),
      String(brand || "").trim(),
      String(category || "Inne").trim(),
      Number(quantity) || 0,
      String(unit || "szt.").trim(),
      Number(minQuantity) || 2,
      Number(purchasePrice) || 0,
      Number(sellPrice) || 0,
      String(location || "").trim(),
      String(supplier || "").trim(),
      String(invoiceNumber || "").trim(),
      String(notes || "").trim(),
      nowIso,
      Number(id)
    );

    const part = db.prepare("SELECT * FROM inventory_parts WHERE id = ?").get(Number(id));
    return NextResponse.json({ success: true, part });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Brak ID części" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM inventory_parts WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
