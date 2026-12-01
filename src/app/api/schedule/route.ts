import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

function toMinutes(hhmm: string): number {
  const [h, m] = String(hhmm || "08:00")
    .split(":")
    .map(Number);
  return (h || 0) * 60 + (m || 0);
}

function fromMinutes(total: number): string {
  const h = Math.floor(total / 60) % 24;
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get("date");
    const bayParam = searchParams.get("bay");
    const durationParam = Number(searchParams.get("duration") || "60");

    const db = getDb();

    // Load schedule configuration from settings
    const settingsRows = db.prepare("SELECT key, value FROM settings").all() as {
      key: string;
      value: string;
    }[];
    const settings: Record<string, string> = {};
    for (const r of settingsRows) {
      settings[r.key] = r.value;
    }

    let bookingDays: number[] = [1, 2, 3, 4, 5, 6];
    try {
      bookingDays = JSON.parse(settings.bookingDaysJson || "[1,2,3,4,5,6]");
    } catch {
      bookingDays = [1, 2, 3, 4, 5, 6];
    }

    const config = {
      bookingStartTime: settings.bookingStartTime || "08:00",
      bookingEndTime: settings.bookingEndTime || "17:00",
      bookingSaturdayEndTime: settings.bookingSaturdayEndTime || "13:30",
      bookingSlotStepMinutes: Number(settings.bookingSlotStepMinutes || "30"),
      bookingDays,
    };

    const blocks = date
      ? db
          .prepare("SELECT * FROM schedule_blocks WHERE date = ? ORDER BY startTime ASC")
          .all(date)
      : db
          .prepare("SELECT * FROM schedule_blocks ORDER BY date DESC, startTime ASC")
          .all();

    // If a specific date is requested, compute exact slots availability for clients & panel
    let slots: {
      time: string;
      available: boolean;
      reason?: string;
    }[] = [];

    if (date) {
      const dateObj = new Date(`${date}T12:00:00`);
      const dayOfWeek = dateObj.getDay(); // 0=Sun, 1=Mon...6=Sat
      const isDayOpen = bookingDays.includes(dayOfWeek);

      if (isDayOpen) {
        const startMin = toMinutes(config.bookingStartTime);
        const endMin = toMinutes(
          dayOfWeek === 6 ? config.bookingSaturdayEndTime : config.bookingEndTime
        );
        const step = Math.max(15, config.bookingSlotStepMinutes || 30);
        const targetBay = bayParam ? Number(bayParam) : 0;

        const dayBlocks = blocks as any[];
        const dayAppointments = db
          .prepare(
            "SELECT * FROM appointments WHERE date = ? AND status != 'cancelled'"
          )
          .all(date) as any[];

        for (let t = startMin; t <= endMin; t += step) {
          const slotStart = t;
          const slotEnd = t + Math.max(30, durationParam || 60);
          const timeStr = fromMinutes(slotStart);

          // Check blocks (bay === 0 blocks whole workshop, or matching bay)
          const blockingEntry = dayBlocks.find((b) => {
            const bStart = toMinutes(b.startTime);
            const bEnd = toMinutes(b.endTime);
            const bayMatch = Number(b.bay) === 0 || (targetBay > 0 && Number(b.bay) === targetBay);
            return bayMatch && slotStart < bEnd && slotEnd > bStart;
          });

          if (blockingEntry) {
            slots.push({
              time: timeStr,
              available: false,
              reason: blockingEntry.reason || "Godzina zablokowana przez warsztat",
            });
            continue;
          }

          // Check existing appointments overlap on targetBay (or if all 3 bays are occupied)
          if (targetBay > 0) {
            const overlapping = dayAppointments.some((a) => {
              if (Number(a.bay || 1) !== targetBay) return false;
              const aStart = toMinutes(a.startTime);
              const aEnd = aStart + (Number(a.durationMinutes) || 60);
              return slotStart < aEnd && slotEnd > aStart;
            });
            slots.push({
              time: timeStr,
              available: !overlapping,
              reason: overlapping ? "Termin zajęty" : undefined,
            });
          } else {
            // Check how many bays are busy at this slot
            const busyBays = new Set<number>();
            for (const a of dayAppointments) {
              const aStart = toMinutes(a.startTime);
              const aEnd = aStart + (Number(a.durationMinutes) || 60);
              if (slotStart < aEnd && slotEnd > aStart) {
                busyBays.add(Number(a.bay || 1));
              }
            }
            const allBusy = busyBays.size >= 3;
            slots.push({
              time: timeStr,
              available: !allBusy,
              reason: allBusy ? "Wszystkie stanowiska zajęte" : undefined,
            });
          }
        }
      }
    }

    return NextResponse.json({ blocks, config, slots });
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

    if (action === "update_config") {
      const {
        bookingStartTime,
        bookingEndTime,
        bookingSaturdayEndTime,
        bookingSlotStepMinutes,
        bookingDays,
      } = body;

      const upsert = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
      if (bookingStartTime) upsert.run("bookingStartTime", String(bookingStartTime));
      if (bookingEndTime) upsert.run("bookingEndTime", String(bookingEndTime));
      if (bookingSaturdayEndTime)
        upsert.run("bookingSaturdayEndTime", String(bookingSaturdayEndTime));
      if (bookingSlotStepMinutes)
        upsert.run("bookingSlotStepMinutes", String(bookingSlotStepMinutes));
      if (Array.isArray(bookingDays)) {
        upsert.run("bookingDaysJson", JSON.stringify(bookingDays.map(Number)));
      }

      return NextResponse.json({ success: true });
    }

    if (action === "create_block") {
      const { date, startTime, endTime, bay, reason } = body;
      if (!date || !startTime || !endTime) {
        return NextResponse.json(
          { error: "Podaj datę oraz zakres godzin (od – do)." },
          { status: 400 }
        );
      }

      const res = db
        .prepare(
          `INSERT INTO schedule_blocks (date, startTime, endTime, bay, reason, createdAt)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          String(date),
          String(startTime),
          String(endTime),
          Number(bay) || 0,
          String(reason || "Blokada techniczna"),
          nowIso
        );

      const created = db
        .prepare("SELECT * FROM schedule_blocks WHERE id = ?")
        .get(res.lastInsertRowid);
      return NextResponse.json({ success: true, block: created });
    }

    return NextResponse.json({ error: "Nieznana akcja harmonogramu" }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Brak ID blokady" }, { status: 400 });
    }
    const db = getDb();
    db.prepare("DELETE FROM schedule_blocks WHERE id = ?").run(Number(id));
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
