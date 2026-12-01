import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;
    const db = getDb();
    const nowIso = new Date().toISOString();

    // Admin or Staff Login (Michał Ciosek or active Employee PIN)
    if (action === "admin_login") {
      const { pin } = body;
      const cleanPin = String(pin || "").trim();
      const row = db.prepare("SELECT value FROM settings WHERE key = 'adminPin'").get() as
        | { value: string }
        | undefined;
      const expectedPin = row?.value || "1234";

      if (cleanPin === expectedPin) {
        const ownerRow = db.prepare("SELECT value FROM settings WHERE key = 'ownerName'").get() as
          | { value: string }
          | undefined;
        const avatarRow = db.prepare("SELECT value FROM settings WHERE key = 'adminAvatar'").get() as
          | { value: string }
          | undefined;
        return NextResponse.json({
          success: true,
          role: "admin",
          ownerName: ownerRow?.value || "Michał Ciosek",
          userRoleTitle: "Administrator / Właściciel",
          avatar: avatarRow?.value || "",
        });
      }

      // Check active employee PINs
      const emp = db
        .prepare("SELECT * FROM employees WHERE pin = ? AND active = 1")
        .get(cleanPin) as any;
      if (emp) {
        return NextResponse.json({
          success: true,
          role: "employee",
          ownerName: emp.name,
          userRoleTitle: emp.role,
          employeeId: emp.id,
          avatar: emp.avatar || "",
        });
      }

      return NextResponse.json(
        { error: "Nieprawidłowy kod PIN (domyślny PIN administratora: 1234)" },
        { status: 401 }
      );
    }

    // Client Login (by phone or email + password)
    if (action === "client_login") {
      const { identifier, password } = body;
      const cleanId = String(identifier || "").trim().toLowerCase();
      const cleanPhone = cleanId.replace(/\s+/g, "");

      const clients = db.prepare("SELECT * FROM clients").all() as any[];
      const matched = clients.find((c) => {
        const cEmail = String(c.email || "").trim().toLowerCase();
        const cPhone = String(c.phone || "").replace(/\s+/g, "");
        return (cEmail && cEmail === cleanId) || (cPhone && cPhone === cleanPhone);
      });

      if (!matched) {
        return NextResponse.json(
          { error: "Nie znaleziono klienta o podanym numerze telefonu lub adresie e-mail." },
          { status: 404 }
        );
      }

      const expectedPass = matched.password || "1234";
      if (String(password || "").trim() !== expectedPass) {
        return NextResponse.json(
          { error: "Nieprawidłowe hasło do konta klienta (dla kont przykładowych: 1234)." },
          { status: 401 }
        );
      }

      return NextResponse.json({
        success: true,
        client: {
          id: matched.id,
          name: matched.name,
          phone: matched.phone,
          email: matched.email,
        },
      });
    }

    // Client Registration
    if (action === "client_register") {
      const { name, phone, email, password, vehicle } = body;
      if (!name || !phone) {
        return NextResponse.json(
          { error: "Podaj imię i nazwisko oraz numer telefonu." },
          { status: 400 }
        );
      }

      const res = db
        .prepare(
          "INSERT INTO clients (name, phone, email, notes, password, createdAt) VALUES (?, ?, ?, ?, ?, ?)"
        )
        .run(
          name.trim(),
          phone.trim(),
          (email || "").trim(),
          "Konto zarejestrowane w Panelu Klienta",
          (password || "1234").trim(),
          nowIso
        );

      const clientId = Number(res.lastInsertRowid);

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
          Number(vehicle.year) || 2020,
          vehicle.plate || "",
          vehicle.vin || "",
          vehicle.engine || "",
          Number(vehicle.mileage) || 0,
          vehicle.oilChangeDate || "",
          Number(vehicle.oilChangeMileage) || 0,
          12000,
          vehicle.timingBeltDate || "",
          Number(vehicle.timingBeltMileage) || 0,
          100000,
          vehicle.inspectionDate || ""
        );
      }

      return NextResponse.json({
        success: true,
        client: {
          id: clientId,
          name: name.trim(),
          phone: phone.trim(),
          email: (email || "").trim(),
        },
      });
    }

    return NextResponse.json({ error: "Nieznana akcja autoryzacji" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
