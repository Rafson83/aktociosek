import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

function normalizePl(str: string): string {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l");
}

function getRelativeDate(text: string, fallbackDate: string): string {
  const norm = normalizePl(text);
  const explicitMatch = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (explicitMatch) return explicitMatch[1];

  const today = new Date();
  if (norm.includes("pojutrze")) {
    today.setDate(today.getDate() + 2);
    return today.toISOString().split("T")[0];
  }
  if (norm.includes("jutro")) {
    today.setDate(today.getDate() + 1);
    return today.toISOString().split("T")[0];
  }
  if (norm.includes("dzis") || norm.includes("dzisiaj")) {
    return today.toISOString().split("T")[0];
  }
  return fallbackDate || today.toISOString().split("T")[0];
}

function padTime(raw: string): string {
  const clean = raw.replace(".", ":").trim();
  if (/^\d{1,2}$/.test(clean)) {
    return `${clean.padStart(2, "0")}:00`;
  }
  const [h, m] = clean.split(":");
  return `${String(Number(h) || 0).padStart(2, "0")}:${String(Number(m) || 0).padStart(2, "0")}`;
}

function findBestVehicle(text: string, vehicles: any[], clients: any[], explicitVehicleId?: number) {
  if (explicitVehicleId) {
    const found = vehicles.find((v) => Number(v.id) === Number(explicitVehicleId));
    if (found) return found;
  }
  const norm = normalizePl(text);
  let best: any = null;
  let bestScore = 0;

  for (const v of vehicles) {
    let score = 0;
    const plateNorm = normalizePl(v.plate).replace(/\s+/g, "");
    const textNoSpaces = norm.replace(/\s+/g, "");
    if (plateNorm && plateNorm.length >= 4 && textNoSpaces.includes(plateNorm)) score += 10;
    if (v.vin && normalizePl(v.vin).length >= 6 && textNoSpaces.includes(normalizePl(v.vin)))
      score += 12;

    const makeNorm = normalizePl(v.make);
    const modelNorm = normalizePl(v.model);
    if (makeNorm && norm.includes(makeNorm)) score += 4;
    if (modelNorm) {
      const modelTokens = modelNorm.split(/\s+/).filter((t) => t.length >= 2);
      for (const tok of modelTokens) {
        if (norm.includes(tok)) score += 3;
      }
    }

    const owner = clients.find((c) => Number(c.id) === Number(v.clientId));
    if (owner) {
      const ownerTokens = normalizePl(owner.name)
        .split(/\s+/)
        .filter((t) => t.length >= 3);
      for (const tok of ownerTokens) {
        // Handle Polish declension roots (first 5 chars, e.g. Kowalski -> kowal)
        const root = tok.length >= 5 ? tok.slice(0, 5) : tok;
        if (norm.includes(root)) score += 4;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = v;
    }
  }
  return bestScore >= 3 ? best : null;
}

function findBestAppointment(text: string, appointments: any[], selectedDate: string) {
  const norm = normalizePl(text);
  const targetDate = getRelativeDate(text, selectedDate);
  const candidates = appointments.filter((a) => a.date === targetDate);
  const pool = candidates.length > 0 ? candidates : appointments;

  let best: any = null;
  let bestScore = 0;

  for (const a of pool) {
    let score = a.date === targetDate ? 1 : 0;
    const infoNorm = normalizePl(`${a.clientName} ${a.vehicleInfo}`);
    const tokens = infoNorm
      .replace(/[()]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3);

    for (const tok of tokens) {
      const root = tok.length >= 5 ? tok.slice(0, 5) : tok;
      if (norm.includes(root)) score += 4;
    }

    if (a.startTime && norm.includes(a.startTime)) score += 3;

    if (score > bestScore) {
      bestScore = score;
      best = a;
    }
  }

  return bestScore >= 4 ? best : null;
}

function recalcRepairTotals(items: any[]) {
  let partsTotal = 0;
  let laborTotal = 0;
  for (const it of items) {
    const line = (Number(it.qty) || 1) * (Number(it.unitPrice) || 0);
    if (it.type === "part") partsTotal += line;
    else laborTotal += line;
  }
  return { partsTotal, laborTotal, totalCost: partsTotal + laborTotal };
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      message = "",
      imageBase64 = "",
      imageMimeType = "image/jpeg",
      selectedDate,
      selectedVehicleId,
      confirmOdometerMileage,
      ocrMileage,
      ocrConfidence,
      ocrMethod,
      ocrCandidates,
      croppedPreviewUrl,
    } = body;

    const db = getDb();
    const nowIso = new Date().toISOString();
    const todayStr = nowIso.split("T")[0];
    const activeDate = selectedDate || todayStr;

    const clients = db.prepare("SELECT * FROM clients ORDER BY id DESC").all() as any[];
    const vehicles = db.prepare("SELECT * FROM vehicles ORDER BY id DESC").all() as any[];
    const appointments = db
      .prepare("SELECT * FROM appointments ORDER BY date DESC, startTime ASC")
      .all() as any[];
    const repairs = db.prepare("SELECT * FROM repairs ORDER BY date DESC, id DESC").all() as any[];
    const settingsRows = db.prepare("SELECT key, value FROM settings").all() as {
      key: string;
      value: string;
    }[];
    const settings: Record<string, string> = {};
    for (const r of settingsRows) settings[r.key] = r.value;

    const apiKey = settings.geminiApiKey || process.env.GEMINI_API_KEY || "";

    // =========================================================================
    // 1. DIRECT ODOMETER CONFIRMATION (from inline confirmation card after photo)
    // =========================================================================
    if (confirmOdometerMileage && Number(confirmOdometerMileage) > 0) {
      const targetVehicle = findBestVehicle(
        message,
        vehicles,
        clients,
        selectedVehicleId ? Number(selectedVehicleId) : undefined
      );

      if (!targetVehicle) {
        return NextResponse.json({
          reply:
            "Wybierz najpierw konkretny samochód z listy na górze czatu (lub wpisz markę / nr rejestracyjny), abym wiedział któremu pojazdowi zapisać przebieg.",
          dataChanged: false,
        });
      }

      const newMileage = Math.round(Number(confirmOdometerMileage));
      const oldMileage = Number(targetVehicle.mileage) || 0;
      db.prepare("UPDATE vehicles SET mileage = ? WHERE id = ?").run(
        newMileage,
        Number(targetVehicle.id)
      );

      // Also update today's / latest repair mileage if present
      const latestRepair = repairs.find((r) => Number(r.vehicleId) === Number(targetVehicle.id));
      let repairUpdatedNote = "";
      if (latestRepair && latestRepair.date === todayStr) {
        db.prepare("UPDATE repairs SET mileage = ? WHERE id = ?").run(
          newMileage,
          Number(latestRepair.id)
        );
        repairUpdatedNote = `\n• Zaktualizowano też przebieg w dzisiejszej karcie naprawy **#${latestRepair.id}**.`;
      }

      const oilNext =
        (Number(targetVehicle.oilChangeMileage) || 0) +
        (Number(targetVehicle.oilIntervalKm) || 12000);
      const kmLeftOil = targetVehicle.oilChangeMileage ? oilNext - newMileage : null;
      const oilAlert =
        kmLeftOil !== null && kmLeftOil <= 1500
          ? `\n⚠️ **Alert olejowy:** ${
              kmLeftOil <= 0
                ? `Przekroczono interwał wymiany oleju o ${Math.abs(kmLeftOil).toLocaleString("pl-PL")} km!`
                : `Do kolejnej wymiany oleju zostało tylko ${kmLeftOil.toLocaleString("pl-PL")} km.`
            }`
          : "";

      return NextResponse.json({
        reply: `✅ **Przebieg zaktualizowany na podstawie zdjęcia licznika!**\n\n🚗 Pojazd: **${targetVehicle.make} ${targetVehicle.model} (${targetVehicle.plate})**\n📊 Poprzedni stan: **${oldMileage.toLocaleString("pl-PL")} km** → Nowy stan: **${newMileage.toLocaleString("pl-PL")} km**${repairUpdatedNote}${oilAlert}`,
        dataChanged: true,
        actionTaken: "odometer_updated",
      });
    }

    // =========================================================================
    // 2. ODOMETER PHOTO UPLOAD (7-segment LCD OCR + Gemini Vision OCR + Safe Verify)
    // =========================================================================
    if (imageBase64 && String(imageBase64).length > 50) {
      const targetVehicle = findBestVehicle(
        message,
        vehicles,
        clients,
        selectedVehicleId ? Number(selectedVehicleId) : undefined
      );

      // Extract explicit mileage typed by Michał — strictly ignore dates (2026-12-01) and 4-digit years (1990-2035)!
      const strippedText = String(message || "")
        .replace(/\b20\d{2}[-./]\d{1,2}[-./]\d{1,2}\b/g, " ")
        .replace(/\b\d{1,2}[-./]\d{1,2}[-./]20\d{2}\b/g, " ");
      const explicitKmMatch = strippedText.match(/\b(\d{4,7})\s*km\b/i);
      const longNumberMatch = strippedText.match(/\b(\d{5,7})\b/);

      let detectedMileage: number | null = null;
      let ocrNote = "";

      if (explicitKmMatch) {
        const val = Number(explicitKmMatch[1]);
        if (!(val >= 1990 && val <= 2035)) {
          detectedMileage = val;
          ocrNote = "Przebieg podany w opisie przy zdjęciu";
        }
      } else if (longNumberMatch) {
        detectedMileage = Number(longNumberMatch[1]);
        ocrNote = "Przebieg podany w opisie przy zdjęciu";
      }

      // If Gemini API Key is configured, use Gemini 2.5 Flash Vision with strict ODO-only prompt
      if (!detectedMileage && apiKey && apiKey.trim().length > 15) {
        try {
          const cleanBase64 = String(imageBase64).replace(/^data:image\/\w+;base64,/, "");
          const vehicleHint = targetVehicle
            ? `Poprzedni znany przebieg tego auta to ${targetVehicle.mileage} km.`
            : "";
          const visionRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [
                  {
                    role: "user",
                    parts: [
                      {
                        text: `Jesteś precyzyjnym czytnikiem liczników samochodowych (odometrów). Odczytaj WYŁĄCZNIE główny, całkowity przebieg (total / ODO) z wyświetlacza LCD lub cyfrowego (zazwyczaj 5 lub 6 cyfr, np. 264659). BEZWZGLĘDNIE IGNORUJ: liczby ze skali prędkościomierza (20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220), wskaźnik temperatury (110, 90), datę/rok (np. 2026) oraz licznik dzienny TRIP z kropką. ${vehicleHint} Zwróć WYŁĄCZNIE poprawny JSON: {"mileage": 264659, "confidence": "high", "note": "Odczyt z ekranu LCD (total)"}. Jeśli nie da się odczytać, ustaw mileage na null.`,
                      },
                      {
                        inline_data: {
                          mime_type: imageMimeType || "image/jpeg",
                          data: cleanBase64,
                        },
                      },
                    ],
                  },
                ],
              }),
            }
          );

          if (visionRes.ok) {
            const vData = await visionRes.json();
            const rawText = vData?.candidates?.[0]?.content?.parts?.[0]?.text || "";
            const jsonMatch = rawText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]);
              const parsedNum = Math.round(Number(parsed.mileage));
              if (parsedNum > 0 && !(parsedNum >= 1990 && parsedNum <= 2035)) {
                detectedMileage = parsedNum;
                ocrNote = parsed.note || "Odczyt automatyczny Gemini 2.5 Vision";
              }
            }
          }
        } catch {
          // Fall through to local 7-segment OCR result
        }
      }

      // Use local 7-segment LCD + Tesseract browser OCR reading if Gemini wasn't used
      if (!detectedMileage && ocrMileage && Number(ocrMileage) > 0) {
        const val = Math.round(Number(ocrMileage));
        if (!(val >= 1990 && val <= 2035)) {
          detectedMileage = val;
          ocrNote = `Lokalny skaner OCR (${ocrMethod || "7-segment LCD"}, pewność ${Math.round(
            Number(ocrConfidence) || 50
          )}%)`;
        }
      }

      const oldMileage = targetVehicle ? Number(targetVehicle.mileage) || 0 : 0;
      const isSuspiciousLower = Boolean(
        targetVehicle && detectedMileage && oldMileage > 0 && detectedMileage < oldMileage
      );

      // Always return the fast 1-click verification card with the cropped LCD zoom preview
      // so Michał sees the exact zoomed digits next to the recognized number before saving!
      const headerLine = detectedMileage
        ? `📸 **Odczytano stan licznika: ${detectedMileage.toLocaleString("pl-PL")} km**`
        : "📸 **Odebrałem zdjęcie licznika** – nie udało się jednoznacznie odczytać cyfr.";

      const vehicleLine = targetVehicle
        ? `\n🚗 Pojazd: **${targetVehicle.make} ${targetVehicle.model} (${targetVehicle.plate})** (obecnie w bazie: **${oldMileage.toLocaleString("pl-PL")} km**)`
        : "\n🚗 Wybierz poniżej pojazd, któremu chcesz zapisać przebieg.";

      const warningLine = isSuspiciousLower
        ? `\n⚠️ **Uwaga:** Odczytany przebieg (**${detectedMileage?.toLocaleString("pl-PL")} km**) jest niższy niż obecny w bazie (**${oldMileage.toLocaleString("pl-PL")} km**). Sprawdź wycinek licznika poniżej przed zapisem!`
        : "";

      const noteLine = ocrNote ? `\n🤖 *${ocrNote}*` : "";

      return NextResponse.json({
        reply: `${headerLine}${vehicleLine}${warningLine}${noteLine}\n\nSprawdź powiększony wycinek okienka licznika poniżej i kliknij **Zapisz** (lub skoryguj cyfrę, jeśli na desce był odblask):`,
        pendingOdometer: {
          vehicleId: targetVehicle ? targetVehicle.id : vehicles[0]?.id || null,
          suggestedMileage: detectedMileage || (targetVehicle ? oldMileage : 0),
          croppedPreviewUrl: croppedPreviewUrl || "",
          candidates: Array.isArray(ocrCandidates) ? ocrCandidates : [],
        },
        dataChanged: false,
      });
    }

    // =========================================================================
    // 3. TEXT / VOICE COMMAND PARSING (Polish Workshop Commands)
    // =========================================================================
    const text = String(message || "").trim();
    const norm = normalizePl(text);

    if (!text) {
      return NextResponse.json({
        reply: "Napisz lub podyktuj głosowo polecenie (np. zablokuj godzinę, wydłuż wizytę, dodaj część do karty naprawy lub wyślij zdjęcie licznika).",
        dataChanged: false,
      });
    }

    // --- A) BLOCK TIME IN CALENDAR ---
    if (
      (norm.includes("zablokuj") || norm.includes("blokada") || norm.includes("blokuj")) &&
      !norm.includes("odblokuj")
    ) {
      const targetDate = getRelativeDate(text, activeDate);
      const timeMatches = (text.match(/\b\d{1,2}(?::|\.)\d{2}\b/g) || []).map((m) => padTime(m));
      let startTime = timeMatches[0] || "";
      let endTime = timeMatches[1] || "";

      if (!startTime) {
        const hourRange = text.match(/od\s+(\d{1,2})\s*(?:do|-)\s*(\d{1,2})/i);
        if (hourRange) {
          startTime = padTime(hourRange[1]);
          endTime = padTime(hourRange[2]);
        }
      }

      if (norm.includes("caly dzien") || (!startTime && !endTime)) {
        startTime = "08:00";
        endTime = "18:00";
      } else if (startTime && !endTime) {
        const [h, m] = startTime.split(":").map(Number);
        endTime = `${String(Math.min(20, h + 1)).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      }

      let bay = 0; // 0 = cały warsztat
      const bayMatch = norm.match(/stanowisk\w*\s*(\d)/);
      if (bayMatch) bay = Number(bayMatch[1]);
      else if (norm.includes("mechanik")) bay = 1;
      else if (norm.includes("wulkanizacj") || norm.includes("opon")) bay = 2;
      else if (norm.includes("geometri") || norm.includes("zbieznosc")) bay = 3;

      let reason = "Blokada z Tech Chata";
      const reasonDash = text.match(/(?:-|–|powod:|powód:|bo\s+)(.+)$/i);
      if (reasonDash && reasonDash[1].trim().length > 2) {
        reason = reasonDash[1].trim();
      } else if (norm.includes("przerwa")) reason = "Przerwa techniczna";
      else if (norm.includes("urlop")) reason = "Urlop / nieobecność";
      else if (norm.includes("czesci")) reason = "Wyjazd po części";

      db.prepare(
        `INSERT INTO schedule_blocks (date, startTime, endTime, bay, reason, createdAt)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(targetDate, startTime, endTime, bay, reason, nowIso);

      const bayLabel =
        bay === 0
          ? "Cały warsztat (wszystkie 3 stanowiska)"
          : `Stanowisko #${bay}`;

      return NextResponse.json({
        reply: `🔒 **Zablokowałem termin w kalendarzu!**\n\n📅 Data: **${targetDate}**\n⏰ Zakres godzin: **${startTime} – ${endTime}**\n🏗️ Zakres: **${bayLabel}**\n📝 Powód: *${reason}*\n\nKlienci na stronie głównej nie będą już mogli rezerwować wizyt w tym oknie.`,
        dataChanged: true,
        actionTaken: "block_created",
        focusDate: targetDate,
      });
    }

    // --- B) UNBLOCK TIME IN CALENDAR ---
    if (norm.includes("odblokuj") || norm.includes("usun blokad")) {
      const targetDate = getRelativeDate(text, activeDate);
      const timeMatch = text.match(/\b(\d{1,2}(?::|\.)\d{2})\b/);
      let deletedCount = 0;

      if (timeMatch) {
        const t = padTime(timeMatch[1]);
        const res = db
          .prepare("DELETE FROM schedule_blocks WHERE date = ? AND startTime = ?")
          .run(targetDate, t);
        deletedCount = Number(res.changes || 0);
      } else {
        const res = db.prepare("DELETE FROM schedule_blocks WHERE date = ?").run(targetDate);
        deletedCount = Number(res.changes || 0);
      }

      return NextResponse.json({
        reply:
          deletedCount > 0
            ? `🔓 **Odblokowałem terminarz!** Usunięto **${deletedCount}** blokad(ę) w dniu **${targetDate}**. Godziny są znów otwarte do umawiania wizyt.`
            : `Nie znalazłem aktywnych blokad do usunięcia w dniu **${targetDate}**.`,
        dataChanged: deletedCount > 0,
        actionTaken: "block_removed",
      });
    }

    // --- C) CONFIGURE CLIENT BOOKING HOURS ---
    if (
      (norm.includes("godziny umawiania") ||
        norm.includes("okna umawiania") ||
        norm.includes("przyjmowania wizyt") ||
        norm.includes("godziny rezerwacji")) &&
      (norm.includes("ustaw") || norm.includes("zmien"))
    ) {
      const timeMatches = (text.match(/\b\d{1,2}(?::|\.)\d{2}\b/g) || []).map((m) => padTime(m));
      if (timeMatches.length >= 2) {
        const upsert = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
        upsert.run("bookingStartTime", timeMatches[0]);
        upsert.run("bookingEndTime", timeMatches[1]);

        return NextResponse.json({
          reply: `🗓️ **Zaktualizowałem godziny umawiania wizyt dla klientów!**\n\nNowy przedział dostępny w kalendarzu rezerwacji online: **${timeMatches[0]} – ${timeMatches[1]}** (Pon–Pt).`,
          dataChanged: true,
          actionTaken: "booking_hours_updated",
        });
      }
    }

    // --- D) UPDATE APPOINTMENT DURATION OR MOVE APPOINTMENT ---
    if (
      norm.includes("wydluz") ||
      norm.includes("skroc") ||
      norm.includes("zmien czas") ||
      norm.includes("czas naprawy") ||
      norm.includes("przenies wizyt") ||
      norm.includes("przesun") ||
      norm.includes("oznacz wizyt")
    ) {
      const appt = findBestAppointment(text, appointments, activeDate);
      if (!appt) {
        return NextResponse.json({
          reply:
            "Nie mogłem dopasować wizyty w kalendarzu. Podaj nazwisko klienta lub model auta z terminarza (np. *„Wydłuż wizytę Kowalskiego o 30 minut”* lub *„Przenieś Passata na 14:00”*).",
          dataChanged: false,
        });
      }

      let newDuration = Number(appt.durationMinutes) || 60;
      let newStartTime = appt.startTime;
      let newBay = Number(appt.bay) || 1;
      let newStatus = appt.status;
      const changes: string[] = [];

      // Duration adjustments: "wydłuż o 30 min", "skróć o 15 min", "na 120 minut", "o 1.5 godz"
      const deltaMinMatch = norm.match(/(?:wydluz|dodaj|przedluz|zwieksz).*?(\d+)\s*(?:min|m\b)/);
      const shortenMinMatch = norm.match(/(?:skroc|zmniejsz|odejmij).*?(\d+)\s*(?:min|m\b)/);
      const setMinMatch = norm.match(/(?:na|czas\s+naprawy.*?na)\s*(\d+)\s*(?:min|m\b)/);
      const deltaHourMatch = norm.match(/(?:wydluz|dodaj).*?(\d+(?:[.,]\d+)?)\s*(?:godz|h\b)/);

      if (deltaMinMatch) {
        newDuration += Number(deltaMinMatch[1]);
        changes.push(`wydłużono czas o +${deltaMinMatch[1]} min (nowy czas: **${newDuration} min**)`);
      } else if (deltaHourMatch) {
        const mins = Math.round(Number(deltaHourMatch[1].replace(",", ".")) * 60);
        newDuration += mins;
        changes.push(`wydłużono czas o +${mins} min (nowy czas: **${newDuration} min**)`);
      } else if (shortenMinMatch) {
        newDuration = Math.max(15, newDuration - Number(shortenMinMatch[1]));
        changes.push(`skrócono czas o -${shortenMinMatch[1]} min (nowy czas: **${newDuration} min**)`);
      } else if (setMinMatch) {
        newDuration = Math.max(15, Number(setMinMatch[1]));
        changes.push(`zmieniono przewidywany czas naprawy na **${newDuration} min**`);
      }

      // Move start time
      const timeMatch = text.match(/na\s+(?:godz\.?\s*)?(\d{1,2}[:.]\d{2})/i);
      if (timeMatch) {
        newStartTime = padTime(timeMatch[1]);
        changes.push(`przeniesiono godzinę startu na **${newStartTime}**`);
      }

      // Move bay
      const bayMatch = norm.match(/stanowisk\w*\s*(\d)/);
      if (bayMatch) {
        newBay = Number(bayMatch[1]);
        changes.push(`przeniesiono na **Stanowisko #${newBay}**`);
      }

      // Change status
      if (norm.includes("zakoncz") || norm.includes("gotow")) {
        newStatus = "completed";
        changes.push(`zmieniono status na **Zakończone**`);
      } else if (norm.includes("w trakcie") || norm.includes("rozpocz")) {
        newStatus = "in_progress";
        changes.push(`zmieniono status na **W trakcie pracy**`);
      }

      if (changes.length === 0) {
        return NextResponse.json({
          reply: `Znalazłem wizytę **${appt.clientName} – ${appt.vehicleInfo}** (${appt.date}, ${appt.startTime}, ${appt.durationMinutes} min). Napisz dokładnie co zmienić, np. *„wydłuż o 30 min”* lub *„przenieś na 14:30”*.`,
          dataChanged: false,
        });
      }

      db.prepare(
        `UPDATE appointments
         SET startTime = ?, durationMinutes = ?, bay = ?, status = ?
         WHERE id = ?`
      ).run(newStartTime, newDuration, newBay, newStatus, Number(appt.id));

      return NextResponse.json({
        reply: `🛠️ **Zaktualizowałem wizytę w terminarzu!**\n\n🚗 **${appt.vehicleInfo}** (${appt.clientName}, ${appt.date})\n• ${changes.join("\n• ")}`,
        dataChanged: true,
        actionTaken: "appointment_updated",
        focusDate: appt.date,
      });
    }

    // --- E) VERBAL REPAIR CARD EDITING (Add Part/Labor, Diagnosis, Recommendations, New Card) ---
    if (
      norm.includes("karta naprawy") ||
      norm.includes("karty naprawy") ||
      norm.includes("karcie naprawy") ||
      norm.includes("karty") ||
      norm.includes("kosztorys") ||
      norm.includes("diagnoz") ||
      norm.includes("zaleceni") ||
      (norm.includes("dopisz") && (norm.includes("czesc") || norm.includes("robocizn"))) ||
      (norm.includes("dodaj") && (norm.includes("czesc") || norm.includes("robocizn")))
    ) {
      const targetVehicle = findBestVehicle(
        text,
        vehicles,
        clients,
        selectedVehicleId ? Number(selectedVehicleId) : undefined
      );

      if (!targetVehicle) {
        return NextResponse.json({
          reply:
            "Nie rozpoznałem pojazdu do edycji karty naprawy. Wybierz auto na górze Tech Chata lub podaj jego markę/nr rej. (np. *„Dodaj do karty naprawy Audi A4 część: Filtr oleju Mann 65 zł”*).",
          dataChanged: false,
        });
      }

      let targetRepair = repairs.find((r) => Number(r.vehicleId) === Number(targetVehicle.id));

      // Create brand new repair card if explicitly asked OR if vehicle has none yet
      if (norm.includes("utworz") || norm.includes("nowa kart") || norm.includes("zaloz kart") || !targetRepair) {
        const titleMatch = text.match(/:\s*(.+)$/);
        const title = titleMatch ? titleMatch[1].trim() : "Nowe zlecenie serwisowe (Tech Chat)";
        const res = db
          .prepare(
            `INSERT INTO repairs (clientId, vehicleId, date, mileage, title, diagnosis, recommendations, itemsJson, partsTotal, laborTotal, totalCost, status, createdAt)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            Number(targetVehicle.clientId),
            Number(targetVehicle.id),
            todayStr,
            Number(targetVehicle.mileage) || 0,
            title,
            "",
            "",
            "[]",
            0,
            0,
            0,
            "in_progress",
            nowIso
          );

        if (norm.includes("utworz") || norm.includes("nowa kart") || norm.includes("zaloz kart")) {
          return NextResponse.json({
            reply: `📋 **Utworzyłem nową kartę naprawy #${res.lastInsertRowid}!**\n\n🚗 Pojazd: **${targetVehicle.make} ${targetVehicle.model} (${targetVehicle.plate})**\n📝 Zakres: **${title}**\n📊 Przebieg: **${Number(targetVehicle.mileage).toLocaleString("pl-PL")} km**\n\nMożesz teraz dyktować części, robociznę, diagnozę i zalecenia do tej karty!`,
            dataChanged: true,
            actionTaken: "repair_created",
            focusClientId: Number(targetVehicle.clientId),
          });
        }
        targetRepair = db.prepare("SELECT * FROM repairs WHERE id = ?").get(res.lastInsertRowid);
      }

      // 1) Update Diagnosis
      if (norm.includes("diagnoz")) {
        const contentMatch = text.match(/(?:diagnoz[aęy]?\s*(?:w\s+karcie.*?)?(?::|na|to)\s*)(.+)$/i);
        const newDiag = contentMatch ? contentMatch[1].trim() : text;
        const combined = targetRepair.diagnosis
          ? `${targetRepair.diagnosis}\n${newDiag}`
          : newDiag;
        db.prepare("UPDATE repairs SET diagnosis = ? WHERE id = ?").run(
          combined,
          Number(targetRepair.id)
        );
        return NextResponse.json({
          reply: `🩺 **Uzupełniłem diagnozę w karcie naprawy #${targetRepair.id} (${targetVehicle.make} ${targetVehicle.model})!**\n\n📝 Dopisana diagnoza: *„${newDiag}”*`,
          dataChanged: true,
          actionTaken: "repair_diagnosis_updated",
          focusClientId: Number(targetVehicle.clientId),
        });
      }

      // 2) Update Recommendations
      if (norm.includes("zaleceni")) {
        const contentMatch = text.match(/(?:zaleceni[ae]?\s*(?:do\s+karty.*?)?(?::|na|to)\s*)(.+)$/i);
        const newRec = contentMatch ? contentMatch[1].trim() : text;
        const combined = targetRepair.recommendations
          ? `${targetRepair.recommendations} ${newRec}`
          : newRec;
        db.prepare("UPDATE repairs SET recommendations = ? WHERE id = ?").run(
          combined,
          Number(targetRepair.id)
        );
        return NextResponse.json({
          reply: `💡 **Dopisałem zalecenie serwisowe w karcie naprawy #${targetRepair.id} (${targetVehicle.make} ${targetVehicle.model})!**\n\n📝 Zalecenie: *„${newRec}”*`,
          dataChanged: true,
          actionTaken: "repair_recommendations_updated",
          focusClientId: Number(targetVehicle.clientId),
        });
      }

      // 3) Add Part or Labor Line Item to Repair Cost Estimate
      const isPart = norm.includes("czesc");
      const itemType: "part" | "labor" = isPart ? "part" : "labor";

      // Extract price (e.g. "65 zł", "150zl", "po 180 zł")
      const priceMatch = text.match(/(\d+(?:[.,]\d+)?)\s*(?:zl|zł|pln)/i);
      const unitPrice = priceMatch ? Number(priceMatch[1].replace(",", ".")) : 0;

      // Extract quantity (e.g. "2 szt", "4 sztuki")
      const qtyMatch = text.match(/(\d+)\s*(?:szt|sztuk|sztuki|litr)/i);
      const qty = qtyMatch ? Number(qtyMatch[1]) : 1;

      // Extract item name cleanly
      let itemName = "";
      const colonMatch = text.match(/:\s*(.+)$/);
      if (colonMatch) {
        itemName = colonMatch[1]
          .replace(/(\d+)\s*(?:szt|sztuk|sztuki|litr\w*)/gi, "")
          .replace(/(?:po\s*)?(\d+(?:[.,]\d+)?)\s*(?:zl|zł|pln)/gi, "")
          .replace(/\s+/g, " ")
          .trim();
      } else {
        itemName = text
          .replace(/.*?(?:cz[eę][sś][cć]|robocizn[aęy]|us[lł]ug[aę])\s*/i, "")
          .replace(/(\d+)\s*(?:szt|sztuk|sztuki|litr\w*)/gi, "")
          .replace(/(?:po\s*)?(\d+(?:[.,]\d+)?)\s*(?:zl|zł|pln)/gi, "")
          .replace(/\s+/g, " ")
          .trim();
      }

      if (!itemName) {
        itemName = isPart ? "Część zamienna (z Tech Chata)" : "Robocizna dodatkowa (z Tech Chata)";
      }

      const items = JSON.parse(targetRepair.itemsJson || "[]");
      items.push({
        id: String(Date.now()),
        type: itemType,
        name: itemName,
        qty,
        unitPrice,
      });
      const totals = recalcRepairTotals(items);

      db.prepare(
        `UPDATE repairs
         SET itemsJson = ?, partsTotal = ?, laborTotal = ?, totalCost = ?
         WHERE id = ?`
      ).run(
        JSON.stringify(items),
        totals.partsTotal,
        totals.laborTotal,
        totals.totalCost,
        Number(targetRepair.id)
      );

      return NextResponse.json({
        reply: `🧾 **Zaktualizowałem kartę naprawy #${targetRepair.id} (${targetVehicle.make} ${targetVehicle.model})!**\n\n• Dodano (${itemType === "part" ? "Część" : "Robocizna"}): **${itemName}** — ${qty} szt. × **${unitPrice} zł**\n• Nowa suma części: **${totals.partsTotal} zł** | Robocizna: **${totals.laborTotal} zł**\n• **Nowy koszt całkowity karty: ${totals.totalCost} zł**`,
        dataChanged: true,
        actionTaken: "repair_item_added",
        focusClientId: Number(targetVehicle.clientId),
      });
    }

    // --- F) VERBAL MILEAGE UPDATE ---
    if (norm.includes("przebieg") || norm.includes("licznik")) {
      const targetVehicle = findBestVehicle(
        text,
        vehicles,
        clients,
        selectedVehicleId ? Number(selectedVehicleId) : undefined
      );
      const kmMatch = text.match(/\b(\d{4,7})\b/);

      if (targetVehicle && kmMatch) {
        const newMileage = Number(kmMatch[1]);
        const oldMileage = Number(targetVehicle.mileage) || 0;
        db.prepare("UPDATE vehicles SET mileage = ? WHERE id = ?").run(
          newMileage,
          Number(targetVehicle.id)
        );
        return NextResponse.json({
          reply: `📊 **Zaktualizowałem stan licznika!**\n\n🚗 **${targetVehicle.make} ${targetVehicle.model} (${targetVehicle.plate})**\n• Poprzedni przebieg: **${oldMileage.toLocaleString("pl-PL")} km** → Nowy przebieg: **${newMileage.toLocaleString("pl-PL")} km**`,
          dataChanged: true,
          actionTaken: "mileage_updated",
        });
      }
    }

    // --- G) DAILY SCHEDULE BRIEFING ---
    if (
      norm.includes("plan dnia") ||
      norm.includes("jak wyglada") ||
      norm.includes("podsumowanie") ||
      norm.includes("terminarz")
    ) {
      const targetDate = getRelativeDate(text, activeDate);
      const dayAppts = appointments.filter((a) => a.date === targetDate && a.status !== "cancelled");
      const dayBlocks = db
        .prepare("SELECT * FROM schedule_blocks WHERE date = ? ORDER BY startTime ASC")
        .all(targetDate) as any[];

      const apptList =
        dayAppts.length > 0
          ? dayAppts
              .map(
                (a) =>
                  `• **${a.startTime}** (${a.durationMinutes} min, Stanowisko #${a.bay}) – **${a.vehicleInfo}** (${a.clientName})`
              )
              .join("\n")
          : "• Brak zapisanych wizyt na ten dzień.";

      const blockList =
        dayBlocks.length > 0
          ? `\n\n🔒 **Aktywne blokady godzin:**\n${dayBlocks
              .map(
                (b) =>
                  `• **${b.startTime}–${b.endTime}** (${
                    Number(b.bay) === 0 ? "Cały warsztat" : `Stanowisko #${b.bay}`
                  }) – ${b.reason}`
              )
              .join("\n")}`
          : "";

      return NextResponse.json({
        reply: `📅 **Plan warsztatu na dzień ${targetDate} (${dayAppts.length} wizyt):**\n\n${apptList}${blockList}`,
        dataChanged: false,
      });
    }

    // --- DEFAULT HELPFUL GUIDE ---
    return NextResponse.json({
      reply: `Jestem Twoim **Tech Chatem Warsztatowym**, Michał! Możesz do mnie pisać, dyktować głosowo 🎙️ lub wrzucać zdjęcia liczników 📸. Przykładowe komendy:\n\n• **Kalendarz & blokady:** *„Zablokuj dzisiaj od 12:00 do 14:00 na stanowisku 1 – przerwa”* albo *„Ustaw godziny umawiania od 08:30 do 16:30”*\n• **Zmiana czasu naprawy:** *„Wydłuż wizytę Kowalskiego o 45 minut”* albo *„Zmień czas naprawy Passata na 90 min”*\n• **Edycja karty naprawy słownie:** *„Dodaj do karty naprawy Audi A4 część: Filtr oleju Mann 65 zł”* albo *„Dopisz zalecenie do karty BMW: kontrola klocków za 10000 km”*\n• **Aktualizacja przebiegu:** Kliknij ikonę **aparatu 📸** i wyślij zdjęcie licznika albo powiedz *„Zaktualizuj przebieg Audi A4 na 187500 km”*`,
      dataChanged: false,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
