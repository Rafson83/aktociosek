import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const clientId = searchParams.get("clientId");
    const db = getDb();

    if (clientId) {
      const client = db.prepare("SELECT * FROM clients WHERE id = ?").get(Number(clientId));
      const vehicles = db
        .prepare("SELECT * FROM vehicles WHERE clientId = ? ORDER BY id DESC")
        .all(Number(clientId));
      const repairsRaw = db
        .prepare("SELECT * FROM repairs WHERE clientId = ? ORDER BY date DESC, id DESC")
        .all(Number(clientId));
      const repairs = repairsRaw.map((r: any) => ({
        ...r,
        items: JSON.parse(r.itemsJson || "[]"),
      }));
      const appointmentsRaw = db
        .prepare("SELECT * FROM appointments WHERE clientId = ? ORDER BY date DESC, startTime ASC")
        .all(Number(clientId));
      const appointments = appointmentsRaw.map((a: any) => ({
        ...a,
        services: JSON.parse(a.servicesJson || "[]"),
      }));

      return NextResponse.json({ client, vehicles, repairs, appointments });
    }

    const clients = db.prepare("SELECT * FROM clients ORDER BY id DESC").all();
    const vehicles = db.prepare("SELECT * FROM vehicles ORDER BY id DESC").all();
    const repairsRaw = db.prepare("SELECT * FROM repairs ORDER BY date DESC, id DESC").all();

    const repairs = repairsRaw.map((r: any) => ({
      ...r,
      items: JSON.parse(r.itemsJson || "[]"),
    }));

    return NextResponse.json({ clients, vehicles, repairs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;
    const db = getDb();
    const nowIso = new Date().toISOString();

    if (action === "create_client") {
      const { name, phone, email, notes, password, vehicle } = body;
      const res = db
        .prepare(
          "INSERT INTO clients (name, phone, email, notes, password, createdAt) VALUES (?, ?, ?, ?, ?, ?)"
        )
        .run(name, phone, email || "", notes || "", password || "1234", nowIso);

      const clientId = res.lastInsertRowid;

      if (vehicle && vehicle.make && vehicle.model) {
        db.prepare(
          `INSERT INTO vehicles (
            clientId, make, model, year, plate, vin, engine, mileage,
            oilChangeDate, oilChangeMileage, oilIntervalKm,
            timingBeltDate, timingBeltMileage, timingIntervalKm, inspectionDate
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          clientId,
          vehicle.make,
          vehicle.model,
          Number(vehicle.year) || 2018,
          vehicle.plate || "",
          vehicle.vin || "",
          vehicle.engine || "",
          Number(vehicle.mileage) || 0,
          vehicle.oilChangeDate || "",
          Number(vehicle.oilChangeMileage) || 0,
          Number(vehicle.oilIntervalKm) || 12000,
          vehicle.timingBeltDate || "",
          Number(vehicle.timingBeltMileage) || 0,
          Number(vehicle.timingIntervalKm) || 100000,
          vehicle.inspectionDate || ""
        );
      }

      return NextResponse.json({ success: true, clientId });
    }

    if (action === "update_client") {
      const { id, name, phone, email, notes, password } = body;
      if (password) {
        db.prepare(
          "UPDATE clients SET name = ?, phone = ?, email = ?, notes = ?, password = ? WHERE id = ?"
        ).run(name, phone, email || "", notes || "", password, Number(id));
      } else {
        db.prepare("UPDATE clients SET name = ?, phone = ?, email = ?, notes = ? WHERE id = ?").run(
          name,
          phone,
          email || "",
          notes || "",
          Number(id)
        );
      }
      return NextResponse.json({ success: true });
    }

    if (action === "delete_client") {
      const { id } = body;
      db.prepare("DELETE FROM clients WHERE id = ?").run(Number(id));
      return NextResponse.json({ success: true });
    }

    if (action === "create_vehicle") {
      const {
        clientId,
        make,
        model,
        year,
        plate,
        vin,
        engine,
        mileage,
        oilChangeDate,
        oilChangeMileage,
        oilIntervalKm,
        timingBeltDate,
        timingBeltMileage,
        timingIntervalKm,
        inspectionDate,
      } = body;
      const res = db
        .prepare(
          `INSERT INTO vehicles (
            clientId, make, model, year, plate, vin, engine, mileage,
            oilChangeDate, oilChangeMileage, oilIntervalKm,
            timingBeltDate, timingBeltMileage, timingIntervalKm, inspectionDate
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          Number(clientId),
          make,
          model,
          Number(year) || 2020,
          plate || "",
          vin || "",
          engine || "",
          Number(mileage) || 0,
          oilChangeDate || "",
          Number(oilChangeMileage) || 0,
          Number(oilIntervalKm) || 12000,
          timingBeltDate || "",
          Number(timingBeltMileage) || 0,
          Number(timingIntervalKm) || 100000,
          inspectionDate || ""
        );
      return NextResponse.json({ success: true, vehicleId: res.lastInsertRowid });
    }

    if (action === "update_vehicle") {
      const {
        id,
        make,
        model,
        year,
        plate,
        vin,
        engine,
        mileage,
        oilChangeDate,
        oilChangeMileage,
        oilIntervalKm,
        timingBeltDate,
        timingBeltMileage,
        timingIntervalKm,
        inspectionDate,
      } = body;
      db.prepare(
        `UPDATE vehicles SET
          make = ?, model = ?, year = ?, plate = ?, vin = ?, engine = ?, mileage = ?,
          oilChangeDate = ?, oilChangeMileage = ?, oilIntervalKm = ?,
          timingBeltDate = ?, timingBeltMileage = ?, timingIntervalKm = ?, inspectionDate = ?
        WHERE id = ?`
      ).run(
        make,
        model,
        Number(year) || 2020,
        plate || "",
        vin || "",
        engine || "",
        Number(mileage) || 0,
        oilChangeDate || "",
        Number(oilChangeMileage) || 0,
        Number(oilIntervalKm) || 12000,
        timingBeltDate || "",
        Number(timingBeltMileage) || 0,
        Number(timingIntervalKm) || 100000,
        inspectionDate || "",
        Number(id)
      );
      return NextResponse.json({ success: true });
    }

    if (action === "delete_vehicle") {
      const { id } = body;
      db.prepare("DELETE FROM vehicles WHERE id = ?").run(Number(id));
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Nieznana akcja" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
