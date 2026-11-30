import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = getDb();
    const logs = db.prepare("SELECT * FROM mail_logs ORDER BY id DESC LIMIT 100").all();
    return NextResponse.json({ logs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { recipients, reminderType, subject, messageTemplate } = body;
    // recipients: Array of { clientId, vehicleId, name, email, phone, vehicleInfo, customSubject, customBody }
    const db = getDb();
    const nowIso = new Date().toISOString();

    const insertLog = db.prepare(`
      INSERT INTO mail_logs (clientId, vehicleId, recipientName, recipientEmail, recipientPhone, vehicleInfo, reminderType, subject, body, status, sentAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const list = Array.isArray(recipients) ? recipients : [];
    let sentCount = 0;

    for (const r of list) {
      insertLog.run(
        r.clientId ? Number(r.clientId) : null,
        r.vehicleId ? Number(r.vehicleId) : null,
        r.name || "Klient",
        r.email || "brak-email@autociosek.pl",
        r.phone || "",
        r.vehicleInfo || "",
        reminderType || "oil_service",
        r.customSubject || subject || "Przypomnienie serwisowe – Auto Ciosek",
        r.customBody || messageTemplate || "",
        "sent",
        nowIso
      );
      sentCount++;
    }

    const logs = db.prepare("SELECT * FROM mail_logs ORDER BY id DESC LIMIT 100").all();
    return NextResponse.json({ success: true, sentCount, logs });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
