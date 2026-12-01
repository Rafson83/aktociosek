import path from "node:path";
import fs from "node:fs";
// @ts-ignore - Node 22+ built-in SQLite module
import { DatabaseSync } from "node:sqlite";

const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, "autociosek.sqlite");

let dbInstance: any = null;

export function getDb() {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(DB_PATH);
    dbInstance.exec("PRAGMA journal_mode = WAL;");
    dbInstance.exec("PRAGMA foreign_keys = ON;");
    initSchema(dbInstance);
  }
  return dbInstance;
}

function initSchema(db: any) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      priceFrom INTEGER NOT NULL,
      priceTo INTEGER NOT NULL,
      durationMinutes INTEGER NOT NULL,
      popular INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clientId INTEGER NOT NULL,
      make TEXT NOT NULL,
      model TEXT NOT NULL,
      year INTEGER NOT NULL,
      plate TEXT NOT NULL,
      vin TEXT DEFAULT '',
      engine TEXT DEFAULT '',
      mileage INTEGER DEFAULT 0,
      FOREIGN KEY (clientId) REFERENCES clients(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appointments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clientId INTEGER,
      vehicleId INTEGER,
      clientName TEXT NOT NULL,
      clientPhone TEXT NOT NULL,
      vehicleInfo TEXT NOT NULL,
      date TEXT NOT NULL,
      startTime TEXT NOT NULL,
      durationMinutes INTEGER NOT NULL,
      bay INTEGER DEFAULT 1,
      status TEXT NOT NULL DEFAULT 'confirmed',
      servicesJson TEXT NOT NULL DEFAULT '[]',
      estimatedCost INTEGER DEFAULT 0,
      notes TEXT DEFAULT '',
      source TEXT DEFAULT 'panel',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS repairs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clientId INTEGER NOT NULL,
      vehicleId INTEGER NOT NULL,
      date TEXT NOT NULL,
      mileage INTEGER DEFAULT 0,
      title TEXT NOT NULL,
      diagnosis TEXT DEFAULT '',
      recommendations TEXT DEFAULT '',
      itemsJson TEXT NOT NULL DEFAULT '[]',
      partsTotal REAL DEFAULT 0,
      laborTotal REAL DEFAULT 0,
      totalCost REAL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'completed',
      createdAt TEXT NOT NULL,
      FOREIGN KEY (clientId) REFERENCES clients(id) ON DELETE CASCADE,
      FOREIGN KEY (vehicleId) REFERENCES vehicles(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mail_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      clientId INTEGER,
      vehicleId INTEGER,
      recipientName TEXT NOT NULL,
      recipientEmail TEXT NOT NULL,
      recipientPhone TEXT DEFAULT '',
      vehicleInfo TEXT DEFAULT '',
      reminderType TEXT NOT NULL,
      subject TEXT NOT NULL,
      body TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'sent',
      sentAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS schedule_blocks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL,
      startTime TEXT NOT NULL,
      endTime TEXT NOT NULL,
      bay INTEGER NOT NULL DEFAULT 0,
      reason TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS employees (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL,
      phone TEXT DEFAULT '',
      email TEXT DEFAULT '',
      specialty TEXT DEFAULT '',
      assignedBay INTEGER DEFAULT 1,
      pin TEXT DEFAULT '',
      active INTEGER DEFAULT 1,
      hiredAt TEXT DEFAULT '',
      avatar TEXT DEFAULT '',
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_parts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT DEFAULT '',
      name TEXT NOT NULL,
      brand TEXT DEFAULT '',
      category TEXT DEFAULT 'Inne',
      quantity REAL DEFAULT 0,
      unit TEXT DEFAULT 'szt.',
      minQuantity REAL DEFAULT 2,
      purchasePrice REAL DEFAULT 0,
      sellPrice REAL DEFAULT 0,
      location TEXT DEFAULT '',
      supplier TEXT DEFAULT '',
      invoiceNumber TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inventory_invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoiceNumber TEXT DEFAULT '',
      supplier TEXT DEFAULT '',
      invoiceDate TEXT DEFAULT '',
      itemsCount INTEGER DEFAULT 0,
      totalAmount REAL DEFAULT 0,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS supplier_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      supplierKey TEXT NOT NULL,
      supplierName TEXT NOT NULL,
      externalOrderNumber TEXT DEFAULT '',
      mode TEXT DEFAULT 'demo',
      status TEXT DEFAULT 'ordered',
      itemsJson TEXT NOT NULL,
      totalNet REAL DEFAULT 0,
      totalGross REAL DEFAULT 0,
      deliveryNote TEXT DEFAULT '',
      receivedIntoStock INTEGER DEFAULT 0,
      createdAt TEXT NOT NULL
    );
  `);

  // Safe default schedule availability & admin profile settings
  try {
    const insertDefaultSetting = db.prepare(
      "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)"
    );
    insertDefaultSetting.run("bookingStartTime", "08:00");
    insertDefaultSetting.run("bookingEndTime", "17:00");
    insertDefaultSetting.run("bookingSaturdayEndTime", "13:30");
    insertDefaultSetting.run("bookingSlotStepMinutes", "30");
    insertDefaultSetting.run("bookingDaysJson", "[1,2,3,4,5,6]");
    insertDefaultSetting.run("adminTitle", "Właściciel / Główny Mechanik & Diagnosta");
    insertDefaultSetting.run("adminEmail", "michal@autociosek.pl");
    insertDefaultSetting.run("adminBio", "Założyciel warsztatu Auto Ciosek. Specjalizacja: kompleksowa mechanika, precyzyjna geometria 3D oraz diagnostyka podwozia.");
    insertDefaultSetting.run("adminAvatar", "");

    // Default wholesale supplier API plugin configurations
    insertDefaultSetting.run("supplier_intercars_enabled", "1");
    insertDefaultSetting.run("supplier_intercars_env", "sandbox");
    insertDefaultSetting.run("supplier_intercars_clientId", "");
    insertDefaultSetting.run("supplier_intercars_clientSecret", "");
    insertDefaultSetting.run("supplier_intercars_customerId", "");

    insertDefaultSetting.run("supplier_autopartner_enabled", "1");
    insertDefaultSetting.run("supplier_autopartner_apiKey", "");
    insertDefaultSetting.run("supplier_autopartner_login", "");
    insertDefaultSetting.run("supplier_autopartner_password", "");
    insertDefaultSetting.run("supplier_autopartner_endpoint", "https://api.autopartner.com/v1");

    insertDefaultSetting.run("supplier_hart_enabled", "1");
    insertDefaultSetting.run("supplier_hart_login", "");
    insertDefaultSetting.run("supplier_hart_password", "");
    insertDefaultSetting.run("supplier_hart_branchCode", "1");
    insertDefaultSetting.run("supplier_hart_endpoint", "https://ws.hartphp.com.pl");

    insertDefaultSetting.run("supplier_gordon_enabled", "0");
    insertDefaultSetting.run("supplier_gordon_apiKey", "");
    insertDefaultSetting.run("supplier_gordon_customerCode", "");
    insertDefaultSetting.run("supplier_gordon_endpoint", "https://api.gordon.com.pl");

    insertDefaultSetting.run("supplier_motoprofil_enabled", "0");
    insertDefaultSetting.run("supplier_motoprofil_apiKey", "");
    insertDefaultSetting.run("supplier_motoprofil_login", "");
    insertDefaultSetting.run("supplier_motoprofil_endpoint", "https://api.moto-profil.pl");
  } catch {
    // ignore
  }

  // Seed default workshop team if employees table is empty
  try {
    const empCount = db.prepare("SELECT COUNT(*) as count FROM employees").get() as { count: number };
    if (empCount.count === 0) {
      const nowIso = new Date().toISOString();
      const insEmp = db.prepare(`
        INSERT INTO employees (name, role, phone, email, specialty, assignedBay, pin, active, hiredAt, createdAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insEmp.run(
        "Krzysztof Nowak",
        "Starszy Mechanik",
        "602 341 510",
        "krzysztof@autociosek.pl",
        "Rozrządy, sprzęgła, silniki i diagnostyka komputerowa",
        1,
        "2222",
        1,
        "2023-04-01",
        nowIso
      );
      insEmp.run(
        "Damian Kowalczyk",
        "Specjalista Wulkanizacji i Geometrii 3D",
        "609 814 220",
        "damian@autociosek.pl",
        "Wymiana opon RunFlat/SUV, programowanie TPMS, geometria kół 3D",
        2,
        "3333",
        1,
        "2024-09-15",
        nowIso
      );
    }
  } catch {
    // ignore
  }

  // Seed default workshop parts inventory if empty
  try {
    const invCount = db.prepare("SELECT COUNT(*) as count FROM inventory_parts").get() as {
      count: number;
    };
    if (invCount.count === 0) {
      const nowIso = new Date().toISOString();
      const insPart = db.prepare(`
        INSERT INTO inventory_parts
          (sku, name, brand, category, quantity, unit, minQuantity, purchasePrice, sellPrice, location, supplier, invoiceNumber, notes, updatedAt)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insPart.run(
        "MOT-8100-5W30-5L",
        "Olej silnikowy Motul 8100 X-Clean+ 5W30 5L",
        "Motul",
        "Oleje i płyny",
        8,
        "op.",
        3,
        152,
        215,
        "Regał A-1",
        "Inter Cars S.A.",
        "FV/2026/11/4821",
        "Norma VW 504/507, BMW LL-04",
        nowIso
      );
      insPart.run(
        "HU 7020 z",
        "Filtr oleju Mann-Filter HU 7020 z (VAG 2.0 TDI)",
        "Mann-Filter",
        "Filtry",
        6,
        "szt.",
        3,
        34,
        55,
        "Regał A-2",
        "Inter Cars S.A.",
        "FV/2026/11/4821",
        "Passat B8, Audi A4 B9, Octavia III",
        nowIso
      );
      insPart.run(
        "13.0460-7293.2",
        "Klocki hamulcowe przód ATE (komplet)",
        "ATE",
        "Hamulce",
        2,
        "kpl.",
        2,
        185,
        265,
        "Regał B-1",
        "Auto Partner S.A.",
        "FV/AP/2026/9032",
        "Z czujnikiem zużycia",
        nowIso
      );
      insPart.run(
        "DF6602",
        "Tarcza hamulcowa przód wentylowana TRW 312mm",
        "TRW",
        "Hamulce",
        4,
        "szt.",
        2,
        142,
        210,
        "Regał B-2",
        "Auto Partner S.A.",
        "FV/AP/2026/9032",
        "Sprzedawane parami (2 szt. na oś)",
        nowIso
      );
      insPart.run(
        "530 0550 32",
        "Zestaw rozrządu INA z pompą wody 2.0 TDI CR",
        "INA",
        "Rozrząd",
        1,
        "kpl.",
        2,
        510,
        690,
        "Regał C-1",
        "Inter Cars S.A.",
        "FV/2026/11/4910",
        "Niski stan — domówić kolejny komplet",
        nowIso
      );
      insPart.run(
        "TPMS-AL-01",
        "Zawór aluminiowy do czujników TPMS (uniwersalny)",
        "Schrader",
        "Opony i felgi",
        18,
        "szt.",
        6,
        14,
        28,
        "Stanowisko #2",
        "Hurtownia Wulkanizacyjna",
        "FV/WUL/2026/118",
        "Do felg aluminiowych",
        nowIso
      );

      db.prepare(
        `INSERT INTO inventory_invoices (invoiceNumber, supplier, invoiceDate, itemsCount, totalAmount, createdAt)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run("FV/2026/11/4821", "Inter Cars S.A.", "2026-11-24", 2, 1420, nowIso);
    }
  } catch {
    // ignore
  }

  // Safe migrations for existing database
  const ensureColumn = (table: string, column: string, definition: string) => {
    try {
      const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
      if (!cols.some((c) => c.name === column)) {
        db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
      }
    } catch {
      // ignore
    }
  };

  ensureColumn("clients", "password", "TEXT DEFAULT '1234'");
  ensureColumn("vehicles", "oilChangeDate", "TEXT DEFAULT ''");
  ensureColumn("vehicles", "oilChangeMileage", "INTEGER DEFAULT 0");
  ensureColumn("vehicles", "oilIntervalKm", "INTEGER DEFAULT 12000");
  ensureColumn("vehicles", "timingBeltDate", "TEXT DEFAULT ''");
  ensureColumn("vehicles", "timingBeltMileage", "INTEGER DEFAULT 0");
  ensureColumn("vehicles", "timingIntervalKm", "INTEGER DEFAULT 100000");
  ensureColumn("vehicles", "inspectionDate", "TEXT DEFAULT ''");
  ensureColumn("employees", "avatar", "TEXT DEFAULT ''");

  // Backfill sample maintenance book data if empty on existing seeded vehicles
  try {
    db.exec(`
      UPDATE vehicles
      SET oilChangeDate = '2025-10-10',
          oilChangeMileage = 171500,
          timingBeltDate = '2023-05-18',
          timingBeltMileage = 120000,
          inspectionDate = '2026-12-05'
      WHERE plate = 'WPR 4829A' AND (oilChangeDate IS NULL OR oilChangeDate = '');

      UPDATE vehicles
      SET oilChangeDate = '2026-04-12',
          oilChangeMileage = 86000,
          timingBeltDate = '2024-02-10',
          timingBeltMileage = 60000,
          inspectionDate = '2027-04-20'
      WHERE plate = 'WPR 9912C' AND (oilChangeDate IS NULL OR oilChangeDate = '');

      UPDATE vehicles
      SET oilChangeDate = '2025-11-02',
          oilChangeMileage = 56200,
          timingBeltDate = '2024-08-14',
          timingBeltMileage = 40000,
          inspectionDate = '2026-12-10'
      WHERE plate = 'WA 73812' AND (oilChangeDate IS NULL OR oilChangeDate = '');

      UPDATE vehicles
      SET oilChangeDate = '2026-06-20',
          oilChangeMileage = 134000,
          timingBeltDate = '2026-11-25',
          timingBeltMileage = 141800,
          inspectionDate = '2027-03-15'
      WHERE plate = 'WZ 5519K' AND (oilChangeDate IS NULL OR oilChangeDate = '');

      UPDATE vehicles
      SET oilChangeDate = '2025-09-15',
          oilChangeMileage = 115200,
          timingBeltDate = '2021-10-05',
          timingBeltMileage = 34000,
          inspectionDate = '2026-12-02'
      WHERE plate = 'WGM 3109P' AND (oilChangeDate IS NULL OR oilChangeDate = '');
    `);
  } catch {
    // ignore
  }

  const serviceCount = db.prepare("SELECT COUNT(*) as count FROM services").get() as { count: number };
  if (serviceCount.count === 0) {
    seedDatabase(db);
  }
}

function seedDatabase(db: any) {
  const defaultServices = [
    // Mechanika Pojazdowa
    {
      category: "Mechanika Pojazdowa",
      name: "Diagnostyka komputerowa + analiza błędów",
      description: "Pełny odczyt parametrów live-data, kasowanie błędów i weryfikacja podzespołów elektronicznych.",
      priceFrom: 120,
      priceTo: 180,
      durationMinutes: 45,
      popular: 1,
    },
    {
      category: "Mechanika Pojazdowa",
      name: "Wymiana oleju silnikowego i kompletu filtrów",
      description: "Serwis olejowy wraz z wymianą filtra oleju, powietrza, kabinowego oraz inspekcją serwisową.",
      priceFrom: 150,
      priceTo: 250,
      durationMinutes: 60,
      popular: 1,
    },
    {
      category: "Mechanika Pojazdowa",
      name: "Wymiana klocków i tarcz hamulcowych (1 oś)",
      description: "Demontaż, czyszczenie jarzm, smarowanie prowadnic, montaż nowych tarcz i klocków oraz pomiar bicia.",
      priceFrom: 200,
      priceTo: 320,
      durationMinutes: 90,
      popular: 1,
    },
    {
      category: "Mechanika Pojazdowa",
      name: "Wymiana kompletnego rozrządu (pasek + pompa wody)",
      description: "Kompleksowa wymiana napędu rozrządu wraz z pompą cieczy chłodzącej i nowym płynem.",
      priceFrom: 700,
      priceTo: 1400,
      durationMinutes: 300,
      popular: 1,
    },
    {
      category: "Mechanika Pojazdowa",
      name: "Wymiana sprzęgła / koła dwumasowego",
      description: "Demontaż skrzyni biegów, weryfikacja uszczelniaczy, montaż nowego zestawu sprzęgła i dwumasy.",
      priceFrom: 850,
      priceTo: 1600,
      durationMinutes: 360,
      popular: 0,
    },
    {
      category: "Mechanika Pojazdowa",
      name: "Naprawa zawieszenia (wahacz / sworzeń / łącznik / amortyzator)",
      description: "Wymiana zużytych elementów układu jezdnego z kontrolą luzów na szarpakach.",
      priceFrom: 140,
      priceTo: 450,
      durationMinutes: 90,
      popular: 0,
    },
    {
      category: "Mechanika Pojazdowa",
      name: "Przegląd przedzakupowy / kompleksowa kontrola auta",
      description: "Weryfikacja stanu podwozia, hamulców, wycieków, diagnostyka komputerowa i pomiar lakieru.",
      priceFrom: 250,
      priceTo: 350,
      durationMinutes: 75,
      popular: 0,
    },

    // Wulkanizacja
    {
      category: "Wulkanizacja",
      name: "Sezonowa wymiana opon z wyważaniem (felgi stalowe 14\"-17\")",
      description: "Przekładka 4 opon, komputerowe wyważenie kół, nowe zawory oraz kontrola ciśnienia.",
      priceFrom: 120,
      priceTo: 150,
      durationMinutes: 40,
      popular: 1,
    },
    {
      category: "Wulkanizacja",
      name: "Sezonowa wymiana opon z wyważaniem (felgi aluminiowe 15\"-18\")",
      description: "Przekładka 4 opon na alufelgach, wyważanie dynamiczne z ciężarkami klejonymi, dokręcanie kluczem dynamometrycznym.",
      priceFrom: 150,
      priceTo: 190,
      durationMinutes: 45,
      popular: 1,
    },
    {
      category: "Wulkanizacja",
      name: "Wymiana opon SUV / RunFlat / 19\"-22\" z wyważaniem",
      description: "Obsługa dużych kół, opon niskoprofilowych oraz typu RunFlat na bezłyżkowej montażownicy.",
      priceFrom: 200,
      priceTo: 280,
      durationMinutes: 60,
      popular: 0,
    },
    {
      category: "Wulkanizacja",
      name: "Wymiana całych kół z wyważeniem (komplet 4 szt.)",
      description: "Sprawdzenie i doważenie gotowych kół na felgach oraz montaż na pojeździe.",
      priceFrom: 90,
      priceTo: 130,
      durationMinutes: 30,
      popular: 0,
    },
    {
      category: "Wulkanizacja",
      name: "Naprawa opony po przebiciu (kołkowanie / łatka na zimno)",
      description: "Trwała wulkanizacja przebitego bieżnika od wewnątrz opony z ponownym wyważeniem koła.",
      priceFrom: 60,
      priceTo: 100,
      durationMinutes: 30,
      popular: 0,
    },
    {
      category: "Wulkanizacja",
      name: "Programowanie / wymiana czujników ciśnienia TPMS",
      description: "Diagnostyka baterii czujników TPMS, klonowanie ID lub kodowanie nowych czujników do komputera auta.",
      priceFrom: 80,
      priceTo: 180,
      durationMinutes: 30,
      popular: 0,
    },
    {
      category: "Wulkanizacja",
      name: "Przechowalnia opon / kół (Hotel Opon - za sezon)",
      description: "Bezpieczne przechowywanie kompletu 4 opon lub kół w odpowiednich warunkach wraz z myciem.",
      priceFrom: 120,
      priceTo: 160,
      durationMinutes: 15,
      popular: 0,
    },

    // Geometria Kół
    {
      category: "Geometria Kół",
      name: "Komputerowy pomiar geometrii zawieszenia 3D (kontrola)",
      description: "Pomiar kątów zbieżności, pochylenia koła oraz wyprzedzenia sworznia zwrotnicy z wydrukiem raportu 3D.",
      priceFrom: 100,
      priceTo: 130,
      durationMinutes: 30,
      popular: 0,
    },
    {
      category: "Geometria Kół",
      name: "Ustawienie zbieżności kół (oś przednia) 3D",
      description: "Precyzyjna regulacja zbieżności przedniej osi z blokadą kierownicy w pozycji na wprost i wydrukiem 3D.",
      priceFrom: 160,
      priceTo: 200,
      durationMinutes: 45,
      popular: 1,
    },
    {
      category: "Geometria Kół",
      name: "Pełna geometria kół 3D (oś przednia + tylna wielowahaczowa)",
      description: "Kompleksowa regulacja kątów obu osi w technologii 3D dla aut z niezależnym zawieszeniem tylnym.",
      priceFrom: 220,
      priceTo: 300,
      durationMinutes: 60,
      popular: 1,
    },
    {
      category: "Geometria Kół",
      name: "Geometria 3D SUV / Dostawcze / Zawieszenie pneumatyczne",
      description: "Kalibracja i ustawienie pełnej geometrii 3D dla samochodów SUV, 4x4 oraz aut dostawczych.",
      priceFrom: 260,
      priceTo: 360,
      durationMinutes: 75,
      popular: 0,
    },
  ];

  const insertService = db.prepare(`
    INSERT INTO services (category, name, description, priceFrom, priceTo, durationMinutes, popular)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const s of defaultServices) {
    insertService.run(s.category, s.name, s.description, s.priceFrom, s.priceTo, s.durationMinutes, s.popular);
  }

  // Default Settings
  const defaultSettings: Record<string, string> = {
    workshopName: "Auto Ciosek – Michał Ciosek",
    ownerName: "Michał Ciosek",
    phone: "+48 512 840 920",
    email: "kontakt@autociosek.pl",
    address: "ul. Warsztatowa 18, 05-800 Pruszków",
    hoursWeekdays: "Pon - Pt: 08:00 - 18:00",
    hoursSaturday: "Sobota: 08:00 - 14:00",
    baysCount: "3",
    assistantName: "Przemek",
    assistantGreeting: "Cześć! Jestem Przemek, wirtualny doradca serwisowy w warsztacie Auto Ciosek u Michała. Opisz mi co dzieje się z Twoim autem (np. ściąga w prawo, stuka na dziurach, piszczy przy hamowaniu), zapytaj o wycenę lub wybierz wolny termin wizyty!",
    geminiApiKey: "",
    adminPin: "1234",
  };

  const insertSetting = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
  for (const [k, v] of Object.entries(defaultSettings)) {
    insertSetting.run(k, v);
  }

  // Seed Sample Clients & Vehicles
  const nowIso = new Date().toISOString();
  const todayStr = new Date().toISOString().split("T")[0];

  const insertClient = db.prepare(`
    INSERT INTO clients (name, phone, email, notes, createdAt)
    VALUES (?, ?, ?, ?, ?)
  `);

  const c1 = insertClient.run("Tomasz Kowalski", "604 231 890", "t.kowalski@example.pl", "Stały klient, preferuje kontakt SMS po zakończeniu naprawy.", nowIso);
  const c2 = insertClient.run("Anna Nowakowska", "508 912 340", "anna.nowakowska@example.pl", "Przechowuje u nas opony zimowe (Hotel Opon #A14).", nowIso);
  const c3 = insertClient.run("Piotr Wiśniewski (Flota Trans)", "792 441 112", "piotr@flotatrans.pl", "Faktura VAT, auta firmowe - priorytetowy czas obsługi.", nowIso);
  const c4 = insertClient.run("Kamil Zieliński", "661 778 210", "kamil.z@example.pl", "Wrażliwy na dokładne ustawienie kierownicy przy geometrii.", nowIso);

  const insertVehicle = db.prepare(`
    INSERT INTO vehicles (clientId, make, model, year, plate, vin, engine, mileage)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const v1 = insertVehicle.run(c1.lastInsertRowid, "Audi", "A4 B9", 2018, "WPR 4829A", "WAUZZZF48JA091234", "2.0 TDI 190KM", 184500);
  const v2 = insertVehicle.run(c1.lastInsertRowid, "Mazda", "CX-5", 2020, "WPR 9912C", "JMZKF6W7A00129871", "2.0 SkyActiv-G 165KM", 92300);
  const v3 = insertVehicle.run(c2.lastInsertRowid, "BMW", "Seria 3 G20", 2021, "WA 73812", "WBA5R11050FH82311", "320i 184KM", 68400);
  const v4 = insertVehicle.run(c3.lastInsertRowid, "Skoda", "Octavia IV", 2022, "WZ 5519K", "TMBJJ7NX4NY054112", "2.0 TDI 150KM", 142000);
  const v5 = insertVehicle.run(c4.lastInsertRowid, "Volkswagen", "Passat B8", 2019, "WGM 3109P", "WVWZZZ3CZKE088219", "1.5 TSI 150KM", 129800);

  // Seed Sample Repairs with full Cost Estimates (Kosztorysy)
  const insertRepair = db.prepare(`
    INSERT INTO repairs (clientId, vehicleId, date, mileage, title, diagnosis, recommendations, itemsJson, partsTotal, laborTotal, totalCost, status, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const repair1Items = [
    { id: "1", type: "part", name: "Tarcze hamulcowe przód Zimmermann Coat Z (kpl. 2 szt.)", qty: 2, unitPrice: 310 },
    { id: "2", type: "part", name: "Klocki hamulcowe przód Ferodo Premier", qty: 1, unitPrice: 240 },
    { id: "3", type: "part", name: "Płyn hamulcowy ATE SL.6 DOT4 1L", qty: 1, unitPrice: 55 },
    { id: "4", type: "labor", name: "Wymiana tarcz i klocków hamulcowych osi przedniej z pomiarem bicia piasty", qty: 1, unitPrice: 260 },
    { id: "5", type: "labor", name: "Dynamiczna wymiana płynu hamulcowego", qty: 1, unitPrice: 140 },
  ];
  insertRepair.run(
    c1.lastInsertRowid,
    v1.lastInsertRowid,
    "2026-11-14",
    183200,
    "Kompleksowy serwis hamulców przód + wymiana płynu DOT4",
    "Bicie na kierownicy podczas hamowania z prędkości 110 km/h. Zużycie tarcz przednich poniżej minimum (22.1 mm), klocki pozostało ok. 2 mm.",
    "Za około 10 000 km kontrola klocków tylnej osi oraz wymiana oleju silnikowego.",
    JSON.stringify(repair1Items),
    915,
    400,
    1315,
    "completed",
    nowIso
  );

  const repair2Items = [
    { id: "1", type: "part", name: "Wahacz przedni dolny lewy Lemförder", qty: 1, unitPrice: 480 },
    { id: "2", type: "part", name: "Łączniki stabilizatora przód Lemförder (kpl. L+P)", qty: 2, unitPrice: 95 },
    { id: "3", type: "labor", name: "Wymiana wahacza dolnego oraz łączników stabilizatora", qty: 1, unitPrice: 280 },
    { id: "4", type: "labor", name: "Pełna geometria kół 3D (oś przednia + tylna wielowahaczowa)", qty: 1, unitPrice: 240 },
  ];
  insertRepair.run(
    c2.lastInsertRowid,
    v3.lastInsertRowid,
    "2026-11-20",
    68100,
    "Naprawa zawieszenia przedniego + Pełna Geometria Kół 3D",
    "Stuki w przednim lewym kole na nierównościach oraz ściąganie auta w prawo. Wykryto wybity sworzeń wahacza dolnego oraz luz na łącznikach.",
    "Zawieszenie sztywne, geometria ustawiona w zielonych polach fabrycznych BMW G20.",
    JSON.stringify(repair2Items),
    670,
    520,
    1190,
    "completed",
    nowIso
  );

  const repair3Items = [
    { id: "1", type: "part", name: "Zestaw rozrządu INA z pompą wody (04L198119K)", qty: 1, unitPrice: 790 },
    { id: "2", type: "part", name: "Płyn chłodniczy G12evo koncentrat + woda demineralizowana", qty: 1, unitPrice: 95 },
    { id: "3", type: "part", name: "Pasek wielorowkowy osprzętu Continental + napinacz", qty: 1, unitPrice: 215 },
    { id: "4", type: "labor", name: "Wymiana kompletnego napędu rozrządu z pompą wody i odpowietrzeniem układu", qty: 1, unitPrice: 850 },
  ];
  insertRepair.run(
    c3.lastInsertRowid,
    v4.lastInsertRowid,
    "2026-11-25",
    141800,
    "Wymiana kompletnego rozrządu z pompą wody + pasek osprzętu",
    "Interwał serwisowy 140 tys. km + delikatny ślad sączenia na pompie cieczy chłodzącej.",
    "Następna wymiana rozrządu przy 260 000 km.",
    JSON.stringify(repair3Items),
    1100,
    850,
    1950,
    "completed",
    nowIso
  );

  // Seed Sample Appointments for today & tomorrow so Michał's schedule looks alive right away
  const insertAppt = db.prepare(`
    INSERT INTO appointments (clientId, vehicleId, clientName, clientPhone, vehicleInfo, date, startTime, durationMinutes, bay, status, servicesJson, estimatedCost, notes, source, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertAppt.run(
    c1.lastInsertRowid,
    v1.lastInsertRowid,
    "Tomasz Kowalski",
    "604 231 890",
    "Audi A4 B9 (WPR 4829A)",
    todayStr,
    "08:30",
    60,
    1,
    "in_progress",
    JSON.stringify([
      { name: "Wymiana oleju silnikowego i kompletu filtrów", durationMinutes: 60, price: 220 }
    ]),
    220,
    "Olej Motul 5W30 8100 X-clean+ zamówiony w hurtowni.",
    "panel",
    nowIso
  );

  insertAppt.run(
    c2.lastInsertRowid,
    v3.lastInsertRowid,
    "Anna Nowakowska",
    "508 912 340",
    "BMW Seria 3 G20 (WA 73812)",
    todayStr,
    "09:00",
    45,
    2,
    "confirmed",
    JSON.stringify([
      { name: "Sezonowa wymiana opon z wyważaniem (felgi aluminiowe 15\"-18\")", durationMinutes: 45, price: 180 }
    ]),
    180,
    "Wyjąć opony z przechowalni regał #A14.",
    "panel",
    nowIso
  );

  insertAppt.run(
    c4.lastInsertRowid,
    v5.lastInsertRowid,
    "Kamil Zieliński",
    "661 778 210",
    "VW Passat B8 (WGM 3109P)",
    todayStr,
    "10:00",
    60,
    3,
    "confirmed",
    JSON.stringify([
      { name: "Pełna geometria kół 3D (oś przednia + tylna wielowahaczowa)", durationMinutes: 60, price: 250 }
    ]),
    250,
    "Zgłoszenie przez czat Marcina: auto lekko ściąga w prawo po wymianie tulei.",
    "marcin_ai",
    nowIso
  );

  insertAppt.run(
    c3.lastInsertRowid,
    v4.lastInsertRowid,
    "Piotr Wiśniewski (Flota Trans)",
    "792 441 112",
    "Skoda Octavia IV (WZ 5519K)",
    todayStr,
    "11:30",
    135,
    1,
    "confirmed",
    JSON.stringify([
      { name: "Wymiana klocków i tarcz hamulcowych (1 oś)", durationMinutes: 90, price: 280 },
      { name: "Diagnostyka komputerowa + analiza błędów", durationMinutes: 45, price: 150 }
    ]),
    430,
    "Kontrolka klocków + błąd czujnika ABS prawe koło.",
    "panel",
    nowIso
  );
}
