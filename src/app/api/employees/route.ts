import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const employees = db.prepare("SELECT * FROM employees ORDER BY active DESC, id ASC").all();
    return NextResponse.json({ employees });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, role, phone, email, specialty, assignedBay, pin, active, hiredAt, avatar } = body;
    if (!name || !role) {
      return NextResponse.json(
        { error: "Podaj imię i nazwisko oraz stanowisko pracownika." },
        { status: 400 }
      );
    }
    const db = getDb();
    const nowIso = new Date().toISOString();
    const res = db
      .prepare(
        `INSERT INTO employees (name, role, phone, email, specialty, assignedBay, pin, active, hiredAt, avatar, createdAt)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        String(name).trim(),
        String(role).trim(),
        String(phone || "").trim(),
        String(email || "").trim(),
        String(specialty || "").trim(),
        Number(assignedBay) || 1,
        String(pin || "").trim(),
        active === false ? 0 : 1,
        String(hiredAt || nowIso.split("T")[0]),
        String(avatar || ""),
        nowIso
      );
    const employee = db.prepare("SELECT * FROM employees WHERE id = ?").get(res.lastInsertRowid);
    return NextResponse.json({ success: true, employee });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, name, role, phone, email, specialty, assignedBay, pin, active, hiredAt, avatar } = body;
    const db = getDb();
    db.prepare(
      `UPDATE employees
       SET name = ?, role = ?, phone = ?, email = ?, specialty = ?, assignedBay = ?, pin = ?, active = ?, hiredAt = ?, avatar = ?
       WHERE id = ?`
    ).run(
      String(name).trim(),
      String(role).trim(),
      String(phone || "").trim(),
      String(email || "").trim(),
      String(specialty || "").trim(),
      Number(assignedBay) || 1,
      String(pin || "").trim(),
      active ? 1 : 0,
      String(hiredAt || ""),
      String(avatar || ""),
      Number(id)
    );
    const employee = db.prepare("SELECT * FROM employees WHERE id = ?").get(Number(id));
    return NextResponse.json({ success: true, employee });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Brak ID pracownika" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM employees WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
