import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      clientId,
      vehicleId,
      date,
      mileage,
      title,
      diagnosis,
      recommendations,
      items,
      status,
    } = body;

    const db = getDb();
    const nowIso = new Date().toISOString();
    const itemList = Array.isArray(items) ? items : [];

    let partsTotal = 0;
    let laborTotal = 0;
    for (const item of itemList) {
      const lineTotal = (Number(item.qty) || 1) * (Number(item.unitPrice) || 0);
      if (item.type === "part") {
        partsTotal += lineTotal;
      } else {
        laborTotal += lineTotal;
      }
    }
    const totalCost = partsTotal + laborTotal;

    const res = db
      .prepare(`
        INSERT INTO repairs (clientId, vehicleId, date, mileage, title, diagnosis, recommendations, itemsJson, partsTotal, laborTotal, totalCost, status, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        Number(clientId),
        Number(vehicleId),
        date || nowIso.split("T")[0],
        Number(mileage) || 0,
        title || "Naprawa serwisowa",
        diagnosis || "",
        recommendations || "",
        JSON.stringify(itemList),
        partsTotal,
        laborTotal,
        totalCost,
        status || "completed",
        nowIso
      );

    if (mileage && Number(mileage) > 0) {
      db.prepare("UPDATE vehicles SET mileage = MAX(mileage, ?) WHERE id = ?").run(
        Number(mileage),
        Number(vehicleId)
      );
    }

    return NextResponse.json({ success: true, repairId: res.lastInsertRowid });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
      date,
      mileage,
      title,
      diagnosis,
      recommendations,
      items,
      status,
    } = body;

    const db = getDb();
    const itemList = Array.isArray(items) ? items : [];

    let partsTotal = 0;
    let laborTotal = 0;
    for (const item of itemList) {
      const lineTotal = (Number(item.qty) || 1) * (Number(item.unitPrice) || 0);
      if (item.type === "part") {
        partsTotal += lineTotal;
      } else {
        laborTotal += lineTotal;
      }
    }
    const totalCost = partsTotal + laborTotal;

    db.prepare(`
      UPDATE repairs
      SET date = ?, mileage = ?, title = ?, diagnosis = ?, recommendations = ?,
          itemsJson = ?, partsTotal = ?, laborTotal = ?, totalCost = ?, status = ?
      WHERE id = ?
    `).run(
      date,
      Number(mileage) || 0,
      title,
      diagnosis || "",
      recommendations || "",
      JSON.stringify(itemList),
      partsTotal,
      laborTotal,
      totalCost,
      status || "completed",
      Number(id)
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Brak ID naprawy" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM repairs WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
