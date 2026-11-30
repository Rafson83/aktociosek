import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const services = db.prepare("SELECT * FROM services ORDER BY category, id ASC").all();
    return NextResponse.json({ services });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { category, name, description, priceFrom, priceTo, durationMinutes, popular } = body;
    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO services (category, name, description, priceFrom, priceTo, durationMinutes, popular)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      category || "Mechanika Pojazdowa",
      name,
      description || "",
      Number(priceFrom) || 0,
      Number(priceTo) || Number(priceFrom) || 0,
      Number(durationMinutes) || 60,
      popular ? 1 : 0
    );
    const created = db.prepare("SELECT * FROM services WHERE id = ?").get(result.lastInsertRowid);
    return NextResponse.json({ service: created });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, category, name, description, priceFrom, priceTo, durationMinutes, popular } = body;
    const db = getDb();
    db.prepare(`
      UPDATE services
      SET category = ?, name = ?, description = ?, priceFrom = ?, priceTo = ?, durationMinutes = ?, popular = ?
      WHERE id = ?
    `).run(
      category,
      name,
      description || "",
      Number(priceFrom) || 0,
      Number(priceTo) || 0,
      Number(durationMinutes) || 30,
      popular ? 1 : 0,
      Number(id)
    );
    const updated = db.prepare("SELECT * FROM services WHERE id = ?").get(Number(id));
    return NextResponse.json({ service: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Brak ID usługi" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM services WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
