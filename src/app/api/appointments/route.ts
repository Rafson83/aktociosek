import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    const db = getDb();

    let rows;
    if (date) {
      rows = db.prepare("SELECT * FROM appointments WHERE date = ? ORDER BY startTime ASC, bay ASC").all(date);
    } else {
      rows = db.prepare("SELECT * FROM appointments ORDER BY date DESC, startTime ASC").all();
    }

    const appointments = rows.map((r: any) => ({
      ...r,
      services: JSON.parse(r.servicesJson || "[]"),
    }));

    return NextResponse.json({ appointments });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      clientId,
      vehicleId,
      clientName,
      clientPhone,
      vehicleInfo,
      date,
      startTime,
      durationMinutes,
      bay,
      status,
      services,
      estimatedCost,
      notes,
      source,
    } = body;

    const db = getDb();
    const nowIso = new Date().toISOString();

    const servicesList = Array.isArray(services) ? services : [];
    const totalDuration =
      Number(durationMinutes) ||
      servicesList.reduce((acc: number, s: any) => acc + (Number(s.durationMinutes) || 30), 0) ||
      60;
    const totalCost =
      Number(estimatedCost) ||
      servicesList.reduce((acc: number, s: any) => acc + (Number(s.price) || 0), 0) ||
      0;

    const stmt = db.prepare(`
      INSERT INTO appointments (clientId, vehicleId, clientName, clientPhone, vehicleInfo, date, startTime, durationMinutes, bay, status, servicesJson, estimatedCost, notes, source, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      clientId ? Number(clientId) : null,
      vehicleId ? Number(vehicleId) : null,
      clientName || "Klient",
      clientPhone || "",
      vehicleInfo || "Samochód osobowy",
      date || nowIso.split("T")[0],
      startTime || "09:00",
      totalDuration,
      Number(bay) || 1,
      status || "confirmed",
      JSON.stringify(servicesList),
      totalCost,
      notes || "",
      source || "panel",
      nowIso
    );

    const created: any = db.prepare("SELECT * FROM appointments WHERE id = ?").get(result.lastInsertRowid);
    return NextResponse.json({
      appointment: {
        ...created,
        services: JSON.parse(created.servicesJson || "[]"),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
      clientId,
      vehicleId,
      clientName,
      clientPhone,
      vehicleInfo,
      date,
      startTime,
      durationMinutes,
      bay,
      status,
      services,
      estimatedCost,
      notes,
    } = body;

    const db = getDb();
    const servicesList = Array.isArray(services) ? services : [];

    db.prepare(`
      UPDATE appointments
      SET clientId = ?, vehicleId = ?, clientName = ?, clientPhone = ?, vehicleInfo = ?,
          date = ?, startTime = ?, durationMinutes = ?, bay = ?, status = ?,
          servicesJson = ?, estimatedCost = ?, notes = ?
      WHERE id = ?
    `).run(
      clientId ? Number(clientId) : null,
      vehicleId ? Number(vehicleId) : null,
      clientName,
      clientPhone,
      vehicleInfo,
      date,
      startTime,
      Number(durationMinutes) || 60,
      Number(bay) || 1,
      status || "confirmed",
      JSON.stringify(servicesList),
      Number(estimatedCost) || 0,
      notes || "",
      Number(id)
    );

    const updated: any = db.prepare("SELECT * FROM appointments WHERE id = ?").get(Number(id));
    return NextResponse.json({
      appointment: {
        ...updated,
        services: JSON.parse(updated.servicesJson || "[]"),
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Brak ID wizyty" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM appointments WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
