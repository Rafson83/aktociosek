"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import AutoCiosekLogo from "@/components/AutoCiosekLogo";
import TechChatAssistant from "@/components/TechChatAssistant";
import InvoiceScannerModal, { INVENTORY_CATEGORIES } from "@/components/InvoiceScannerModal";
import SupplierPartsBrowser from "@/components/SupplierPartsBrowser";
import { SUPPLIER_PLUGINS, type SupplierKey } from "@/lib/suppliers";
import {
  Calendar,
  Clock,
  Wrench,
  Users,
  Car,
  FileText,
  Settings,
  Plus,
  Trash2,
  Edit3,
  CheckCircle2,
  ArrowLeft,
  Search,
  Printer,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Sparkles,
  Phone,
  Mail,
  Gauge,
  Save,
  X,
  Bot,
  Layers,
  DollarSign,
  Send,
  Lock,
  LogOut,
  Droplets,
  Cog,
  Bell,
  Menu,
  Terminal,
  Unlock,
  UserPlus,
  UserCheck,
  ShieldCheck,
  Briefcase,
  Eye,
  EyeOff,
  ClipboardList,
  BadgeCheck,
  Camera,
  Package,
  AlertTriangle,
  Minus,
  Truck,
  Plug,
  ExternalLink,
} from "lucide-react";

interface ServiceItem {
  id: number;
  category: string;
  name: string;
  description: string;
  priceFrom: number;
  priceTo: number;
  durationMinutes: number;
  popular: number;
}

interface AppointmentService {
  id?: number;
  name: string;
  durationMinutes: number;
  price: number;
}

interface Appointment {
  id: number;
  clientId?: number | null;
  vehicleId?: number | null;
  clientName: string;
  clientPhone: string;
  vehicleInfo: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  bay: number;
  status: "confirmed" | "in_progress" | "completed" | "cancelled";
  services: AppointmentService[];
  estimatedCost: number;
  notes: string;
  source: string;
}

interface Client {
  id: number;
  name: string;
  phone: string;
  email: string;
  notes: string;
  createdAt: string;
}

interface Vehicle {
  id: number;
  clientId: number;
  make: string;
  model: string;
  year: number;
  plate: string;
  vin: string;
  engine: string;
  mileage: number;
  oilChangeDate?: string;
  oilChangeMileage?: number;
  oilIntervalKm?: number;
  timingBeltDate?: string;
  timingBeltMileage?: number;
  timingIntervalKm?: number;
  inspectionDate?: string;
}

interface RepairLineItem {
  id: string;
  type: "part" | "labor";
  name: string;
  qty: number;
  unitPrice: number;
}

interface RepairRecord {
  id: number;
  clientId: number;
  vehicleId: number;
  date: string;
  mileage: number;
  title: string;
  diagnosis: string;
  recommendations: string;
  items: RepairLineItem[];
  partsTotal: number;
  laborTotal: number;
  totalCost: number;
  status: string;
}

interface MailLog {
  id: number;
  clientId?: number;
  vehicleId?: number;
  recipientName: string;
  recipientEmail: string;
  recipientPhone: string;
  vehicleInfo: string;
  reminderType: string;
  subject: string;
  body: string;
  status: string;
  sentAt: string;
}

interface Employee {
  id: number;
  name: string;
  role: string;
  phone: string;
  email: string;
  specialty: string;
  assignedBay: number;
  pin: string;
  active: number;
  hiredAt: string;
  avatar?: string;
  createdAt: string;
}

interface InventoryPart {
  id: number;
  sku: string;
  name: string;
  brand: string;
  category: string;
  quantity: number;
  unit: string;
  minQuantity: number;
  purchasePrice: number;
  sellPrice: number;
  location: string;
  supplier: string;
  invoiceNumber: string;
  notes: string;
  updatedAt: string;
}

interface InventoryInvoice {
  id: number;
  invoiceNumber: string;
  supplier: string;
  invoiceDate: string;
  itemsCount: number;
  totalAmount: number;
  createdAt: string;
}

type AdminCategory =
  | "kalendarz"
  | "naprawy"
  | "magazyn"
  | "asystent"
  | "klienci"
  | "cennik"
  | "pracownicy"
  | "profil_admina"
  | "ustawienia";

const BAYS = [
  { id: 1, name: "Stanowisko 1: Mechanika Pojazdowa", short: "Mechanika #1" },
  { id: 2, name: "Stanowisko 2: Wulkanizacja & Opony", short: "Wulkanizacja #2" },
  { id: 3, name: "Stanowisko 3: Geometria Kół 3D", short: "Geometria 3D #3" },
];

const TIME_SLOTS = [
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
];

const MAILING_TEMPLATES: Record<
  string,
  { label: string; subject: string; body: string }
> = {
  oil_service: {
    label: "🛢️ Przypomnienie o wymianie oleju i filtrów",
    subject: "Przypomnienie o serwisie olejowym dla Twojego auta {{POJAZD}} – Auto Ciosek",
    body: `Dzień dobry {{IMIE}},

Z naszej elektronicznej książki serwisowej w warsztacie Auto Ciosek (Michał Ciosek) wynika, że zbliża się termin kolejnej wymiany oleju silnikowego i kompletu filtrów w Twoim samochodzie {{POJAZD}} (VIN: {{VIN}}).

• Ostatnia wymiana oleju: {{DATA_OLEJ}} przy przebiegu {{PRZEBIEG_OLEJ}} km
• Zalecany kolejny serwis olejowy: przy ok. {{NASTEPNY_OLEJ}} km (aktualny zapisany stan licznika: {{PRZEBIEG}} km).

Zadzwoń pod numer +48 512 840 920 lub zarezerwuj dogodny termin online na naszej stronie, a przygotujemy odpowiedni olej i komplet filtrów na Twoją wizytę!

Pozdrawiamy,
Michał Ciosek – Warsztat Samochodowy Auto Ciosek`,
  },
  timing_belt: {
    label: "⚙️ Przypomnienie o wymianie rozrządu",
    subject: "Kontrola / wymiana napędu rozrządu w {{POJAZD}} – Auto Ciosek",
    body: `Dzień dobry {{IMIE}},

Przypominamy o zbliżającym się interwale kontroli lub wymiany kompletnego napędu rozrządu w Twoim samochodzie {{POJAZD}} (VIN: {{VIN}}).

• Ostatnia wymiana rozrządu: {{DATA_ROZRZAD}} przy przebiegu {{PRZEBIEG_ROZRZAD}} km
• Zalecana kolejna wymiana: przy ok. {{NASTEPNY_ROZRZAD}} km.

W razie pytań o wycenę zestawu rozrządu z pompą wody zapraszamy do kontaktu z Michałem Cioskiem (+48 512 840 920) lub przez naszego wirtualnego doradcę Przemka na stronie!

Pozdrawiamy,
Michał Ciosek – Warsztat Samochodowy Auto Ciosek`,
  },
  inspection: {
    label: "🔍 Przypomnienie o przeglądzie okresowym i kontroli zawieszenia",
    subject: "Zaproszenie na przegląd okresowy samochodu {{POJAZD}} – Auto Ciosek",
    body: `Dzień dobry {{IMIE}},

Zbliża się termin przeglądu okresowego Twojego samochodu {{POJAZD}}. Zapraszamy do warsztatu Auto Ciosek na kompleksową weryfikację stanu hamulców, zawieszenia, płynów eksploatacyjnych oraz kontrolę geometrii kół 3D przed badaniem technicznym.

Umów wizytę online lub telefonicznie pod numerem +48 512 840 920.

Pozdrawiamy,
Michał Ciosek – Warsztat Samochodowy Auto Ciosek`,
  },
  tires_alignment: {
    label: "🛞 Sezonowa wymiana opon + Geometria Kół 3D",
    subject: "Sezonowa wymiana opon i kontrola geometrii 3D dla {{POJAZD}} – Auto Ciosek",
    body: `Dzień dobry {{IMIE}},

Rozpoczął się sezon wymiany ogumienia! Zapraszamy z samochodem {{POJAZD}} na przekładkę opon z komputerowym wyważaniem dynamicznym oraz laserową kontrolę zbieżności i geometrii kół 3D.

Zarezerwuj okienko czasowe bez kolejek na naszej stronie lub zadzwoń do Michała: +48 512 840 920.

Pozdrawiamy,
Michał Ciosek – Warsztat Samochodowy Auto Ciosek`,
  },
};

function addMinutesToTime(startTime: string, durationMinutes: number): string {
  const [hh, mm] = startTime.split(":").map(Number);
  const totalMins = (hh || 8) * 60 + (mm || 0) + (Number(durationMinutes) || 0);
  const endH = Math.floor(totalMins / 60) % 24;
  const endM = totalMins % 60;
  return `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`;
}

function getInitials(name: string): string {
  return (name || "AC")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function compressAvatarImage(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Nie udało się odczytać pliku"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Nieprawidłowy plik graficzny"));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result || ""));
          return;
        }
        // Center-crop square from the uploaded photo
        const minSide = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - minSide) / 2);
        const sy = Math.floor((img.height - minSide) / 2);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
  });
}

export default function ZapleczeMichalaPage() {
  // ---------------- ADMIN LOGIN GATE STATE ----------------
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<{
    role: "admin" | "employee";
    ownerName: string;
    userRoleTitle: string;
    employeeId?: number;
    avatar?: string;
  }>({
    role: "admin",
    ownerName: "Michał Ciosek",
    userRoleTitle: "Administrator / Właściciel",
    avatar: "",
  });
  const [adminPinInput, setAdminPinInput] = useState("");
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminCategory>("kalendarz");
  const [clientsSubTab, setClientsSubTab] = useState<"kartoteka" | "mailing">("kartoteka");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Shared state loaded from SQLite API
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [repairs, setRepairs] = useState<RepairRecord[]>([]);
  const [mailLogs, setMailLogs] = useState<MailLog[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  // ---------------- REPAIRS REGISTER STATE ----------------
  const [repairsSearch, setRepairsSearch] = useState("");

  // ---------------- INVENTORY (MAGAZYN CZĘŚCI) STATE ----------------
  const [inventorySubTab, setInventorySubTab] = useState<"stany" | "hurtownie">("stany");
  const [supplierBrowserInitialQuery, setSupplierBrowserInitialQuery] = useState("");
  const [testingSupplierKey, setTestingSupplierKey] = useState<string | null>(null);
  const [supplierTestResults, setSupplierTestResults] = useState<
    Record<string, { ok: boolean; message: string }>
  >({});
  const [inventoryParts, setInventoryParts] = useState<InventoryPart[]>([]);
  const [inventoryInvoices, setInventoryInvoices] = useState<InventoryInvoice[]>([]);
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryCategoryFilter, setInventoryCategoryFilter] = useState<string>("all");
  const [showPartModal, setShowPartModal] = useState(false);
  const [editingPartId, setEditingPartId] = useState<number | null>(null);
  const [showInvoiceScannerModal, setShowInvoiceScannerModal] = useState(false);
  const [partForm, setPartForm] = useState({
    sku: "",
    name: "",
    brand: "",
    category: "Filtry",
    quantity: 1,
    unit: "szt.",
    minQuantity: 2,
    purchasePrice: 0,
    sellPrice: 0,
    location: "",
    supplier: "",
    invoiceNumber: "",
    notes: "",
  });

  // ---------------- EMPLOYEES STATE ----------------
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [editingEmployeeId, setEditingEmployeeId] = useState<number | null>(null);
  const [visiblePinIds, setVisiblePinIds] = useState<number[]>([]);
  const [employeeForm, setEmployeeForm] = useState({
    name: "",
    role: "Mechanik samochodowy",
    phone: "",
    email: "",
    specialty: "",
    assignedBay: 1,
    pin: "",
    active: true,
    hiredAt: new Date().toISOString().split("T")[0],
    avatar: "",
  });

  // ---------------- ADMIN PROFILE PIN STATE ----------------
  const [newAdminPin, setNewAdminPin] = useState("");
  const [confirmAdminPin, setConfirmAdminPin] = useState("");

  // ---------------- SCHEDULE BLOCKS, AVAILABILITY & TECH CHAT STATE ----------------
  const [scheduleBlocks, setScheduleBlocks] = useState<
    { id: number; date: string; startTime: string; endTime: string; bay: number; reason: string }[]
  >([]);
  const [scheduleConfig, setScheduleConfig] = useState<{
    bookingStartTime: string;
    bookingEndTime: string;
    bookingSaturdayEndTime: string;
    bookingSlotStepMinutes: number;
    bookingDays: number[];
  }>({
    bookingStartTime: "08:00",
    bookingEndTime: "17:00",
    bookingSaturdayEndTime: "13:30",
    bookingSlotStepMinutes: 30,
    bookingDays: [1, 2, 3, 4, 5, 6],
  });
  const [showBlockModal, setShowBlockModal] = useState(false);
  const [blockForm, setBlockForm] = useState({
    date: new Date().toISOString().split("T")[0],
    startTime: "12:00",
    endTime: "14:00",
    bay: 0,
    reason: "Przerwa techniczna / brak wolnych stanowisk",
  });
  const [showAvailabilityModal, setShowAvailabilityModal] = useState(false);
  const [techChatOpen, setTechChatOpen] = useState(false);

  // ---------------- TAB 1: TERMINARZ STATE ----------------
  const [selectedDate, setSelectedDate] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [showApptModal, setShowApptModal] = useState(false);
  const [editingApptId, setEditingApptId] = useState<number | null>(null);
  const [apptForm, setApptForm] = useState<{
    clientId: string;
    vehicleId: string;
    clientName: string;
    clientPhone: string;
    vehicleInfo: string;
    date: string;
    startTime: string;
    durationMinutes: number;
    bay: number;
    status: "confirmed" | "in_progress" | "completed" | "cancelled";
    services: AppointmentService[];
    estimatedCost: number;
    notes: string;
  }>({
    clientId: "",
    vehicleId: "",
    clientName: "",
    clientPhone: "",
    vehicleInfo: "",
    date: new Date().toISOString().split("T")[0],
    startTime: "09:00",
    durationMinutes: 60,
    bay: 1,
    status: "confirmed",
    services: [],
    estimatedCost: 0,
    notes: "",
  });

  // ---------------- TAB 2: KLIENCI & HISTORIA NAPRAW STATE ----------------
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<number | null>(null);
  const [showClientModal, setShowClientModal] = useState(false);
  const [clientForm, setClientForm] = useState({
    name: "",
    phone: "",
    email: "",
    notes: "",
    make: "",
    model: "",
    year: "2019",
    plate: "",
    vin: "",
    engine: "",
    mileage: "120000",
    oilChangeDate: "",
    oilChangeMileage: "110000",
    timingBeltDate: "",
    timingBeltMileage: "90000",
  });

  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState<number | null>(null);
  const [vehicleForm, setVehicleForm] = useState({
    make: "",
    model: "",
    year: "2020",
    plate: "",
    vin: "",
    engine: "",
    mileage: "95000",
    oilChangeDate: "",
    oilChangeMileage: "85000",
    oilIntervalKm: "12000",
    timingBeltDate: "",
    timingBeltMileage: "60000",
    timingIntervalKm: "100000",
    inspectionDate: "",
  });

  const [showRepairModal, setShowRepairModal] = useState(false);
  const [editingRepairId, setEditingRepairId] = useState<number | null>(null);
  const [repairForm, setRepairForm] = useState<{
    vehicleId: number;
    date: string;
    mileage: number;
    title: string;
    diagnosis: string;
    recommendations: string;
    items: RepairLineItem[];
    status: string;
  }>({
    vehicleId: 0,
    date: new Date().toISOString().split("T")[0],
    mileage: 0,
    title: "",
    diagnosis: "",
    recommendations: "",
    items: [
      { id: "1", type: "part", name: "", qty: 1, unitPrice: 0 },
      { id: "2", type: "labor", name: "", qty: 1, unitPrice: 0 },
    ],
    status: "completed",
  });

  const [printableRepair, setPrintableRepair] = useState<RepairRecord | null>(null);

  // ---------------- TAB 3: MAILING & PRZYPOMNIENIA STATE ----------------
  const [mailFilter, setMailFilter] = useState<"all" | "oil_due" | "timing_due" | "inspection_due">("all");
  const [selectedTemplateKey, setSelectedTemplateKey] = useState<string>("oil_service");
  const [mailSubject, setMailSubject] = useState<string>(MAILING_TEMPLATES.oil_service.subject);
  const [mailBody, setMailBody] = useState<string>(MAILING_TEMPLATES.oil_service.body);
  const [selectedVehicleIdsForMail, setSelectedVehicleIdsForMail] = useState<number[]>([]);
  const [sendingMail, setSendingMail] = useState(false);

  // ---------------- TAB 4: CENNIK STATE ----------------
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [serviceForm, setServiceForm] = useState({
    category: "Mechanika Pojazdowa",
    name: "",
    description: "",
    priceFrom: 150,
    priceTo: 200,
    durationMinutes: 60,
    popular: true,
  });

  const showNotification = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3400);
  };

  useEffect(() => {
    const savedAdmin = localStorage.getItem("autociosek_admin_session");
    if (!savedAdmin) return;
    if (savedAdmin === "authenticated") {
      setIsAdminLoggedIn(true);
    } else {
      try {
        const parsed = JSON.parse(savedAdmin);
        if (parsed && parsed.ownerName) {
          setCurrentUser(parsed);
          setIsAdminLoggedIn(true);
        }
      } catch {
        // ignore invalid json
      }
    }
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoginError(null);
    setAdminAuthLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "admin_login", pin: adminPinInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAdminLoginError(data.error || "Nieprawidłowy kod PIN");
      } else {
        const sessionUser = {
          role: (data.role === "employee" ? "employee" : "admin") as "admin" | "employee",
          ownerName: data.ownerName || "Michał Ciosek",
          userRoleTitle: data.userRoleTitle || "Administrator / Właściciel",
          employeeId: data.employeeId,
          avatar: data.avatar || "",
        };
        setCurrentUser(sessionUser);
        setIsAdminLoggedIn(true);
        localStorage.setItem("autociosek_admin_session", JSON.stringify(sessionUser));
        showNotification(`Zalogowano jako ${sessionUser.ownerName} (${sessionUser.userRoleTitle})`);
      }
    } catch {
      setAdminLoginError("Błąd połączenia z serwerem");
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleAdminLogout = () => {
    localStorage.removeItem("autociosek_admin_session");
    setIsAdminLoggedIn(false);
    setAdminPinInput("");
  };

  const loadAllData = async () => {
    try {
      const [srvRes, apptRes, cliRes, setRes, mailRes, schedRes, empRes, invRes] =
        await Promise.all([
          fetch("/api/services"),
          fetch("/api/appointments"),
          fetch("/api/clients"),
          fetch("/api/settings"),
          fetch("/api/mailing"),
          fetch("/api/schedule"),
          fetch("/api/employees"),
          fetch("/api/inventory"),
        ]);
      const [srvData, apptData, cliData, setData, mailData, schedData, empData, invData] =
        await Promise.all([
          srvRes.json(),
          apptRes.json(),
          cliRes.json(),
          setRes.json(),
          mailRes.json(),
          schedRes.json(),
          empRes.json(),
          invRes.json(),
        ]);

      if (srvData.services) setServices(srvData.services);
      if (apptData.appointments) setAppointments(apptData.appointments);
      if (cliData.clients) {
        setClients(cliData.clients);
        if (!selectedClientId && cliData.clients.length > 0) {
          setSelectedClientId(cliData.clients[0].id);
        }
      }
      if (cliData.vehicles) setVehicles(cliData.vehicles);
      if (cliData.repairs) setRepairs(cliData.repairs);
      if (setData.settings) setSettings(setData.settings);
      if (mailData.logs) setMailLogs(mailData.logs);
      if (schedData.blocks) setScheduleBlocks(schedData.blocks);
      if (schedData.config) setScheduleConfig(schedData.config);
      if (empData.employees) setEmployees(empData.employees);
      if (invData.parts) setInventoryParts(invData.parts);
      if (invData.invoices) setInventoryInvoices(invData.invoices);
    } catch (e) {
      console.error(e);
    }
  };

  // ============================================================================
  // INVENTORY (MAGAZYN CZĘŚCI) HANDLERS
  // ============================================================================
  const openNewPartModal = () => {
    setEditingPartId(null);
    setPartForm({
      sku: "",
      name: "",
      brand: "",
      category: "Filtry",
      quantity: 1,
      unit: "szt.",
      minQuantity: 2,
      purchasePrice: 0,
      sellPrice: 0,
      location: "",
      supplier: "",
      invoiceNumber: "",
      notes: "",
    });
    setShowPartModal(true);
  };

  const openEditPartModal = (part: InventoryPart) => {
    setEditingPartId(part.id);
    setPartForm({
      sku: part.sku || "",
      name: part.name || "",
      brand: part.brand || "",
      category: part.category || "Inne",
      quantity: Number(part.quantity) || 0,
      unit: part.unit || "szt.",
      minQuantity: Number(part.minQuantity) || 2,
      purchasePrice: Number(part.purchasePrice) || 0,
      sellPrice: Number(part.sellPrice) || 0,
      location: part.location || "",
      supplier: part.supplier || "",
      invoiceNumber: part.invoiceNumber || "",
      notes: part.notes || "",
    });
    setShowPartModal(true);
  };

  const handleSavePart = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingPartId ? "PUT" : "POST";
    const res = await fetch("/api/inventory", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingPartId,
        ...partForm,
      }),
    });
    if (res.ok) {
      setShowPartModal(false);
      await loadAllData();
      showNotification(
        editingPartId
          ? "Zaktualizowano kartę części w magazynie"
          : "Dodano nową część do magazynu warsztatu"
      );
    }
  };

  const handleDeletePart = async (id: number) => {
    const res = await fetch(`/api/inventory?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAllData();
      showNotification("Usunięto część z magazynu");
    }
  };

  const handleAdjustPartQuantity = async (id: number, delta: number) => {
    const res = await fetch("/api/inventory", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "adjust_quantity", id, delta }),
    });
    if (res.ok) {
      await loadAllData();
    }
  };

  const handleTestSupplierConnection = async (supplierKey: SupplierKey) => {
    setTestingSupplierKey(supplierKey);
    try {
      const res = await fetch("/api/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_connection",
          supplierKey,
          settingsOverride: settings,
        }),
      });
      const data = await res.json();
      setSupplierTestResults((prev) => ({
        ...prev,
        [supplierKey]: {
          ok: Boolean(data.success),
          message: data.message || (data.success ? "Połączono!" : "Błąd połączenia."),
        },
      }));
    } catch {
      setSupplierTestResults((prev) => ({
        ...prev,
        [supplierKey]: {
          ok: false,
          message: "Błąd komunikacji z serwerem aplikacji.",
        },
      }));
    } finally {
      setTestingSupplierKey(null);
    }
  };

  // ============================================================================
  // EMPLOYEES & ADMIN PROFILE HANDLERS
  // ============================================================================
  const openNewEmployeeModal = () => {
    setEditingEmployeeId(null);
    setEmployeeForm({
      name: "",
      role: "Mechanik samochodowy",
      phone: "",
      email: "",
      specialty: "Mechanika ogólna, zawieszenia, diagnostyka",
      assignedBay: 1,
      pin: String(Math.floor(1000 + Math.random() * 9000)),
      active: true,
      hiredAt: new Date().toISOString().split("T")[0],
      avatar: "",
    });
    setShowEmployeeModal(true);
  };

  const openEditEmployeeModal = (emp: Employee) => {
    setEditingEmployeeId(emp.id);
    setEmployeeForm({
      name: emp.name || "",
      role: emp.role || "Mechanik samochodowy",
      phone: emp.phone || "",
      email: emp.email || "",
      specialty: emp.specialty || "",
      assignedBay: emp.assignedBay || 1,
      pin: emp.pin || "",
      active: emp.active === 1,
      hiredAt: emp.hiredAt || new Date().toISOString().split("T")[0],
      avatar: emp.avatar || "",
    });
    setShowEmployeeModal(true);
  };

  const handleEmployeeAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatarImage(file, 256);
      setEmployeeForm((prev) => ({ ...prev, avatar: dataUrl }));
      showNotification("Wczytano zdjęcie awatara pracownika — kliknij Zapisz");
    } catch {
      showNotification("Nie udało się przetworzyć pliku graficznego");
    } finally {
      e.target.value = "";
    }
  };

  const handleQuickEmployeeAvatarUpload = async (
    emp: Employee,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatarImage(file, 256);
      const res = await fetch("/api/employees", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...emp,
          active: emp.active === 1,
          avatar: dataUrl,
        }),
      });
      if (res.ok) {
        await loadAllData();
        showNotification(`Zaktualizowano awatar pracownika: ${emp.name}`);
      }
    } catch {
      showNotification("Nie udało się wgrać awatara pracownika");
    } finally {
      e.target.value = "";
    }
  };

  const handleAdminAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await compressAvatarImage(file, 256);
      const nextSettings = { ...settings, adminAvatar: dataUrl };
      setSettings(nextSettings);
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: nextSettings }),
      });
      if (res.ok) {
        showNotification("Zapisano nowe zdjęcie awatara właściciela");
      }
    } catch {
      showNotification("Nie udało się wgrać zdjęcia awatara");
    } finally {
      e.target.value = "";
    }
  };

  const handleRemoveAdminAvatar = async () => {
    const nextSettings = { ...settings, adminAvatar: "" };
    setSettings(nextSettings);
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: nextSettings }),
    });
    if (res.ok) {
      showNotification("Usunięto zdjęcie awatara właściciela");
    }
  };

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingEmployeeId ? "PUT" : "POST";
    const res = await fetch("/api/employees", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingEmployeeId,
        ...employeeForm,
      }),
    });
    if (res.ok) {
      setShowEmployeeModal(false);
      await loadAllData();
      showNotification(
        editingEmployeeId
          ? "Zaktualizowano dane pracownika w zespole"
          : "Dodano nowego pracownika do zespołu Auto Ciosek"
      );
    }
  };

  const handleDeleteEmployee = async (id: number) => {
    const res = await fetch(`/api/employees?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAllData();
      showNotification("Usunięto pracownika z listy zespołu");
    }
  };

  const handleToggleEmployeeActive = async (emp: Employee) => {
    const res = await fetch("/api/employees", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...emp,
        active: emp.active !== 1,
      }),
    });
    if (res.ok) {
      await loadAllData();
      showNotification(
        emp.active === 1
          ? `Dezaktywowano dostęp dla: ${emp.name}`
          : `Aktywowano dostęp dla: ${emp.name}`
      );
    }
  };

  const handleUpdateAdminPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminPin.trim() || newAdminPin.trim().length < 4) {
      showNotification("Kod PIN powinien mieć minimum 4 znaki");
      return;
    }
    if (newAdminPin !== confirmAdminPin) {
      showNotification("Wpisane kody PIN nie są identyczne!");
      return;
    }
    const nextSettings = { ...settings, adminPin: newAdminPin.trim() };
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: nextSettings }),
    });
    if (res.ok) {
      setSettings(nextSettings);
      setNewAdminPin("");
      setConfirmAdminPin("");
      showNotification("Zmieniono kod PIN administratora Michała Cioska");
    }
  };

  const handleCreateScheduleBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_block",
        ...blockForm,
      }),
    });
    if (res.ok) {
      setShowBlockModal(false);
      await loadAllData();
      showNotification("Zablokowano wybrany przedział godzin w kalendarzu");
    }
  };

  const handleDeleteScheduleBlock = async (id: number) => {
    const res = await fetch(`/api/schedule?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAllData();
      showNotification("Odblokowano godziny w kalendarzu");
    }
  };

  const handleSaveScheduleConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/schedule", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "update_config",
        ...scheduleConfig,
      }),
    });
    if (res.ok) {
      setShowAvailabilityModal(false);
      await loadAllData();
      showNotification("Zapisano godziny umawiania wizyt w kalendarzu klientów");
    }
  };

  useEffect(() => {
    loadAllData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============================================================================
  // TERMINARZ & WORKFLOW HANDLERS
  // ============================================================================
  const dayAppointments = appointments.filter((a) => a.date === selectedDate);

  const changeDateByDays = (delta: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + delta);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  const openNewApptModal = (prefillTime = "09:00", prefillBay = 1) => {
    setEditingApptId(null);
    setApptForm({
      clientId: "",
      vehicleId: "",
      clientName: "",
      clientPhone: "",
      vehicleInfo: "",
      date: selectedDate,
      startTime: prefillTime,
      durationMinutes: 60,
      bay: prefillBay,
      status: "confirmed",
      services: [],
      estimatedCost: 0,
      notes: "",
    });
    setShowApptModal(true);
  };

  const openEditApptModal = (appt: Appointment) => {
    setEditingApptId(appt.id);
    setApptForm({
      clientId: appt.clientId ? String(appt.clientId) : "",
      vehicleId: appt.vehicleId ? String(appt.vehicleId) : "",
      clientName: appt.clientName,
      clientPhone: appt.clientPhone,
      vehicleInfo: appt.vehicleInfo,
      date: appt.date,
      startTime: appt.startTime,
      durationMinutes: appt.durationMinutes,
      bay: appt.bay || 1,
      status: appt.status,
      services: appt.services.map((s) => ({ ...s })),
      estimatedCost: appt.estimatedCost,
      notes: appt.notes,
    });
    setShowApptModal(true);
  };

  const handleAddServiceToAppt = (srvId: string) => {
    const srv = services.find((s) => s.id === Number(srvId));
    if (!srv) return;
    const avgPrice = Math.round((srv.priceFrom + srv.priceTo) / 2);
    const updatedServices = [
      ...apptForm.services,
      { id: srv.id, name: srv.name, durationMinutes: srv.durationMinutes, price: avgPrice },
    ];
    const totalDur = updatedServices.reduce((acc, s) => acc + (Number(s.durationMinutes) || 0), 0);
    const totalCost = updatedServices.reduce((acc, s) => acc + (Number(s.price) || 0), 0);
    setApptForm({
      ...apptForm,
      services: updatedServices,
      durationMinutes: totalDur,
      estimatedCost: totalCost,
    });
  };

  const handleUpdateApptServiceTimingOrPrice = (
    idx: number,
    field: "durationMinutes" | "price" | "name",
    val: string | number
  ) => {
    const updated = apptForm.services.map((s, i) =>
      i === idx ? { ...s, [field]: field === "name" ? String(val) : Number(val) || 0 } : s
    );
    const totalDur = updated.reduce((acc, s) => acc + (Number(s.durationMinutes) || 0), 0);
    const totalCost = updated.reduce((acc, s) => acc + (Number(s.price) || 0), 0);
    setApptForm({
      ...apptForm,
      services: updated,
      durationMinutes: totalDur || apptForm.durationMinutes,
      estimatedCost: totalCost,
    });
  };

  const handleRemoveApptService = (idx: number) => {
    const updated = apptForm.services.filter((_, i) => i !== idx);
    const totalDur = updated.reduce((acc, s) => acc + (Number(s.durationMinutes) || 0), 0);
    const totalCost = updated.reduce((acc, s) => acc + (Number(s.price) || 0), 0);
    setApptForm({
      ...apptForm,
      services: updated,
      durationMinutes: totalDur || 30,
      estimatedCost: totalCost,
    });
  };

  const handleSaveAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingApptId ? "PUT" : "POST";
    const res = await fetch("/api/appointments", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingApptId,
        ...apptForm,
      }),
    });
    if (res.ok) {
      setShowApptModal(false);
      await loadAllData();
      showNotification(editingApptId ? "Zaktualizowano wizytę w terminarzu" : "Dodano nową wizytę do terminarza");
    }
  };

  const handleDeleteAppointment = async (id: number) => {
    const res = await fetch(`/api/appointments?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      setShowApptModal(false);
      await loadAllData();
      showNotification("Usunięto wizytę z terminarza");
    }
  };

  const handleConvertApptToRepair = (appt: Appointment) => {
    let targetClientId = appt.clientId || null;
    if (!targetClientId) {
      const matched = clients.find(
        (c) =>
          c.name.toLowerCase() === appt.clientName.toLowerCase() ||
          c.phone.replace(/\s+/g, "") === appt.clientPhone.replace(/\s+/g, "")
      );
      if (matched) targetClientId = matched.id;
    }

    if (targetClientId) {
      setSelectedClientId(targetClientId);
      const clientVehicles = vehicles.filter((v) => v.clientId === targetClientId);
      const vId = appt.vehicleId || clientVehicles[0]?.id || 0;
      setEditingRepairId(null);
      setRepairForm({
        vehicleId: vId,
        date: appt.date,
        mileage: clientVehicles.find((v) => v.id === vId)?.mileage || 125000,
        title: appt.services.map((s) => s.name).join(" + ") || "Naprawa serwisowa",
        diagnosis: appt.notes || "Wykonano zgodnie ze zleceniem z terminarza.",
        recommendations: "Kontrola po przejechaniu 10 000 km.",
        items:
          appt.services.length > 0
            ? appt.services.map((s, idx) => ({
                id: String(idx + 1),
                type: "labor",
                name: s.name,
                qty: 1,
                unitPrice: s.price,
              }))
            : [{ id: "1", type: "labor", name: "Usługa serwisowa", qty: 1, unitPrice: appt.estimatedCost }],
        status: "completed",
      });
      setActiveTab("klienci");
      setShowRepairModal(true);
    } else {
      showNotification("Najpierw przypisz lub utwórz kartotekę dla tego klienta w zakładce Klienci.");
      setActiveTab("klienci");
    }
  };

  // ============================================================================
  // KLIENCI, POJAZDY (Z VIN, OLEJEM I ROZRZĄDEM) & KOSZTORYSY HANDLERS
  // ============================================================================
  const filteredClients = clients.filter((c) => {
    const q = clientSearch.toLowerCase();
    const clientVehicles = vehicles.filter((v) => v.clientId === c.id);
    const vehicleMatch = clientVehicles.some(
      (v) =>
        v.make.toLowerCase().includes(q) ||
        v.model.toLowerCase().includes(q) ||
        v.plate.toLowerCase().includes(q) ||
        (v.vin || "").toLowerCase().includes(q)
    );
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      vehicleMatch
    );
  });

  const activeClient = clients.find((c) => c.id === selectedClientId) || null;
  const activeClientVehicles = vehicles.filter((v) => v.clientId === selectedClientId);
  const activeClientRepairs = repairs.filter((r) => r.clientId === selectedClientId);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_client",
        name: clientForm.name,
        phone: clientForm.phone,
        email: clientForm.email,
        notes: clientForm.notes,
        vehicle: clientForm.make
          ? {
              make: clientForm.make,
              model: clientForm.model,
              year: Number(clientForm.year),
              plate: clientForm.plate.toUpperCase(),
              vin: clientForm.vin.toUpperCase(),
              engine: clientForm.engine,
              mileage: Number(clientForm.mileage),
              oilChangeDate: clientForm.oilChangeDate,
              oilChangeMileage: Number(clientForm.oilChangeMileage) || 0,
              timingBeltDate: clientForm.timingBeltDate,
              timingBeltMileage: Number(clientForm.timingBeltMileage) || 0,
            }
          : null,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setShowClientModal(false);
      await loadAllData();
      if (data.clientId) setSelectedClientId(Number(data.clientId));
      showNotification("Dodano nowego klienta i pojazd do bazy");
    }
  };

  const openAddVehicleForClient = () => {
    setEditingVehicleId(null);
    setVehicleForm({
      make: "",
      model: "",
      year: "2020",
      plate: "",
      vin: "",
      engine: "",
      mileage: "95000",
      oilChangeDate: new Date().toISOString().split("T")[0],
      oilChangeMileage: "85000",
      oilIntervalKm: "12000",
      timingBeltDate: "",
      timingBeltMileage: "60000",
      timingIntervalKm: "100000",
      inspectionDate: "",
    });
    setShowVehicleModal(true);
  };

  const openEditVehicleForClient = (veh: Vehicle) => {
    setEditingVehicleId(veh.id);
    setVehicleForm({
      make: veh.make || "",
      model: veh.model || "",
      year: String(veh.year || 2020),
      plate: veh.plate || "",
      vin: veh.vin || "",
      engine: veh.engine || "",
      mileage: String(veh.mileage || 0),
      oilChangeDate: veh.oilChangeDate || "",
      oilChangeMileage: String(veh.oilChangeMileage || 0),
      oilIntervalKm: String(veh.oilIntervalKm || 12000),
      timingBeltDate: veh.timingBeltDate || "",
      timingBeltMileage: String(veh.timingBeltMileage || 0),
      timingIntervalKm: String(veh.timingIntervalKm || 100000),
      inspectionDate: veh.inspectionDate || "",
    });
    setShowVehicleModal(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClientId) return;
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: editingVehicleId ? "update_vehicle" : "create_vehicle",
        id: editingVehicleId,
        clientId: selectedClientId,
        ...vehicleForm,
      }),
    });
    if (res.ok) {
      setShowVehicleModal(false);
      await loadAllData();
      showNotification(
        editingVehicleId
          ? "Zaktualizowano książkę serwisową pojazdu (VIN, olej, rozrząd)"
          : "Dodano kolejny samochód do kartoteki klienta"
      );
    }
  };

  const openNewRepairModal = (preselectedVehicleId?: number) => {
    const vId = preselectedVehicleId || activeClientVehicles[0]?.id || vehicles[0]?.id || 0;
    const veh = vehicles.find((v) => v.id === vId);
    if (veh?.clientId) {
      setSelectedClientId(veh.clientId);
    }
    setEditingRepairId(null);
    setRepairForm({
      vehicleId: vId,
      date: new Date().toISOString().split("T")[0],
      mileage: veh?.mileage || 100000,
      title: "",
      diagnosis: "",
      recommendations: "",
      items: [
        { id: "1", type: "part", name: "", qty: 1, unitPrice: 0 },
        { id: "2", type: "labor", name: "", qty: 1, unitPrice: 0 },
      ],
      status: "completed",
    });
    setShowRepairModal(true);
  };

  const openEditRepairModal = (rep: RepairRecord) => {
    if (rep.clientId) {
      setSelectedClientId(rep.clientId);
    }
    setEditingRepairId(rep.id);
    setRepairForm({
      vehicleId: rep.vehicleId,
      date: rep.date,
      mileage: rep.mileage,
      title: rep.title,
      diagnosis: rep.diagnosis,
      recommendations: rep.recommendations,
      items: rep.items.map((it) => ({ ...it })),
      status: rep.status,
    });
    setShowRepairModal(true);
  };

  const handleSaveRepair = async (e: React.FormEvent) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === repairForm.vehicleId);
    const resolvedClientId = veh?.clientId || selectedClientId;
    if (!resolvedClientId) return;
    const method = editingRepairId ? "PUT" : "POST";
    const res = await fetch("/api/repairs", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingRepairId,
        clientId: resolvedClientId,
        ...repairForm,
      }),
    });
    if (res.ok) {
      setShowRepairModal(false);
      await loadAllData();
      showNotification(
        editingRepairId
          ? "Zaktualizowano kosztorys naprawy"
          : "Zapisano nową naprawę i kosztorys w historii pojazdu"
      );
    }
  };

  const handleDeleteRepair = async (id: number) => {
    const res = await fetch(`/api/repairs?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAllData();
      showNotification("Usunięto wpis z historii napraw");
    }
  };

  // ============================================================================
  // TAB 3: MAILING & PRZYPOMNIENIA SERWISOWE HANDLERS
  // ============================================================================
  const enrichedVehiclesForMailing = vehicles.map((v) => {
    const cli = clients.find((c) => c.id === v.clientId);
    const oilInterval = v.oilIntervalKm || 12000;
    const nextOilKm = (v.oilChangeMileage || 0) > 0 ? (v.oilChangeMileage || 0) + oilInterval : 0;
    const kmToOil = nextOilKm > 0 ? nextOilKm - v.mileage : null;
    const isOilDue = kmToOil !== null && kmToOil <= 2500;

    const timingInterval = v.timingIntervalKm || 100000;
    const nextTimingKm =
      (v.timingBeltMileage || 0) > 0 ? (v.timingBeltMileage || 0) + timingInterval : 0;
    const kmToTiming = nextTimingKm > 0 ? nextTimingKm - v.mileage : null;
    const isTimingDue = kmToTiming !== null && kmToTiming <= 15000;

    const isInspectionDue = Boolean(v.inspectionDate);

    return {
      ...v,
      clientName: cli?.name || "Klient",
      clientEmail: cli?.email || "",
      clientPhone: cli?.phone || "",
      nextOilKm,
      kmToOil,
      isOilDue,
      nextTimingKm,
      kmToTiming,
      isTimingDue,
      isInspectionDue,
    };
  });

  const filteredMailingVehicles = enrichedVehiclesForMailing.filter((item) => {
    if (mailFilter === "oil_due") return item.isOilDue;
    if (mailFilter === "timing_due") return item.isTimingDue;
    if (mailFilter === "inspection_due") return item.isInspectionDue;
    return true;
  });

  const handleSelectMailTemplate = (key: string) => {
    setSelectedTemplateKey(key);
    const tpl = MAILING_TEMPLATES[key];
    if (tpl) {
      setMailSubject(tpl.subject);
      setMailBody(tpl.body);
    }
  };

  const toggleVehicleForMailing = (vId: number) => {
    setSelectedVehicleIdsForMail((prev) =>
      prev.includes(vId) ? prev.filter((id) => id !== vId) : [...prev, vId]
    );
  };

  const personalizeText = (template: string, item: (typeof enrichedVehiclesForMailing)[0]) => {
    return template
      .replace(/\{\{IMIE\}\}/g, item.clientName)
      .replace(/\{\{POJAZD\}\}/g, `${item.make} ${item.model} (${item.plate})`)
      .replace(/\{\{VIN\}\}/g, item.vin || "brak")
      .replace(/\{\{PRZEBIEG\}\}/g, item.mileage.toLocaleString("pl-PL"))
      .replace(/\{\{DATA_OLEJ\}\}/g, item.oilChangeDate || "brak daty")
      .replace(/\{\{PRZEBIEG_OLEJ\}\}/g, (item.oilChangeMileage || 0).toLocaleString("pl-PL"))
      .replace(/\{\{NASTEPNY_OLEJ\}\}/g, (item.nextOilKm || item.mileage + 10000).toLocaleString("pl-PL"))
      .replace(/\{\{DATA_ROZRZAD\}\}/g, item.timingBeltDate || "brak daty")
      .replace(/\{\{PRZEBIEG_ROZRZAD\}\}/g, (item.timingBeltMileage || 0).toLocaleString("pl-PL"))
      .replace(
        /\{\{NASTEPNY_ROZRZAD\}\}/g,
        (item.nextTimingKm || item.mileage + 60000).toLocaleString("pl-PL")
      );
  };

  const handleSendBulkMailing = async (e: React.FormEvent) => {
    e.preventDefault();
    const targets = enrichedVehiclesForMailing.filter((v) =>
      selectedVehicleIdsForMail.includes(v.id)
    );
    if (targets.length === 0) {
      showNotification("Zaznacz przynajmniej jednego klienta / pojazd z listy odbiorców!");
      return;
    }

    setSendingMail(true);
    try {
      const recipients = targets.map((t) => ({
        clientId: t.clientId,
        vehicleId: t.id,
        name: t.clientName,
        email: t.clientEmail || "klient@autociosek.pl",
        phone: t.clientPhone,
        vehicleInfo: `${t.make} ${t.model} (${t.plate})`,
        customSubject: personalizeText(mailSubject, t),
        customBody: personalizeText(mailBody, t),
      }));

      const res = await fetch("/api/mailing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reminderType: selectedTemplateKey,
          subject: mailSubject,
          messageTemplate: mailBody,
          recipients,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        if (data.logs) setMailLogs(data.logs);
        setSelectedVehicleIdsForMail([]);
        showNotification(`Wysłano spersonalizowany mailing przypominający do ${data.sentCount} klientów!`);
      }
    } finally {
      setSendingMail(false);
    }
  };

  // ============================================================================
  // CENNIK USŁUG HANDLERS
  // ============================================================================
  const openNewServiceModal = () => {
    setEditingService(null);
    setServiceForm({
      category: "Mechanika Pojazdowa",
      name: "",
      description: "",
      priceFrom: 150,
      priceTo: 220,
      durationMinutes: 60,
      popular: false,
    });
    setShowServiceModal(true);
  };

  const openEditServiceModal = (srv: ServiceItem) => {
    setEditingService(srv);
    setServiceForm({
      category: srv.category,
      name: srv.name,
      description: srv.description,
      priceFrom: srv.priceFrom,
      priceTo: srv.priceTo,
      durationMinutes: srv.durationMinutes,
      popular: srv.popular === 1,
    });
    setShowServiceModal(true);
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingService ? "PUT" : "POST";
    const res = await fetch("/api/services", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingService?.id,
        ...serviceForm,
      }),
    });
    if (res.ok) {
      setShowServiceModal(false);
      await loadAllData();
      showNotification("Zapisano zmiany w cenniku usług (widoczne od razu na stronie i u Przemka)");
    }
  };

  const handleDeleteService = async (id: number) => {
    const res = await fetch(`/api/services?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      await loadAllData();
      showNotification("Usunięto usługę z cennika");
    }
  };

  // ============================================================================
  // SETTINGS HANDLER
  // ============================================================================
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings }),
    });
    if (res.ok) {
      showNotification("Zapisano ustawienia warsztatu, PIN administratora oraz konfigurację Przemka");
    }
  };

  // Workload calculation for selected day
  const bayWorkload = BAYS.map((bay) => {
    const bayAppts = dayAppointments.filter((a) => (a.bay || 1) === bay.id && a.status !== "cancelled");
    const totalMinutes = bayAppts.reduce((acc, a) => acc + (Number(a.durationMinutes) || 0), 0);
    const capacityMinutes = 600; // 10 hours (08:00 - 18:00)
    const percent = Math.min(100, Math.round((totalMinutes / capacityMinutes) * 100));
    const revenue = bayAppts.reduce((acc, a) => acc + (Number(a.estimatedCost) || 0), 0);
    return {
      ...bay,
      count: bayAppts.length,
      totalMinutes,
      percent,
      revenue,
      appointments: bayAppts,
    };
  });

  const totalDayRevenue = bayWorkload.reduce((acc, b) => acc + b.revenue, 0);
  const totalDayMinutes = bayWorkload.reduce((acc, b) => acc + b.totalMinutes, 0);

  const dueRemindersCount = enrichedVehiclesForMailing.filter(
    (v) => v.isOilDue || v.isTimingDue
  ).length;

  const lowStockPartsCount = inventoryParts.filter(
    (p) => Number(p.quantity) <= Number(p.minQuantity)
  ).length;

  const inventoryPurchaseValue = inventoryParts.reduce(
    (acc, p) => acc + (Number(p.quantity) || 0) * (Number(p.purchasePrice) || 0),
    0
  );

  const inventorySellValue = inventoryParts.reduce(
    (acc, p) => acc + (Number(p.quantity) || 0) * (Number(p.sellPrice) || 0),
    0
  );

  const filteredInventoryParts = inventoryParts.filter((p) => {
    if (inventoryCategoryFilter === "low_stock" && Number(p.quantity) > Number(p.minQuantity)) {
      return false;
    }
    if (
      inventoryCategoryFilter !== "all" &&
      inventoryCategoryFilter !== "low_stock" &&
      p.category !== inventoryCategoryFilter
    ) {
      return false;
    }
    const q = inventorySearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      (p.sku || "").toLowerCase().includes(q) ||
      (p.brand || "").toLowerCase().includes(q) ||
      (p.supplier || "").toLowerCase().includes(q) ||
      (p.location || "").toLowerCase().includes(q) ||
      (p.invoiceNumber || "").toLowerCase().includes(q)
    );
  });

  const filteredGlobalRepairs = repairs.filter((rep) => {
    const q = repairsSearch.trim().toLowerCase();
    if (!q) return true;
    const cli = clients.find((c) => c.id === rep.clientId);
    const veh = vehicles.find((v) => v.id === rep.vehicleId);
    return (
      rep.title.toLowerCase().includes(q) ||
      (rep.diagnosis || "").toLowerCase().includes(q) ||
      (cli?.name || "").toLowerCase().includes(q) ||
      (veh?.make || "").toLowerCase().includes(q) ||
      (veh?.model || "").toLowerCase().includes(q) ||
      (veh?.plate || "").toLowerCase().includes(q) ||
      (veh?.vin || "").toLowerCase().includes(q)
    );
  });

  const sidebarSections: {
    group: string;
    items: {
      id: AdminCategory;
      label: string;
      subtitle: string;
      icon: React.ComponentType<{ className?: string }>;
      badge?: number | string;
    }[];
  }[] = [
    {
      group: "Praca warsztatu",
      items: [
        {
          id: "kalendarz",
          label: "Kalendarz",
          subtitle: "Terminarz, stanowiska i blokady",
          icon: Calendar,
          badge: dayAppointments.length,
        },
        {
          id: "naprawy",
          label: "Naprawy",
          subtitle: "Karty napraw i kosztorysy",
          icon: ClipboardList,
          badge: repairs.length,
        },
        {
          id: "magazyn",
          label: "Magazyn części",
          subtitle: "Stany, faktury 📸 i hurtownie B2B",
          icon: Package,
          badge: inventoryParts.length,
        },
        {
          id: "asystent",
          label: "Asystent warsztatowy",
          subtitle: "Tech Chat, głos i skaner licznika",
          icon: Terminal,
          badge: "AI 📸",
        },
      ],
    },
    {
      group: "Klienci i oferta",
      items: [
        {
          id: "klienci",
          label: "Klienci",
          subtitle: "Kartoteka, pojazdy i mailing",
          icon: Users,
          badge: clients.length,
        },
        {
          id: "cennik",
          label: "Cennik usług",
          subtitle: "Ceny i czasy robocizny",
          icon: Wrench,
          badge: services.length,
        },
      ],
    },
    {
      group: "Zespół i administracja",
      items: [
        {
          id: "pracownicy",
          label: "Dodawanie pracowników",
          subtitle: "Zespół, stanowiska i kody PIN",
          icon: UserPlus,
          badge: employees.length,
        },
        {
          id: "profil_admina",
          label: "Profil admina",
          subtitle: "Konto właściciela i PIN",
          icon: ShieldCheck,
        },
        {
          id: "ustawienia",
          label: "Ustawienia",
          subtitle: "Warsztat, godziny i Przemek AI",
          icon: Settings,
        },
      ],
    },
  ];

  const activeCategoryMeta =
    sidebarSections.flatMap((s) => s.items).find((i) => i.id === activeTab) ||
    sidebarSections[0].items[0];

  const activeUserAvatar =
    currentUser.role === "admin"
      ? settings.adminAvatar || currentUser.avatar || ""
      : employees.find((e) => e.id === currentUser.employeeId)?.avatar || currentUser.avatar || "";

  // ============================================================================
  // ADMIN LOGIN GATE UI
  // ============================================================================
  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-dark-950 text-gray-100 flex flex-col justify-center items-center p-4">
        <div className="max-w-md w-full bg-dark-900 border border-brand-500/30 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-2">
              <AutoCiosekLogo variant="dark" className="h-14 w-auto" />
              <div>
                <h1 className="font-black text-white text-base">PANEL ZAPLECZA WARSZTATU</h1>
                <p className="text-xs text-gray-400">Michał Ciosek • Logowanie właściciela i zespołu</p>
              </div>
            </div>
            <Lock className="w-6 h-6 text-brand-400 shrink-0" />
          </div>

          <p className="text-xs text-gray-300 leading-relaxed">
            Zaloguj się kodem PIN administratora lub indywidualnym PIN-em pracownika, aby zarządzać kalendarzem, kartami napraw, klientami i Asystentem warsztatowym.
          </p>

          {adminLoginError && (
            <div className="bg-red-500/20 border border-red-500/40 text-red-300 rounded-xl p-3 text-xs font-semibold">
              {adminLoginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                Kod PIN administratora lub pracownika *
              </label>
              <input
                type="password"
                required
                placeholder="Wpisz PIN (domyślnie admin: 1234)"
                value={adminPinInput}
                onChange={(e) => setAdminPinInput(e.target.value)}
                className="w-full bg-dark-950 border border-white/15 focus:border-brand-500 rounded-xl px-4 py-3 text-sm text-white outline-none text-center tracking-widest font-black"
              />
            </div>

            <button
              type="submit"
              disabled={adminAuthLoading}
              className="w-full bg-brand-500 hover:bg-brand-400 text-dark-950 font-black py-3.5 rounded-2xl text-sm shadow-lg transition-all"
            >
              {adminAuthLoading ? "Weryfikacja..." : "Zaloguj do Zaplecza"}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
            <span>
              PIN admina: <strong className="text-brand-400">1234</strong>
            </span>
            <Link href="/" className="text-brand-400 hover:underline flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" />
              Powrót na stronę główną
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dark-950 text-gray-100 flex flex-col">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 left-5 z-50 bg-emerald-500 text-dark-950 font-bold text-xs sm:text-sm px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Compact Top Admin Header */}
      <header className="bg-dark-900/95 backdrop-blur-md border-b border-white/10 sticky top-0 z-30 no-print">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-18 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <AutoCiosekLogo variant="dark" className="h-10 sm:h-11 w-auto" />
            <div className="hidden sm:block pl-3 border-l border-white/10">
              <div className="flex items-center gap-2">
                <h1 className="font-black text-white text-sm lg:text-base tracking-tight">
                  ZAPLECZE WARSZTATU
                </h1>
                <span className="bg-brand-500/20 text-brand-400 border border-brand-500/30 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                  {activeCategoryMeta.label}
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                {currentUser.ownerName} • {currentUser.userRoleTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab("profil_admina")}
              className="hidden xl:flex items-center gap-2 bg-dark-800 hover:bg-dark-700 border border-white/10 rounded-xl px-3 py-2 text-xs transition-all"
              title="Przejdź do profilu admina"
            >
              {activeUserAvatar ? (
                <img
                  src={activeUserAvatar}
                  alt={currentUser.ownerName}
                  className="w-6 h-6 rounded-lg object-cover border border-brand-500/40 shrink-0"
                />
              ) : (
                <span className="w-6 h-6 rounded-lg bg-brand-500 text-dark-950 font-black flex items-center justify-center text-[11px] shrink-0">
                  {getInitials(currentUser.ownerName)}
                </span>
              )}
              <span className="font-bold text-white">{currentUser.ownerName}</span>
            </button>
            <Link
              href="/konto"
              className="hidden md:flex bg-dark-800 hover:bg-dark-700 border border-white/15 text-gray-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl items-center gap-1.5 transition-all"
            >
              <Users className="w-4 h-4 text-brand-400" />
              <span>Strefa Klienta</span>
            </Link>
            <Link
              href="/"
              className="hidden sm:flex bg-dark-800 hover:bg-dark-700 border border-white/15 text-gray-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl items-center gap-1.5 transition-all"
            >
              <ArrowLeft className="w-4 h-4 text-brand-400" />
              <span>Strona główna</span>
            </Link>
            <button
              onClick={handleAdminLogout}
              className="hidden sm:flex bg-red-500/15 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-xs font-bold px-3.5 py-2.5 rounded-xl items-center gap-1.5 transition-all"
              title="Wyloguj z panelu administracyjnego"
            >
              <LogOut className="w-4 h-4" />
              <span>Wyloguj</span>
            </button>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2.5 rounded-xl bg-dark-800 hover:bg-dark-700 border border-white/15 text-gray-200"
              aria-label="Otwórz menu"
            >
              <Menu className="w-6 h-6 text-brand-400" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer Menu from the Right Side for Admin Panel */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        />

        <aside
          className={`absolute top-0 right-0 h-full w-[86vw] max-w-sm bg-dark-900 border-l border-white/15 shadow-2xl flex flex-col justify-between p-5 transform transition-transform duration-300 ease-out ${
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="space-y-5 overflow-y-auto pr-1">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                {activeUserAvatar ? (
                  <img
                    src={activeUserAvatar}
                    alt={currentUser.ownerName}
                    className="w-10 h-10 rounded-2xl object-cover border-2 border-brand-500/50 shrink-0"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-dark-950 font-black flex items-center justify-center text-xs shrink-0">
                    {getInitials(currentUser.ownerName)}
                  </div>
                )}
                <div>
                  <span className="font-black text-white text-sm block">{currentUser.ownerName}</span>
                  <span className="text-[10px] text-brand-400 uppercase tracking-wider font-bold">
                    {currentUser.userRoleTitle}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-dark-800 text-gray-300 hover:text-white border border-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-5">
              {sidebarSections.map((section) => (
                <div key={section.group} className="space-y-1.5">
                  <div className="text-[10px] font-black uppercase tracking-widest text-gray-500 px-2">
                    {section.group}
                  </div>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => {
                          setActiveTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-3 rounded-2xl text-left transition-all ${
                          active
                            ? "bg-brand-500 text-dark-950 shadow-lg"
                            : "bg-dark-800/80 text-gray-200 hover:bg-dark-700 border border-white/5"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="min-w-0">
                            <span className="block text-xs font-extrabold truncate">{item.label}</span>
                            <span
                              className={`block text-[10px] truncate ${
                                active ? "text-dark-950/80 font-semibold" : "text-gray-400"
                              }`}
                            >
                              {item.subtitle}
                            </span>
                          </span>
                        </span>
                        {item.badge !== undefined && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold shrink-0 ${
                              active ? "bg-dark-950 text-brand-400" : "bg-dark-950 text-gray-300"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2">
            <Link
              href="/konto"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-2.5 px-4 rounded-xl bg-dark-800 border border-white/10 text-gray-200 text-xs font-bold flex items-center justify-center gap-2"
            >
              <Users className="w-4 h-4 text-brand-400" />
              <span>Przejdź do Strefy Klienta</span>
            </Link>
            <Link
              href="/"
              onClick={() => setMobileMenuOpen(false)}
              className="w-full py-2.5 px-4 rounded-xl bg-dark-800 border border-white/10 text-gray-200 text-xs font-bold flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4 text-brand-400" />
              <span>Widok strony głównej</span>
            </Link>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleAdminLogout();
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-bold flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Wyloguj z panelu</span>
            </button>
          </div>
        </aside>
      </div>

      {/* MAIN 2-COLUMN WORKSPACE: COLUMN 1 = CATEGORIZED SIDEBAR, COLUMN 2 = DETAILS */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 no-print">
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          {/* COLUMN 1: LEFT NAVIGATION SIDEBAR */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-5 sticky top-24 bg-dark-900 border border-white/10 rounded-3xl p-4 shadow-2xl">
            <div className="px-2 pb-3 border-b border-white/10 flex items-center gap-3">
              {activeUserAvatar ? (
                <img
                  src={activeUserAvatar}
                  alt={currentUser.ownerName}
                  className="w-11 h-11 rounded-2xl object-cover border-2 border-brand-500/50 shadow-lg shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-dark-950 font-black flex items-center justify-center text-sm shadow-lg shrink-0">
                  {getInitials(currentUser.ownerName)}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-black text-white text-sm truncate">{currentUser.ownerName}</div>
                <div className="text-[11px] text-brand-400 font-semibold truncate">
                  {currentUser.userRoleTitle}
                </div>
              </div>
            </div>

            <nav className="space-y-5">
              {sidebarSections.map((section) => (
                <div key={section.group} className="space-y-1.5">
                  <div className="px-2.5 text-[10px] font-black uppercase tracking-widest text-gray-500">
                    {section.group}
                  </div>
                  {section.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        onClick={() => setActiveTab(item.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-2xl text-left transition-all ${
                          active
                            ? "bg-brand-500 text-dark-950 shadow-[0_0_20px_rgba(245,158,11,0.28)]"
                            : "bg-dark-950/60 hover:bg-dark-800 text-gray-200 border border-white/5 hover:border-white/15"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                              active ? "bg-dark-950/15 text-dark-950" : "bg-dark-900 text-brand-400"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="block text-xs font-extrabold truncate">
                              {item.label}
                            </span>
                            <span
                              className={`block text-[10px] truncate ${
                                active ? "text-dark-950/80 font-semibold" : "text-gray-400"
                              }`}
                            >
                              {item.subtitle}
                            </span>
                          </div>
                        </div>
                        {item.badge !== undefined && (
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-extrabold shrink-0 ${
                              active ? "bg-dark-950 text-brand-400" : "bg-dark-900 text-gray-300"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>

            <div className="pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-center">
              <div className="bg-dark-950 rounded-2xl p-2.5 border border-white/5">
                <span className="block text-[10px] text-gray-400">Dziś wizyt</span>
                <strong className="text-sm font-black text-brand-400">
                  {dayAppointments.length}
                </strong>
              </div>
              <div className="bg-dark-950 rounded-2xl p-2.5 border border-white/5">
                <span className="block text-[10px] text-gray-400">Przypomnień</span>
                <strong className="text-sm font-black text-amber-400">
                  {dueRemindersCount}
                </strong>
              </div>
            </div>
          </aside>

          {/* COLUMN 2: CATEGORY DETAILS WORKSPACE */}
          <section className="lg:col-span-9 min-w-0 space-y-6">
            {/* ===================================================================== */}
            {/* CATEGORY 1: KALENDARZ (TERMINARZ & PRZEPŁYW PRACY)                    */}
            {/* ===================================================================== */}
            {activeTab === "kalendarz" && (
          <div className="space-y-6">
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => changeDateByDays(-1)}
                  className="p-2.5 rounded-xl bg-dark-800 hover:bg-dark-700 border border-white/10 text-gray-200"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-brand-400">
                    Wybrany dzień pracy warsztatu
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="bg-transparent text-lg sm:text-xl font-black text-white outline-none cursor-pointer"
                  />
                </div>
                <button
                  onClick={() => changeDateByDays(1)}
                  className="p-2.5 rounded-xl bg-dark-800 hover:bg-dark-700 border border-white/10 text-gray-200"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setSelectedDate(new Date().toISOString().split("T")[0])}
                  className="text-xs font-bold bg-dark-800 hover:bg-dark-700 text-brand-400 border border-brand-500/30 px-3 py-2 rounded-xl"
                >
                  Dzisiaj
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-6 w-full lg:w-auto justify-between lg:justify-end border-t lg:border-t-0 pt-4 lg:pt-0 border-white/10">
                <div>
                  <span className="text-[11px] text-gray-400 block">Zaplanowane wizyty:</span>
                  <span className="text-lg font-black text-white">{dayAppointments.length} zleceń</span>
                </div>
                <div>
                  <span className="text-[11px] text-gray-400 block">Łączny czas pracy:</span>
                  <span className="text-lg font-black text-brand-400">
                    {totalDayMinutes} min ({(totalDayMinutes / 60).toFixed(1)} roboczogodzin)
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-gray-400 block">Szacowany obrót z dnia:</span>
                  <span className="text-lg font-black text-emerald-400">{totalDayRevenue} zł</span>
                </div>
                <button
                  onClick={() => openNewApptModal("09:00", 1)}
                  className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs sm:text-sm px-5 py-3 rounded-2xl flex items-center gap-2 shadow-lg transition-all"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Umów klienta w okienku</span>
                </button>
              </div>
            </div>

            {/* Schedule Availability & Hour Blocking Bar + Tech Chat Quick Trigger */}
            <div className="bg-dark-900 border border-brand-500/25 rounded-3xl p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 bg-brand-500/15 text-brand-300 border border-brand-500/30 px-3 py-1.5 rounded-xl font-bold">
                  <Clock className="w-3.5 h-3.5 text-brand-400" />
                  <span>
                    Okna umawiania online: Pn–Pt{" "}
                    <strong className="text-white">
                      {scheduleConfig.bookingStartTime}–{scheduleConfig.bookingEndTime}
                    </strong>{" "}
                    • Sob{" "}
                    <strong className="text-white">
                      {scheduleConfig.bookingStartTime}–{scheduleConfig.bookingSaturdayEndTime}
                    </strong>{" "}
                    (co {scheduleConfig.bookingSlotStepMinutes} min)
                  </span>
                </span>
                {scheduleBlocks.filter((b) => b.date === selectedDate).length > 0 && (
                  <span className="inline-flex items-center gap-1.5 bg-red-500/15 text-red-300 border border-red-500/30 px-3 py-1.5 rounded-xl font-bold">
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      Aktywne blokady w tym dniu:{" "}
                      {scheduleBlocks.filter((b) => b.date === selectedDate).length}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => setShowAvailabilityModal(true)}
                  className="bg-dark-800 hover:bg-dark-700 border border-white/15 text-gray-200 font-bold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all"
                >
                  <Clock className="w-4 h-4 text-brand-400" />
                  <span>Wyznacz godziny umawiania</span>
                </button>
                <button
                  onClick={() => {
                    setBlockForm({
                      date: selectedDate,
                      startTime: "12:00",
                      endTime: "14:00",
                      bay: 0,
                      reason: "Przerwa techniczna / brak wolnych stanowisk",
                    });
                    setShowBlockModal(true);
                  }}
                  className="bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 font-bold text-xs px-3.5 py-2.5 rounded-xl flex items-center gap-1.5 transition-all"
                >
                  <Lock className="w-4 h-4" />
                  <span>Zablokuj godziny</span>
                </button>
                <button
                  onClick={() => setActiveTab("asystent")}
                  className="bg-gradient-to-r from-brand-500/20 to-emerald-500/20 hover:from-brand-500/30 hover:to-emerald-500/30 border border-brand-500/40 text-brand-300 font-extrabold text-xs px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all"
                >
                  <Terminal className="w-4 h-4 text-brand-400" />
                  <span>Asystent warsztatowy (Głos + Licznik 📸)</span>
                </button>
              </div>
            </div>

            {/* Whole-Workshop Blocks Banner for Selected Date */}
            {scheduleBlocks.filter((b) => b.date === selectedDate && Number(b.bay) === 0).length >
              0 && (
              <div className="bg-red-500/10 border border-red-500/35 rounded-2xl p-4 space-y-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-red-300 flex items-center gap-1.5">
                  <Lock className="w-4 h-4" />
                  <span>Blokady całego warsztatu w dniu {selectedDate}:</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {scheduleBlocks
                    .filter((b) => b.date === selectedDate && Number(b.bay) === 0)
                    .map((blk) => (
                      <div
                        key={blk.id}
                        className="bg-dark-950/90 border border-red-500/40 rounded-xl px-3.5 py-2 flex items-center gap-3 text-xs"
                      >
                        <span className="font-black text-red-300">
                          {blk.startTime} – {blk.endTime}
                        </span>
                        <span className="text-gray-300">{blk.reason}</span>
                        <button
                          onClick={() => handleDeleteScheduleBlock(blk.id)}
                          className="text-emerald-400 hover:text-emerald-300 font-bold flex items-center gap-1 ml-1"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>Odblokuj</span>
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
              {bayWorkload.map((bay) => {
                const bayBlocks = scheduleBlocks.filter(
                  (b) => b.date === selectedDate && Number(b.bay) === bay.id
                );
                return (
                <div
                  key={bay.id}
                  className="bg-dark-900 border border-white/10 rounded-3xl overflow-hidden flex flex-col"
                >
                  <div className="p-5 bg-dark-800/80 border-b border-white/10">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="font-bold text-white text-sm sm:text-base">{bay.name}</h3>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => {
                            setBlockForm({
                              date: selectedDate,
                              startTime: "12:00",
                              endTime: "13:00",
                              bay: bay.id,
                              reason: "Blokada stanowiska",
                            });
                            setShowBlockModal(true);
                          }}
                          className="p-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/30 text-red-300 border border-red-500/30"
                          title="Zablokuj godziny na tym stanowisku"
                        >
                          <Lock className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => openNewApptModal("10:00", bay.id)}
                          className="text-xs font-bold bg-brand-500/20 hover:bg-brand-500 text-brand-300 hover:text-dark-950 border border-brand-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Dodaj okienko</span>
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                      <span>
                        Obłożenie stanowiska:{" "}
                        <strong className="text-white">
                          {bay.totalMinutes} min ({(bay.totalMinutes / 60).toFixed(1)}h / 10h)
                        </strong>
                      </span>
                      <span className="font-bold text-brand-400">{bay.percent}%</span>
                    </div>
                    <div className="w-full h-2 bg-dark-950 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          bay.percent > 85
                            ? "bg-red-500"
                            : bay.percent > 55
                            ? "bg-brand-500"
                            : "bg-emerald-500"
                        }`}
                        style={{ width: `${bay.percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="p-4 space-y-3 flex-1">
                    {/* Bay-Specific Time Blocks */}
                    {bayBlocks.map((blk) => (
                      <div
                        key={`blk-${blk.id}`}
                        className="bg-red-500/10 border border-red-500/40 rounded-2xl p-3.5 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="bg-red-500 text-white font-black text-[11px] px-2 py-0.5 rounded-lg">
                              🔒 {blk.startTime} – {blk.endTime}
                            </span>
                            <span className="text-[10px] font-bold uppercase text-red-300">
                              Zablokowane
                            </span>
                          </div>
                          <p className="text-xs text-gray-300 mt-1">{blk.reason}</p>
                        </div>
                        <button
                          onClick={() => handleDeleteScheduleBlock(blk.id)}
                          className="text-[11px] font-bold bg-dark-900 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-1.5 rounded-xl flex items-center gap-1 shrink-0"
                        >
                          <Unlock className="w-3 h-3" />
                          <span>Odblokuj</span>
                        </button>
                      </div>
                    ))}

                    {bay.appointments.length === 0 && bayBlocks.length === 0 ? (
                      <div className="text-center py-12 px-4 border border-dashed border-white/10 rounded-2xl">
                        <Clock className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                        <p className="text-xs text-gray-400">
                          Brak zaplanowanych aut na tym stanowisku w wybranym dniu.
                        </p>
                        <button
                          onClick={() => openNewApptModal("09:00", bay.id)}
                          className="mt-3 text-xs font-bold text-brand-400 hover:underline"
                        >
                          + Zaplanuj pierwsze okienko czasowe
                        </button>
                      </div>
                    ) : (
                      bay.appointments.map((appt) => {
                        const endTime = addMinutesToTime(appt.startTime, appt.durationMinutes);
                        const statusStyles =
                          appt.status === "in_progress"
                            ? "border-brand-500 bg-brand-500/10"
                            : appt.status === "completed"
                            ? "border-emerald-500/50 bg-emerald-500/5"
                            : "border-white/15 bg-dark-950/90";

                        return (
                          <div
                            key={appt.id}
                            className={`border rounded-2xl p-4 transition-all hover:border-brand-500/50 ${statusStyles}`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2">
                                <span className="bg-brand-500 text-dark-950 font-black text-xs px-2.5 py-1 rounded-lg">
                                  {appt.startTime} – {endTime}
                                </span>
                                <span className="text-xs font-bold text-gray-300">
                                  ({appt.durationMinutes} min)
                                </span>
                              </div>

                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                  appt.status === "in_progress"
                                    ? "bg-brand-500/20 text-brand-300 border border-brand-500/40"
                                    : appt.status === "completed"
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                                    : "bg-blue-500/20 text-blue-300 border border-blue-500/40"
                                }`}
                              >
                                {appt.status === "in_progress"
                                  ? "W trakcie pracy"
                                  : appt.status === "completed"
                                  ? "Zakończone"
                                  : "Umówione"}
                              </span>
                            </div>

                            <div className="mb-2">
                              <div className="font-bold text-white text-sm flex items-center gap-1.5">
                                <Car className="w-4 h-4 text-brand-400 shrink-0" />
                                <span>{appt.vehicleInfo}</span>
                              </div>
                              <div className="text-xs text-gray-400 flex items-center justify-between mt-0.5">
                                <span>👤 {appt.clientName}</span>
                                <a
                                  href={`tel:${appt.clientPhone}`}
                                  className="text-brand-400 hover:underline font-medium"
                                >
                                  📞 {appt.clientPhone}
                                </a>
                              </div>
                            </div>

                            <div className="space-y-1 bg-dark-900/90 p-2.5 rounded-xl border border-white/5 mb-2.5">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                                Zakres usług i czasy cząstkowe:
                              </span>
                              {appt.services.map((srv, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between text-xs text-gray-200"
                                >
                                  <span className="truncate pr-2">• {srv.name}</span>
                                  <span className="text-[11px] text-brand-400 font-semibold shrink-0">
                                    {srv.durationMinutes} min ({srv.price} zł)
                                  </span>
                                </div>
                              ))}
                            </div>

                            {appt.notes && (
                              <p className="text-xs text-gray-400 italic mb-3 bg-dark-900/50 px-2.5 py-1.5 rounded-lg border-l-2 border-brand-500">
                                {appt.notes}
                              </p>
                            )}

                            <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                              <span className="text-xs font-extrabold text-emerald-400">
                                Kosztorys: ~{appt.estimatedCost} zł
                              </span>
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => openEditApptModal(appt)}
                                  className="text-xs bg-dark-800 hover:bg-brand-500 text-gray-200 hover:text-dark-950 font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edytuj czas / usługi</span>
                                </button>
                                <button
                                  onClick={() => handleConvertApptToRepair(appt)}
                                  className="text-xs bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-dark-950 border border-emerald-500/30 font-bold px-2.5 py-1.5 rounded-lg transition-colors"
                                >
                                  + Do historii
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* CATEGORY 2: NAPRAWY (REJESTR KART NAPRAW I KOSZTORYSÓW)               */}
        {/* ===================================================================== */}
        {activeTab === "naprawy" && (
          <div className="space-y-6">
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                  Centralny Rejestr Zleceń i Kosztorysów
                </span>
                <h2 className="text-2xl font-black text-white mt-0.5">
                  Naprawy i Karty Serwisowe
                </h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">
                  Przegląd wszystkich wykonanych i bieżących napraw, części zamiennych oraz robocizny z możliwością szybkiej edycji lub wydruku PDF dla klienta.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={() => setActiveTab("asystent")}
                  className="bg-dark-800 hover:bg-dark-700 border border-brand-500/30 text-brand-300 font-bold text-xs px-4 py-3 rounded-2xl flex items-center gap-2 transition-all"
                >
                  <Terminal className="w-4 h-4 text-brand-400" />
                  <span>Edytuj kartę głosowo</span>
                </button>
                <button
                  onClick={() => openNewRepairModal(vehicles[0]?.id)}
                  className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs sm:text-sm px-5 py-3 rounded-2xl flex items-center gap-2 shadow-lg transition-all"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Nowa karta naprawy</span>
                </button>
              </div>
            </div>

            {/* KPI Summary Row */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-5">
                <span className="text-xs text-gray-400 block">Wszystkie karty napraw</span>
                <strong className="text-2xl font-black text-white mt-1 block">
                  {repairs.length} zleceń
                </strong>
              </div>
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-5">
                <span className="text-xs text-gray-400 block">Suma części vs robocizny</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <strong className="text-lg font-black text-blue-300">
                    {repairs.reduce((acc, r) => acc + (Number(r.partsTotal) || 0), 0).toLocaleString("pl-PL")} zł
                  </strong>
                  <span className="text-xs text-gray-500">/</span>
                  <strong className="text-lg font-black text-brand-400">
                    {repairs.reduce((acc, r) => acc + (Number(r.laborTotal) || 0), 0).toLocaleString("pl-PL")} zł
                  </strong>
                </div>
              </div>
              <div className="bg-dark-900 border border-emerald-500/25 rounded-2xl p-5">
                <span className="text-xs text-gray-400 block">Łączna wartość kosztorysów</span>
                <strong className="text-2xl font-black text-emerald-400 mt-1 block">
                  {repairs.reduce((acc, r) => acc + (Number(r.totalCost) || 0), 0).toLocaleString("pl-PL")} zł
                </strong>
              </div>
            </div>

            {/* Search Filter */}
            <div className="relative">
              <Search className="w-4 h-4 text-gray-500 absolute left-4 top-3.5" />
              <input
                type="text"
                value={repairsSearch}
                onChange={(e) => setRepairsSearch(e.target.value)}
                placeholder="Szukaj naprawy po kliencie, marce, numerze rejestracyjnym, VIN lub tytule usterki..."
                className="w-full bg-dark-900 border border-white/15 focus:border-brand-500 rounded-2xl pl-11 pr-4 py-3 text-xs sm:text-sm text-white outline-none"
              />
            </div>

            {/* Repairs List */}
            {filteredGlobalRepairs.length === 0 ? (
              <div className="bg-dark-900 border border-dashed border-white/15 rounded-3xl p-12 text-center">
                <ClipboardList className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                <p className="text-sm text-gray-400">
                  Nie znaleziono kart napraw pasujących do wyszukiwania.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredGlobalRepairs.map((rep) => {
                  const veh = vehicles.find((v) => v.id === rep.vehicleId);
                  const cli = clients.find((c) => c.id === rep.clientId);
                  return (
                    <div
                      key={rep.id}
                      className="bg-dark-900 border border-white/10 hover:border-brand-500/30 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl transition-all"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span className="text-xs font-bold bg-brand-500/20 text-brand-300 border border-brand-500/30 px-2.5 py-0.5 rounded-lg">
                              📅 {rep.date}
                            </span>
                            {cli && (
                              <button
                                onClick={() => {
                                  setSelectedClientId(cli.id);
                                  setClientsSubTab("kartoteka");
                                  setActiveTab("klienci");
                                }}
                                className="text-xs font-bold bg-dark-800 hover:bg-brand-500/20 text-gray-200 hover:text-brand-300 px-2.5 py-0.5 rounded-lg border border-white/10 transition-colors"
                              >
                                👤 {cli.name}
                              </button>
                            )}
                            {veh && (
                              <span className="text-xs font-bold bg-dark-950 text-white px-2.5 py-0.5 rounded-lg border border-white/10">
                                🚗 {veh.make} {veh.model} ({veh.plate})
                              </span>
                            )}
                            <span className="text-xs text-gray-400">
                              Licznik:{" "}
                              <strong className="text-gray-200">
                                {rep.mileage.toLocaleString("pl-PL")} km
                              </strong>
                            </span>
                          </div>
                          <h3 className="text-lg font-black text-white">{rep.title}</h3>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setPrintableRepair(rep)}
                            className="text-xs bg-dark-800 hover:bg-dark-700 border border-white/15 text-gray-200 font-bold px-3 py-2 rounded-xl flex items-center gap-1.5"
                          >
                            <Printer className="w-3.5 h-3.5 text-brand-400" />
                            <span>Karta PDF</span>
                          </button>
                          <button
                            onClick={() => openEditRepairModal(rep)}
                            className="p-2 rounded-xl bg-dark-800 hover:bg-brand-500 text-gray-300 hover:text-dark-950 transition-colors"
                            title="Edytuj kartę naprawy"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteRepair(rep.id)}
                            className="p-2 rounded-xl bg-dark-800 hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                            title="Usuń kartę naprawy"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {rep.diagnosis && (
                        <div className="text-xs sm:text-sm text-gray-300 bg-dark-950/70 p-3.5 rounded-2xl border border-white/5">
                          <strong className="text-brand-400 block text-[11px] uppercase tracking-wider mb-0.5">
                            Diagnoza i zakres:
                          </strong>
                          {rep.diagnosis}
                        </div>
                      )}

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs sm:text-sm">
                          <thead>
                            <tr className="border-b border-white/10 text-[11px] uppercase text-gray-400">
                              <th className="py-2 pr-3">Typ</th>
                              <th className="py-2 px-3">Pozycja kosztorysu</th>
                              <th className="py-2 px-3 text-right">Ilość</th>
                              <th className="py-2 px-3 text-right">Cena jedn.</th>
                              <th className="py-2 pl-3 text-right">Wartość</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {rep.items.map((item, idx) => (
                              <tr key={idx} className="text-gray-200">
                                <td className="py-2 pr-3">
                                  <span
                                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                                      item.type === "part"
                                        ? "bg-blue-500/20 text-blue-300"
                                        : "bg-brand-500/20 text-brand-300"
                                    }`}
                                  >
                                    {item.type === "part" ? "Część" : "Robocizna"}
                                  </span>
                                </td>
                                <td className="py-2 px-3 font-medium text-white">{item.name}</td>
                                <td className="py-2 px-3 text-right">{item.qty} szt.</td>
                                <td className="py-2 px-3 text-right">{item.unitPrice} zł</td>
                                <td className="py-2 pl-3 text-right font-bold text-white">
                                  {(item.qty * item.unitPrice).toFixed(2)} zł
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="text-xs text-gray-400">
                          {rep.recommendations && (
                            <span>
                              💡 <strong className="text-gray-200">Zalecenia:</strong>{" "}
                              {rep.recommendations}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-5 shrink-0 bg-dark-950 px-4 py-2.5 rounded-2xl border border-white/10">
                          <div className="text-xs">
                            <span className="text-gray-400 block">Części:</span>
                            <strong className="text-white">{rep.partsTotal} zł</strong>
                          </div>
                          <div className="text-xs">
                            <span className="text-gray-400 block">Robocizna:</span>
                            <strong className="text-white">{rep.laborTotal} zł</strong>
                          </div>
                          <div className="text-sm pl-3 border-l border-white/10">
                            <span className="text-[10px] uppercase tracking-wider text-brand-400 block font-bold">
                              Razem:
                            </span>
                            <strong className="text-lg font-black text-emerald-400">
                              {rep.totalCost} zł
                            </strong>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* CATEGORY: MAGAZYN CZĘŚCI + SKANER FAKTUR + PRZEGLĄDARKA HURTOWNI      */}
        {/* ===================================================================== */}
        {activeTab === "magazyn" && (
          <div className="space-y-6">
            {/* Subtab Switcher: Local Warehouse vs Wholesale Supplier Browser */}
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-white">
                  Magazyn Części i Przeglądarka Hurtowni (B2B)
                </h2>
                <p className="text-xs text-gray-400">
                  Zarządzaj stanami warsztatu, skanuj faktury zakupowe oraz sprawdzaj ceny i zamawiaj części prosto z hurtowni.
                </p>
              </div>
              <div className="flex bg-dark-950 p-1.5 rounded-2xl border border-white/10 gap-1.5 shrink-0">
                <button
                  onClick={() => setInventorySubTab("stany")}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                    inventorySubTab === "stany"
                      ? "bg-brand-500 text-dark-950 shadow"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Stany i faktury ({inventoryParts.length})</span>
                </button>
                <button
                  onClick={() => setInventorySubTab("hurtownie")}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                    inventorySubTab === "hurtownie"
                      ? "bg-brand-500 text-dark-950 shadow"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  <Truck className="w-3.5 h-3.5" />
                  <span>Przeglądarka hurtowni (API)</span>
                </button>
              </div>
            </div>

            {inventorySubTab === "hurtownie" && (
              <SupplierPartsBrowser
                initialQuery={supplierBrowserInitialQuery}
                onOpenApiSettings={() => setActiveTab("ustawienia")}
                onInventoryUpdated={async (msg) => {
                  await loadAllData();
                  showNotification(msg);
                }}
              />
            )}

            {inventorySubTab === "stany" && (
              <>
            {/* Header with Invoice Photo Scanner CTA */}
            <div className="bg-dark-900 border border-brand-500/25 rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                  Gospodarka Magazynowa & Auto-Import Faktur
                </span>
                <h2 className="text-2xl font-black text-white mt-0.5">
                  Magazyn Części Zamiennych
                </h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1 max-w-2xl">
                  Kontroluj stany magazynowe, wydawaj części na stanowiska i wczytuj dostawy prosto ze zdjęcia faktury zakupowej — nowe pozycje dodają się automatycznie, a istniejące zwiększają swój stan.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={() => setShowInvoiceScannerModal(true)}
                  className="bg-gradient-to-r from-brand-400 to-brand-500 hover:from-brand-300 hover:to-brand-400 text-dark-950 font-black text-xs sm:text-sm px-5 py-3.5 rounded-2xl flex items-center gap-2 shadow-[0_0_25px_rgba(245,158,11,0.3)] transition-all"
                >
                  <Camera className="w-4 h-4 stroke-[2.5]" />
                  <span>Skanuj fakturę (Auto-import)</span>
                </button>
                <button
                  onClick={openNewPartModal}
                  className="bg-dark-800 hover:bg-dark-700 border border-white/15 text-white font-bold text-xs sm:text-sm px-4 py-3.5 rounded-2xl flex items-center gap-1.5 transition-all"
                >
                  <Plus className="w-4 h-4 text-brand-400" />
                  <span>Dodaj część ręcznie</span>
                </button>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-4">
                <span className="text-xs text-gray-400 block">Pozycji w magazynie</span>
                <strong className="text-2xl font-black text-white mt-1 block">
                  {inventoryParts.length} indeksów
                </strong>
              </div>
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-4">
                <span className="text-xs text-gray-400 block">Wartość zakupu / sprzedaży</span>
                <div className="mt-1 flex items-baseline gap-1.5 flex-wrap">
                  <strong className="text-lg font-black text-brand-400">
                    {Math.round(inventoryPurchaseValue).toLocaleString("pl-PL")} zł
                  </strong>
                  <span className="text-[11px] text-gray-500">/</span>
                  <strong className="text-sm font-bold text-emerald-400">
                    {Math.round(inventorySellValue).toLocaleString("pl-PL")} zł
                  </strong>
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setInventoryCategoryFilter(
                    inventoryCategoryFilter === "low_stock" ? "all" : "low_stock"
                  )
                }
                className={`text-left border rounded-2xl p-4 transition-all ${
                  lowStockPartsCount > 0
                    ? "bg-amber-500/10 border-amber-500/40 hover:border-amber-400"
                    : "bg-dark-900 border-white/10"
                }`}
              >
                <span className="text-xs text-amber-300 flex items-center gap-1 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Niskie stany (do zamówienia)</span>
                </span>
                <strong className="text-2xl font-black text-amber-400 mt-1 block">
                  {lowStockPartsCount} szt.
                </strong>
              </button>
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-4">
                <span className="text-xs text-gray-400 block">Wczytane faktury zakupu</span>
                <strong className="text-2xl font-black text-blue-300 mt-1 block">
                  {inventoryInvoices.length} dok.
                </strong>
              </div>
            </div>

            {/* Search & Category Filter Pills */}
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-4 sm:p-5 space-y-3.5">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-500 absolute left-4 top-3.5" />
                <input
                  type="text"
                  value={inventorySearch}
                  onChange={(e) => setInventorySearch(e.target.value)}
                  placeholder="Szukaj części po nazwie, indeksie SKU, marce, dostawcy, regale lub numerze faktury..."
                  className="w-full bg-dark-950 border border-white/15 focus:border-brand-500 rounded-2xl pl-11 pr-4 py-3 text-xs sm:text-sm text-white outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() => setInventoryCategoryFilter("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    inventoryCategoryFilter === "all"
                      ? "bg-brand-500 text-dark-950"
                      : "bg-dark-800 text-gray-300 hover:bg-dark-700 border border-white/10"
                  }`}
                >
                  Wszystkie ({inventoryParts.length})
                </button>
                <button
                  onClick={() => setInventoryCategoryFilter("low_stock")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    inventoryCategoryFilter === "low_stock"
                      ? "bg-amber-500 text-dark-950"
                      : "bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30"
                  }`}
                >
                  ⚠️ Niski stan ({lowStockPartsCount})
                </button>
                {INVENTORY_CATEGORIES.map((cat) => {
                  const cnt = inventoryParts.filter((p) => p.category === cat).length;
                  if (cnt === 0) return null;
                  return (
                    <button
                      key={cat}
                      onClick={() => setInventoryCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                        inventoryCategoryFilter === cat
                          ? "bg-brand-500 text-dark-950"
                          : "bg-dark-800 text-gray-300 hover:bg-dark-700 border border-white/10"
                      }`}
                    >
                      {cat} ({cnt})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Inventory Table */}
            {filteredInventoryParts.length === 0 ? (
              <div className="bg-dark-900 border border-dashed border-white/15 rounded-3xl p-12 text-center space-y-3">
                <Package className="w-10 h-10 text-gray-600 mx-auto" />
                <p className="text-sm text-gray-400">
                  Brak części spełniających wybrane kryteria. Wgraj zdjęcie faktury lub dodaj część ręcznie.
                </p>
              </div>
            ) : (
              <div className="bg-dark-900 border border-white/10 rounded-3xl overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-dark-800/80 border-b border-white/10 text-[11px] uppercase text-gray-400">
                        <th className="py-3.5 px-4">Część / Indeks SKU</th>
                        <th className="py-3.5 px-3">Kategoria & Regał</th>
                        <th className="py-3.5 px-3 text-center">Stan magazynowy</th>
                        <th className="py-3.5 px-3 text-right">Zakup / Sprzedaż</th>
                        <th className="py-3.5 px-3">Dostawca / Faktura</th>
                        <th className="py-3.5 px-4 text-right">Akcje</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {filteredInventoryParts.map((part) => {
                        const isOut = Number(part.quantity) <= 0;
                        const isLow = Number(part.quantity) <= Number(part.minQuantity);
                        return (
                          <tr
                            key={part.id}
                            className="hover:bg-dark-800/40 transition-colors align-middle"
                          >
                            <td className="py-3.5 px-4">
                              <div className="font-bold text-white">{part.name}</div>
                              <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px]">
                                {part.sku && (
                                  <span className="font-mono bg-dark-950 border border-white/10 px-2 py-0.5 rounded text-brand-300">
                                    {part.sku}
                                  </span>
                                )}
                                {part.brand && (
                                  <span className="text-gray-400 font-semibold">{part.brand}</span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-xs">
                              <span className="inline-block bg-dark-950 border border-white/10 text-gray-200 px-2.5 py-0.5 rounded-lg font-semibold">
                                {part.category}
                              </span>
                              {part.location && (
                                <span className="block text-[11px] text-gray-400 mt-1">
                                  📍 {part.location}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-3">
                              <div className="flex items-center justify-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleAdjustPartQuantity(part.id, -1)}
                                  className="w-7 h-7 rounded-lg bg-dark-800 hover:bg-red-500/20 text-gray-300 hover:text-red-300 border border-white/10 flex items-center justify-center transition-colors"
                                  title="Wydaj 1 sztukę z magazynu"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span
                                  className={`min-w-[68px] text-center px-2.5 py-1 rounded-xl font-black text-xs border ${
                                    isOut
                                      ? "bg-red-500/20 text-red-300 border-red-500/40"
                                      : isLow
                                      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                                      : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                  }`}
                                >
                                  {part.quantity} {part.unit}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAdjustPartQuantity(part.id, 1)}
                                  className="w-7 h-7 rounded-lg bg-dark-800 hover:bg-emerald-500/20 text-gray-300 hover:text-emerald-300 border border-white/10 flex items-center justify-center transition-colors"
                                  title="Przyjmij +1 sztukę na magazyn"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              {isLow && (
                                <span className="block text-center text-[10px] text-amber-400 font-bold mt-1">
                                  {isOut ? "Brak na stanie!" : `Min: ${part.minQuantity}`}
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-3 text-right">
                              <div className="text-xs text-gray-400">
                                Zakup: <strong className="text-white">{part.purchasePrice} zł</strong>
                              </div>
                              <div className="text-xs font-black text-emerald-400 mt-0.5">
                                Klient: {part.sellPrice} zł
                              </div>
                            </td>
                            <td className="py-3.5 px-3 text-xs text-gray-400">
                              <div className="text-gray-200 font-medium">
                                {part.supplier || "—"}
                              </div>
                              {part.invoiceNumber && (
                                <div className="font-mono text-[11px] text-gray-500 mt-0.5">
                                  {part.invoiceNumber}
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => {
                                    setSupplierBrowserInitialQuery(part.sku || part.name);
                                    setInventorySubTab("hurtownie");
                                  }}
                                  className="p-2 rounded-xl bg-dark-800 hover:bg-emerald-500 text-emerald-400 hover:text-dark-950 transition-colors"
                                  title="Sprawdź ceny i domów w hurtowniach (API)"
                                >
                                  <Truck className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => openEditPartModal(part)}
                                  className="p-2 rounded-xl bg-dark-800 hover:bg-brand-500 text-gray-300 hover:text-dark-950 transition-colors"
                                  title="Edytuj część"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeletePart(part.id)}
                                  className="p-2 rounded-xl bg-dark-800 hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                                  title="Usuń z magazynu"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Imported Invoices History */}
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-black text-white text-base flex items-center gap-2">
                  <FileText className="w-5 h-5 text-brand-400" />
                  <span>Historia wczytanych faktur zakupowych ({inventoryInvoices.length})</span>
                </h3>
                <button
                  onClick={() => setShowInvoiceScannerModal(true)}
                  className="text-xs font-bold text-brand-400 hover:underline flex items-center gap-1"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>+ Skanuj kolejną fakturę</span>
                </button>
              </div>

              {inventoryInvoices.length === 0 ? (
                <p className="text-xs text-gray-500">
                  Nie wczytano jeszcze żadnych faktur zakupowych. Kliknij „Skanuj fakturę (Auto-import)” powyżej.
                </p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {inventoryInvoices.map((inv) => (
                    <div
                      key={inv.id}
                      className="bg-dark-950 border border-white/10 rounded-2xl p-4 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-brand-400">
                          {inv.invoiceNumber || `Faktura #${inv.id}`}
                        </span>
                        <span className="text-[11px] text-gray-500">{inv.invoiceDate}</span>
                      </div>
                      <div className="font-bold text-white truncate">
                        {inv.supplier || "Dostawca części"}
                      </div>
                      <div className="pt-1.5 border-t border-white/5 flex items-center justify-between text-[11px]">
                        <span className="text-gray-400">Pozycji: {inv.itemsCount}</span>
                        <strong className="text-emerald-400">
                          {Number(inv.totalAmount).toLocaleString("pl-PL")} zł
                        </strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
              </>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* CATEGORY 3: ASYSTENT WARSZTATOWY (EMBEDDED TECH CHAT + OCR)           */}
        {/* ===================================================================== */}
        {activeTab === "asystent" && (
          <div className="space-y-5">
            <div className="bg-dark-900 border border-brand-500/25 rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                  Centrum Sterowania Głosem i Obrazem
                </span>
                <h2 className="text-2xl font-black text-white mt-0.5">
                  Asystent Warsztatowy (Tech Chat)
                </h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1 max-w-2xl">
                  Wydawaj polecenia głosowo lub tekstowo, aby blokować godziny w kalendarzu, wydłużać czas naprawy, dopisywać części do kart napraw oraz skanować zdjęcia liczników LCD.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="bg-dark-950 border border-white/10 px-3 py-1.5 rounded-xl text-gray-300 font-semibold">
                  🎙️ Dyktowanie PL
                </span>
                <span className="bg-dark-950 border border-white/10 px-3 py-1.5 rounded-xl text-gray-300 font-semibold">
                  📸 Skaner 7-seg LCD
                </span>
                <span className="bg-dark-950 border border-white/10 px-3 py-1.5 rounded-xl text-gray-300 font-semibold">
                  🔒 Blokady i karty
                </span>
              </div>
            </div>

            <TechChatAssistant
              embedded
              userName={currentUser.ownerName}
              selectedDate={selectedDate}
              vehicles={vehicles}
              onDataChanged={async (hint) => {
                await loadAllData();
                if (hint?.focusDate) setSelectedDate(hint.focusDate);
                if (hint?.focusClientId) setSelectedClientId(hint.focusClientId);
              }}
            />
          </div>
        )}

        {/* ===================================================================== */}
        {/* CATEGORY 4: KLIENCI (KARTOTEKA & POJAZDY + MAILING PRZYPOMNIEŃ)       */}
        {/* ===================================================================== */}
        {activeTab === "klienci" && (
          <div className="space-y-6">
            {/* Subtab switcher for Clients vs Mailing */}
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-white">Klienci, Pojazdy i Mailing</h2>
                <p className="text-xs text-gray-400">
                  Zarządzaj kartoteką klientów, książkami serwisowymi VIN/olej/rozrząd oraz wysyłką przypomnień.
                </p>
              </div>
              <div className="flex bg-dark-950 p-1.5 rounded-2xl border border-white/10 gap-1.5">
                <button
                  onClick={() => setClientsSubTab("kartoteka")}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                    clientsSubTab === "kartoteka"
                      ? "bg-brand-500 text-dark-950 shadow"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Kartoteka ({clients.length})</span>
                </button>
                <button
                  onClick={() => setClientsSubTab("mailing")}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all ${
                    clientsSubTab === "mailing"
                      ? "bg-brand-500 text-dark-950 shadow"
                      : "text-gray-300 hover:text-white"
                  }`}
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Mailing & Przypomnienia</span>
                  {dueRemindersCount > 0 && (
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                        clientsSubTab === "mailing"
                          ? "bg-dark-950 text-brand-400"
                          : "bg-amber-500/20 text-amber-300"
                      }`}
                    >
                      {dueRemindersCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {clientsSubTab === "kartoteka" && (
          <div className="grid xl:grid-cols-12 gap-6">
            {/* Left Sidebar: Clients & Vehicles List */}
            <div className="xl:col-span-4 bg-dark-900 border border-white/10 rounded-3xl p-5 flex flex-col max-h-[78vh]">
              <div className="flex items-center justify-between gap-2 mb-4">
                <h2 className="font-black text-white text-lg">Kartoteka Klientów</h2>
                <button
                  onClick={() => {
                    setClientForm({
                      name: "",
                      phone: "",
                      email: "",
                      notes: "",
                      make: "",
                      model: "",
                      year: "2019",
                      plate: "",
                      vin: "",
                      engine: "",
                      mileage: "120000",
                      oilChangeDate: "",
                      oilChangeMileage: "110000",
                      timingBeltDate: "",
                      timingBeltMileage: "90000",
                    });
                    setShowClientModal(true);
                  }}
                  className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Nowy klient</span>
                </button>
              </div>

              <div className="relative mb-4">
                <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={clientSearch}
                  onChange={(e) => setClientSearch(e.target.value)}
                  placeholder="Szukaj po nazwisku, nr rej., marce, VIN..."
                  className="w-full bg-dark-950 border border-white/15 focus:border-brand-500 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none"
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                {filteredClients.map((client) => {
                  const cliVehicles = vehicles.filter((v) => v.clientId === client.id);
                  const cliRepairs = repairs.filter((r) => r.clientId === client.id);
                  const isSelected = client.id === selectedClientId;

                  return (
                    <button
                      key={client.id}
                      onClick={() => setSelectedClientId(client.id)}
                      className={`w-full text-left p-4 rounded-2xl border transition-all ${
                        isSelected
                          ? "bg-brand-500/15 border-brand-500 shadow-lg"
                          : "bg-dark-950/70 border-white/10 hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-bold text-white text-sm">{client.name}</span>
                        <span className="text-[11px] font-semibold text-brand-400">{client.phone}</span>
                      </div>

                      {cliVehicles.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {cliVehicles.map((v) => (
                            <span
                              key={v.id}
                              className="text-[11px] bg-dark-800 border border-white/10 text-gray-200 px-2 py-0.5 rounded-lg font-medium"
                            >
                              🚗 {v.make} {v.model} ({v.plate})
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-[11px] text-gray-400">
                        <span>Napraw w historii: {cliRepairs.length}</span>
                        <span className="text-emerald-400 font-bold">
                          Łącznie: {cliRepairs.reduce((acc, r) => acc + (Number(r.totalCost) || 0), 0)} zł
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Main Panel: Selected Client Details, Vehicles (with Oil & Timing Belt) & Repair History */}
            <div className="xl:col-span-8 space-y-6">
              {!activeClient ? (
                <div className="bg-dark-900 border border-white/10 rounded-3xl p-12 text-center">
                  <Users className="w-10 h-10 text-gray-600 mx-auto mb-3" />
                  <p className="text-gray-400 text-sm">
                    Wybierz klienta z listy po lewej stronie lub dodaj nowego klienta.
                  </p>
                </div>
              ) : (
                <>
                  {/* Client Profile & Vehicles Card */}
                  <div className="bg-dark-900 border border-white/10 rounded-3xl p-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
                      <div>
                        <div className="flex items-center gap-3">
                          <h2 className="text-2xl font-black text-white">{activeClient.name}</h2>
                          <span className="text-xs bg-brand-500/20 text-brand-300 px-2.5 py-0.5 rounded-full font-bold">
                            ID #{activeClient.id}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-4 text-xs text-gray-300 mt-1.5">
                          <a
                            href={`tel:${activeClient.phone}`}
                            className="flex items-center gap-1 text-brand-400 font-semibold"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            {activeClient.phone}
                          </a>
                          {activeClient.email && (
                            <span className="flex items-center gap-1">
                              <Mail className="w-3.5 h-3.5 text-gray-400" />
                              {activeClient.email}
                            </span>
                          )}
                        </div>
                        {activeClient.notes && (
                          <p className="text-xs text-gray-400 mt-2 italic">📝 {activeClient.notes}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={openAddVehicleForClient}
                          className="bg-dark-800 hover:bg-dark-700 border border-white/15 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl flex items-center gap-1.5"
                        >
                          <Car className="w-4 h-4 text-brand-400" />
                          <span>+ Dodaj samochód</span>
                        </button>
                        <button
                          onClick={() => openNewRepairModal()}
                          className="bg-brand-500 hover:bg-brand-400 text-dark-950 text-xs font-black px-4 py-2.5 rounded-xl flex items-center gap-1.5 shadow-lg"
                        >
                          <Plus className="w-4 h-4 stroke-[2.5]" />
                          <span>+ Nowa naprawa / Kosztorys</span>
                        </button>
                      </div>
                    </div>

                    {/* Client's Registered Vehicles with VIN, Oil Change & Timing Belt Book */}
                    <div className="mt-5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                        Samochody i Elektroniczna Książka Serwisowa ({activeClientVehicles.length}):
                      </h3>
                      <div className="grid sm:grid-cols-2 gap-3.5">
                        {activeClientVehicles.map((veh) => (
                          <div
                            key={veh.id}
                            className="bg-dark-950 border border-white/10 rounded-2xl p-4 space-y-3"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-white text-sm">
                                    {veh.make} {veh.model} ({veh.year})
                                  </span>
                                  <span className="bg-brand-500 text-dark-950 font-black text-[11px] px-2 py-0.5 rounded">
                                    {veh.plate}
                                  </span>
                                </div>
                                <div className="text-xs text-gray-400 mt-1 space-y-0.5">
                                  <div>
                                    Silnik: <strong className="text-gray-200">{veh.engine || "—"}</strong> • Stan licznika:{" "}
                                    <strong className="text-brand-400">{veh.mileage.toLocaleString("pl-PL")} km</strong>
                                  </div>
                                  <div className="font-mono text-[11px] text-gray-300">
                                    VIN: <strong>{veh.vin || "Brak VIN"}</strong>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => openEditVehicleForClient(veh)}
                                  className="p-1.5 rounded-lg bg-dark-800 hover:bg-brand-500 text-gray-300 hover:text-dark-950 transition-colors"
                                  title="Edytuj VIN, wymianę oleju i rozrząd"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => openNewRepairModal(veh.id)}
                                  className="text-[11px] font-bold bg-dark-800 hover:bg-brand-500 text-brand-300 hover:text-dark-950 px-2.5 py-1.5 rounded-xl shrink-0 transition-colors"
                                >
                                  + Kosztorys
                                </button>
                              </div>
                            </div>

                            {/* Oil & Timing Belt Info Badges */}
                            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[11px]">
                              <div className="bg-dark-900 p-2 rounded-xl border border-white/5">
                                <span className="text-brand-400 font-bold block">🛢️ Wymiana oleju:</span>
                                <span className="text-gray-300 block">
                                  Data: <strong>{veh.oilChangeDate || "—"}</strong>
                                </span>
                                <span className="text-gray-400 block">
                                  Licznik:{" "}
                                  <strong>
                                    {veh.oilChangeMileage
                                      ? `${veh.oilChangeMileage.toLocaleString("pl-PL")} km`
                                      : "—"}
                                  </strong>
                                </span>
                              </div>
                              <div className="bg-dark-900 p-2 rounded-xl border border-white/5">
                                <span className="text-brand-400 font-bold block">⚙️ Rozrząd robiony:</span>
                                <span className="text-gray-300 block">
                                  Data: <strong>{veh.timingBeltDate || "—"}</strong>
                                </span>
                                <span className="text-gray-400 block">
                                  Licznik:{" "}
                                  <strong>
                                    {veh.timingBeltMileage
                                      ? `${veh.timingBeltMileage.toLocaleString("pl-PL")} km`
                                      : "—"}
                                  </strong>
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Repair History & Detailed Cost Estimates */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-black text-white flex items-center gap-2">
                        <FileText className="w-5 h-5 text-brand-400" />
                        <span>Historia Napraw i Kosztorysy ({activeClientRepairs.length})</span>
                      </h3>
                    </div>

                    {activeClientRepairs.length === 0 ? (
                      <div className="bg-dark-900 border border-dashed border-white/15 rounded-3xl p-10 text-center">
                        <Wrench className="w-8 h-8 text-gray-600 mx-auto mb-2" />
                        <p className="text-sm text-gray-400">
                          Brak zapisanych napraw dla tego klienta. Kliknij „+ Nowa naprawa / Kosztorys”, aby utworzyć pierwszy kosztorys części i robocizny.
                        </p>
                      </div>
                    ) : (
                      activeClientRepairs.map((rep) => {
                        const veh = vehicles.find((v) => v.id === rep.vehicleId);
                        return (
                          <div
                            key={rep.id}
                            className="bg-dark-900 border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
                              <div>
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                  <span className="text-xs font-bold bg-brand-500/20 text-brand-300 border border-brand-500/30 px-2.5 py-0.5 rounded-lg">
                                    📅 {rep.date}
                                  </span>
                                  {veh && (
                                    <span className="text-xs font-bold bg-dark-800 text-white px-2.5 py-0.5 rounded-lg border border-white/10">
                                      🚗 {veh.make} {veh.model} ({veh.plate})
                                    </span>
                                  )}
                                  <span className="text-xs text-gray-400">
                                    Przebieg: <strong className="text-gray-200">{rep.mileage.toLocaleString("pl-PL")} km</strong>
                                  </span>
                                </div>
                                <h4 className="text-lg font-black text-white mt-1">{rep.title}</h4>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => setPrintableRepair(rep)}
                                  className="text-xs bg-dark-800 hover:bg-dark-700 border border-white/15 text-gray-200 font-bold px-3 py-2 rounded-xl flex items-center gap-1.5"
                                >
                                  <Printer className="w-3.5 h-3.5 text-brand-400" />
                                  <span>Karta / Drukuj kosztorys</span>
                                </button>
                                <button
                                  onClick={() => openEditRepairModal(rep)}
                                  className="p-2 rounded-xl bg-dark-800 hover:bg-brand-500 text-gray-300 hover:text-dark-950 transition-colors"
                                  title="Edytuj kosztorys"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeleteRepair(rep.id)}
                                  className="p-2 rounded-xl bg-dark-800 hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                                  title="Usuń wpis"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {rep.diagnosis && (
                              <div className="text-xs sm:text-sm text-gray-300 bg-dark-950/70 p-3.5 rounded-2xl border border-white/5">
                                <strong className="text-brand-400 block text-xs uppercase tracking-wider mb-0.5">
                                  Diagnoza i opis usterki:
                                </strong>
                                {rep.diagnosis}
                              </div>
                            )}

                            <div className="overflow-x-auto">
                              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                                <thead>
                                  <tr className="border-b border-white/10 text-[11px] uppercase text-gray-400">
                                    <th className="py-2 pr-3">Typ</th>
                                    <th className="py-2 px-3">Pozycja kosztorysu (Część / Robocizna)</th>
                                    <th className="py-2 px-3 text-right">Ilość</th>
                                    <th className="py-2 px-3 text-right">Cena jedn.</th>
                                    <th className="py-2 pl-3 text-right">Wartość</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                  {rep.items.map((item, idx) => (
                                    <tr key={idx} className="text-gray-200">
                                      <td className="py-2.5 pr-3">
                                        <span
                                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                                            item.type === "part"
                                              ? "bg-blue-500/20 text-blue-300"
                                              : "bg-brand-500/20 text-brand-300"
                                          }`}
                                        >
                                          {item.type === "part" ? "Część" : "Robocizna"}
                                        </span>
                                      </td>
                                      <td className="py-2.5 px-3 font-medium text-white">{item.name}</td>
                                      <td className="py-2.5 px-3 text-right">{item.qty} szt.</td>
                                      <td className="py-2.5 px-3 text-right">{item.unitPrice} zł</td>
                                      <td className="py-2.5 pl-3 text-right font-bold text-white">
                                        {(item.qty * item.unitPrice).toFixed(2)} zł
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>

                            <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="text-xs text-gray-400">
                                {rep.recommendations && (
                                  <span>
                                    💡 <strong className="text-gray-200">Zalecenia Michała:</strong>{" "}
                                    {rep.recommendations}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-5 shrink-0 bg-dark-950 px-4 py-2.5 rounded-2xl border border-white/10">
                                <div className="text-xs">
                                  <span className="text-gray-400 block">Części:</span>
                                  <strong className="text-white">{rep.partsTotal} zł</strong>
                                </div>
                                <div className="text-xs">
                                  <span className="text-gray-400 block">Robocizna:</span>
                                  <strong className="text-white">{rep.laborTotal} zł</strong>
                                </div>
                                <div className="text-sm pl-3 border-l border-white/10">
                                  <span className="text-[10px] uppercase tracking-wider text-brand-400 block font-bold">
                                    Razem Kosztorys:
                                  </span>
                                  <strong className="text-lg font-black text-emerald-400">
                                    {rep.totalCost} zł
                                  </strong>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
            )}

            {/* SUBTAB 2: MAILING & PRZYPOMNIENIA SERWISOWE (OLEJ, ROZRZĄD, PRZEGLĄD) */}
            {clientsSubTab === "mailing" && (
          <div className="space-y-6">
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                  Automatyczna Analiza Przebiegów i Terminów
                </span>
                <h2 className="text-2xl font-black text-white mt-1">
                  Centrum Mailingu i Przypomnień Serwisowych
                </h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1 max-w-3xl">
                  System analizuje stany liczników, daty wymiany oleju oraz rozrządu wpisane przez klientów lub Michała. Wybierz odbiorców i wyślij spersonalizowane przypomnienie e-mail jednym kliknięciem.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "all", label: `Wszystkie pojazdy (${enrichedVehiclesForMailing.length})` },
                  {
                    id: "oil_due",
                    label: `🛢️ Wymiana oleju wkrótce (${enrichedVehiclesForMailing.filter((v) => v.isOilDue).length})`,
                  },
                  {
                    id: "timing_due",
                    label: `⚙️ Rozrząd do kontroli (${enrichedVehiclesForMailing.filter((v) => v.isTimingDue).length})`,
                  },
                  {
                    id: "inspection_due",
                    label: `🔍 Przegląd okresowy (${enrichedVehiclesForMailing.filter((v) => v.isInspectionDue).length})`,
                  },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setMailFilter(f.id as any)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                      mailFilter === f.id
                        ? "bg-brand-500 text-dark-950 shadow"
                        : "bg-dark-800 text-gray-300 hover:bg-dark-700 border border-white/10"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              {/* Left Column: Recipients Selection Table */}
              <div className="lg:col-span-7 bg-dark-900 border border-white/10 rounded-3xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-white text-base flex items-center gap-2">
                    <Users className="w-5 h-5 text-brand-400" />
                    <span>1. Wybierz klientów i pojazdy do wysyłki ({selectedVehicleIdsForMail.length} zaznaczonych)</span>
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedVehicleIdsForMail(filteredMailingVehicles.map((v) => v.id))
                      }
                      className="text-xs font-bold text-brand-400 hover:underline"
                    >
                      Zaznacz widoczne
                    </button>
                    <span className="text-gray-600">•</span>
                    <button
                      type="button"
                      onClick={() => setSelectedVehicleIdsForMail([])}
                      className="text-xs text-gray-400 hover:text-white"
                    >
                      Odznacz
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
                  {filteredMailingVehicles.map((item) => {
                    const checked = selectedVehicleIdsForMail.includes(item.id);
                    return (
                      <div
                        key={item.id}
                        onClick={() => toggleVehicleForMailing(item.id)}
                        className={`p-4 rounded-2xl border cursor-pointer transition-all flex items-start justify-between gap-3 ${
                          checked
                            ? "bg-brand-500/15 border-brand-500"
                            : "bg-dark-950/80 border-white/10 hover:border-white/25"
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-white text-sm">
                              {item.clientName}
                            </span>
                            <span className="text-xs text-brand-400 font-semibold">
                              ✉️ {item.clientEmail || "brak-email"}
                            </span>
                            <span className="text-xs text-gray-400">📞 {item.clientPhone}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="bg-dark-800 text-white font-bold px-2 py-0.5 rounded border border-white/10">
                              🚗 {item.make} {item.model} ({item.plate})
                            </span>
                            <span className="font-mono text-[11px] text-gray-400">
                              VIN: {item.vin || "—"}
                            </span>
                            <span className="text-gray-300">
                              Licznik: <strong>{item.mileage.toLocaleString("pl-PL")} km</strong>
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                            <span
                              className={`px-2.5 py-0.5 rounded-lg font-semibold ${
                                item.isOilDue
                                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                                  : "bg-dark-900 text-gray-400"
                              }`}
                            >
                              🛢️ Olej: {item.oilChangeDate || "—"} ({item.oilChangeMileage || 0} km){" "}
                              {item.kmToOil !== null
                                ? item.kmToOil <= 0
                                  ? `• PRZEKROCZONO o ${Math.abs(item.kmToOil)} km!`
                                  : `• za ${item.kmToOil} km`
                                : ""}
                            </span>
                            <span
                              className={`px-2.5 py-0.5 rounded-lg font-semibold ${
                                item.isTimingDue
                                  ? "bg-red-500/20 text-red-300 border border-red-500/40"
                                  : "bg-dark-900 text-gray-400"
                              }`}
                            >
                              ⚙️ Rozrząd: {item.timingBeltDate || "—"} ({item.timingBeltMileage || 0} km)
                            </span>
                          </div>
                        </div>

                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {}}
                          className="mt-1 w-4 h-4 accent-brand-500"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Compose & Send Email Campaign */}
              <div className="lg:col-span-5 bg-dark-900 border border-brand-500/30 rounded-3xl p-6 space-y-4">
                <h3 className="font-black text-white text-base flex items-center gap-2">
                  <Send className="w-5 h-5 text-brand-400" />
                  <span>2. Szablon i treść wiadomości e-mail</span>
                </h3>

                <form onSubmit={handleSendBulkMailing} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Wybierz gotowy szablon przypomnienia:
                    </label>
                    <select
                      value={selectedTemplateKey}
                      onChange={(e) => handleSelectMailTemplate(e.target.value)}
                      className="w-full bg-dark-950 border border-brand-500/40 rounded-xl px-3.5 py-2.5 text-xs text-white font-bold"
                    >
                      {Object.entries(MAILING_TEMPLATES).map(([k, tpl]) => (
                        <option key={k} value={k}>
                          {tpl.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Temat wiadomości e-mail:
                    </label>
                    <input
                      type="text"
                      required
                      value={mailSubject}
                      onChange={(e) => setMailSubject(e.target.value)}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Treść wiadomości (automatycznie podstawia dane klienta, VIN, przebieg, datę oleju i rozrządu):
                    </label>
                    <textarea
                      rows={11}
                      required
                      value={mailBody}
                      onChange={(e) => setMailBody(e.target.value)}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-gray-200 leading-relaxed font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={sendingMail || selectedVehicleIdsForMail.length === 0}
                    className="w-full bg-brand-500 hover:bg-brand-400 disabled:opacity-40 text-dark-950 font-black py-3.5 rounded-2xl text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {sendingMail
                        ? "Wysyłanie przypomnień..."
                        : `Wyślij mailing przypominający (${selectedVehicleIdsForMail.length} odbiorców)`}
                    </span>
                  </button>
                </form>
              </div>
            </div>

            {/* Sent Mailing History Log */}
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-6 space-y-4">
              <h3 className="font-black text-white text-base flex items-center gap-2">
                <Bell className="w-5 h-5 text-brand-400" />
                <span>Historia wysłanych przypomnień mailingowych ({mailLogs.length})</span>
              </h3>

              {mailLogs.length === 0 ? (
                <p className="text-xs text-gray-500">
                  Nie wysłano jeszcze żadnych wiadomości przypominających. Zaznacz klientów powyżej i kliknij „Wyślij mailing przypominający”.
                </p>
              ) : (
                <div className="space-y-2.5 max-h-80 overflow-y-auto">
                  {mailLogs.map((log) => (
                    <div
                      key={log.id}
                      className="bg-dark-950 border border-white/10 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full">
                            Wysłano
                          </span>
                          <strong className="text-white">{log.recipientName}</strong>
                          <span className="text-brand-400">({log.recipientEmail})</span>
                          {log.vehicleInfo && (
                            <span className="text-gray-400">• 🚗 {log.vehicleInfo}</span>
                          )}
                        </div>
                        <div className="font-bold text-gray-200">{log.subject}</div>
                        <p className="text-gray-400 line-clamp-2 whitespace-pre-line">{log.body}</p>
                      </div>
                      <span className="text-[11px] text-gray-500 shrink-0">
                        {new Date(log.sentAt).toLocaleString("pl-PL")}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* CATEGORY 5: EDYTOR CENNIKA USŁUG I CZASÓW PRACY                       */}
        {/* ===================================================================== */}
        {activeTab === "cennik" && (
          <div className="space-y-6">
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-black text-white">
                  Edytowalny Cennik Usług i Czasów Pracy
                </h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">
                  Wszystkie zmiany cen i czasów trwania usług aktualizują się natychmiast na stronie głównej, w czacie Wirtualnego Asystenta Przemka oraz w kalkulatorze przepływu pracy w terminarzu.
                </p>
              </div>
              <button
                onClick={openNewServiceModal}
                className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs sm:text-sm px-5 py-3.5 rounded-2xl flex items-center gap-2 shrink-0 shadow-lg"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                <span>Dodaj nową usługę</span>
              </button>
            </div>

            {["Mechanika Pojazdowa", "Wulkanizacja", "Geometria Kół"].map((cat) => {
              const catServices = services.filter((s) => s.category === cat);
              return (
                <div key={cat} className="bg-dark-900 border border-white/10 rounded-3xl overflow-hidden">
                  <div className="px-6 py-4 bg-dark-800/80 border-b border-white/10 flex items-center justify-between">
                    <h3 className="font-black text-white text-base flex items-center gap-2">
                      <Wrench className="w-4 h-4 text-brand-400" />
                      <span>{cat}</span>
                    </h3>
                    <span className="text-xs text-gray-400">{catServices.length} pozycji</span>
                  </div>

                  <div className="divide-y divide-white/5">
                    {catServices.map((srv) => (
                      <div
                        key={srv.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-dark-800/30 transition-colors"
                      >
                        <div className="space-y-1 max-w-2xl">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-sm sm:text-base">{srv.name}</span>
                            {srv.popular === 1 && (
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-300">
                                Popularne
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-400">{srv.description}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 shrink-0">
                          <div className="bg-dark-950 px-3.5 py-2 rounded-xl border border-white/10 text-xs">
                            <span className="text-gray-400 block text-[10px]">Domyślny czas:</span>
                            <strong className="text-white flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5 text-brand-400" />
                              {srv.durationMinutes} min
                            </strong>
                          </div>

                          <div className="bg-dark-950 px-3.5 py-2 rounded-xl border border-white/10 text-xs min-w-[120px]">
                            <span className="text-gray-400 block text-[10px]">Widełki cenowe:</span>
                            <strong className="text-brand-400 text-sm font-black">
                              {srv.priceFrom} – {srv.priceTo} zł
                            </strong>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => openEditServiceModal(srv)}
                              className="bg-dark-800 hover:bg-brand-500 text-gray-200 hover:text-dark-950 font-bold text-xs px-3 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edytuj</span>
                            </button>
                            <button
                              onClick={() => handleDeleteService(srv.id)}
                              className="bg-dark-800 hover:bg-red-500/20 text-gray-400 hover:text-red-400 p-2.5 rounded-xl transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 5: USTAWIENIA WARSZTATU, PIN ADMINA, WTYCZKI HURTOWNI & PRZEMEK   */}
        {/* ===================================================================== */}
        {activeTab === "ustawienia" && (
          <form onSubmit={handleSaveSettings} className="max-w-4xl space-y-6">
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-6 sm:p-8 space-y-5">
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Settings className="w-5 h-5 text-brand-400" />
                <span>Dane kontaktowe warsztatu Auto Ciosek i zabezpieczenia</span>
              </h2>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Nazwa warsztatu
                  </label>
                  <input
                    type="text"
                    value={settings.workshopName || ""}
                    onChange={(e) => setSettings({ ...settings, workshopName: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Telefon kontaktowy Michała
                  </label>
                  <input
                    type="text"
                    value={settings.phone || ""}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Adres warsztatu
                  </label>
                  <input
                    type="text"
                    value={settings.address || ""}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Godziny otwarcia (Pon - Pt)
                  </label>
                  <input
                    type="text"
                    value={settings.hoursWeekdays || ""}
                    onChange={(e) => setSettings({ ...settings, hoursWeekdays: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Godziny otwarcia (Sobota)
                  </label>
                  <input
                    type="text"
                    value={settings.hoursSaturday || ""}
                    onChange={(e) => setSettings({ ...settings, hoursSaturday: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-400 mb-1.5">
                    Kod PIN logowania do Panelu Administracyjnego
                  </label>
                  <input
                    type="text"
                    value={settings.adminPin || "1234"}
                    onChange={(e) => setSettings({ ...settings, adminPin: e.target.value })}
                    className="w-full bg-dark-950 border border-brand-500/40 rounded-xl px-4 py-2.5 text-sm text-white font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="bg-dark-900 border border-brand-500/30 rounded-3xl p-6 sm:p-8 space-y-5">
              <div className="flex items-center gap-3.5">
                <img
                  src="/marcin-avatar.jpg"
                  alt="Doradca Przemek"
                  className="w-12 h-12 rounded-full object-cover border-2 border-brand-400 shrink-0"
                />
                <div>
                  <h3 className="text-lg font-black text-white">
                    Konfiguracja Wirtualnego Doradcy Przemka (Hybrydowy Silnik AI)
                  </h3>
                  <p className="text-xs text-gray-400">
                    Przemek działa od razu w oparciu o wbudowany silnik diagnostyczny i żywy cennik Michała. Opcjonalnie możesz wkleić klucz Google Gemini API, aby odblokować pełny model generatywny Gemini 2.5 Flash.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Klucz Gemini API (opcjonalnie)
                </label>
                <input
                  type="password"
                  placeholder="AIzaSy... (pozostaw puste, aby korzystać z wbudowanego silnika diagnostycznego)"
                  value={settings.geminiApiKey || ""}
                  onChange={(e) => setSettings({ ...settings, geminiApiKey: e.target.value })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-4 py-2.5 text-sm text-white"
                />
              </div>
            </div>

            {/* WHOLESALE SUPPLIER API PLUGINS CONFIGURATION */}
            <div className="bg-dark-900 border border-emerald-500/30 rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center shrink-0">
                    <Plug className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white">
                      Wtyczki API Hurtowni Motoryzacyjnych (B2B)
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Wpisz dane dostępowe API z Twoich kont B2B u dostawców części. Aktywne wtyczki zasilają na żywo{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab("magazyn");
                          setInventorySubTab("hurtownie");
                        }}
                        className="text-brand-400 font-bold hover:underline"
                      >
                        Przeglądarkę części w hurtowniach
                      </button>{" "}
                      oraz umożliwiają bezpośrednie zamawianie z aplikacji.
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                {SUPPLIER_PLUGINS.map((plugin) => {
                  const enabledKey = `supplier_${plugin.key}_enabled`;
                  const isEnabled = settings[enabledKey] === "1";
                  const testRes = supplierTestResults[plugin.key];

                  return (
                    <div
                      key={plugin.key}
                      className={`bg-dark-950 border rounded-2xl p-5 space-y-4 transition-all ${
                        isEnabled ? "border-brand-500/35" : "border-white/10 opacity-80"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isEnabled}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  [enabledKey]: e.target.checked ? "1" : "0",
                                })
                              }
                              className="sr-only peer"
                            />
                            <div className="w-11 h-6 bg-dark-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500 border border-white/15"></div>
                          </label>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="font-black text-white text-sm sm:text-base">
                                {plugin.name}
                              </h4>
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-dark-800 text-gray-300 border border-white/10">
                                {plugin.protocol}
                              </span>
                            </div>
                            <p className="text-[11px] text-gray-400 mt-0.5">{plugin.howToGetKeys}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <a
                            href={plugin.docsUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-bold text-gray-400 hover:text-brand-400 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-dark-900 border border-white/10"
                          >
                            <span>Portal / Docs</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                          <button
                            type="button"
                            disabled={testingSupplierKey === plugin.key}
                            onClick={() => handleTestSupplierConnection(plugin.key)}
                            className="text-xs font-bold bg-dark-800 hover:bg-brand-500 text-brand-300 hover:text-dark-950 border border-brand-500/40 px-3.5 py-1.5 rounded-xl transition-all"
                          >
                            {testingSupplierKey === plugin.key
                              ? "Testowanie..."
                              : "Testuj połączenie"}
                          </button>
                        </div>
                      </div>

                      <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-white/5">
                        {plugin.fields.map((f) => (
                          <div key={f.settingKey}>
                            <label className="block text-[11px] font-semibold text-gray-300 mb-1">
                              {f.label}
                            </label>
                            {f.type === "select" ? (
                              <select
                                value={settings[f.settingKey] || f.options?.[0]?.value || ""}
                                onChange={(e) =>
                                  setSettings({ ...settings, [f.settingKey]: e.target.value })
                                }
                                className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                              >
                                {f.options?.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={f.type}
                                placeholder={f.placeholder}
                                value={settings[f.settingKey] || ""}
                                onChange={(e) =>
                                  setSettings({ ...settings, [f.settingKey]: e.target.value })
                                }
                                className="w-full bg-dark-900 border border-white/15 focus:border-brand-500 rounded-xl px-3 py-2 text-xs text-white outline-none font-mono"
                              />
                            )}
                          </div>
                        ))}
                      </div>

                      {testRes && (
                        <div
                          className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold border ${
                            testRes.ok
                              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                              : "bg-amber-500/15 border-amber-500/40 text-amber-200"
                          }`}
                        >
                          {testRes.ok ? "✅ " : "ℹ️ "}
                          {testRes.message}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black px-8 py-4 rounded-2xl text-sm flex items-center gap-2 shadow-lg"
            >
              <Save className="w-4 h-4" />
              <span>Zapisz wszystkie ustawienia i klucze API</span>
            </button>
          </form>
        )}

        {/* ===================================================================== */}
        {/* CATEGORY 6: DODAWANIE PRACOWNIKÓW & ZESPÓŁ WARSZTATU                  */}
        {/* ===================================================================== */}
        {activeTab === "pracownicy" && (
          <div className="space-y-6">
            <div className="bg-dark-900 border border-white/10 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                  Zarządzanie Kadrą i Dostępami PIN
                </span>
                <h2 className="text-2xl font-black text-white mt-0.5">
                  Pracownicy Warsztatu Auto Ciosek
                </h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1 max-w-2xl">
                  Dodawaj mechaników, wulkanizatorów i diagnostów, przypisuj ich do stanowisk roboczych oraz nadawaj indywidualne kody PIN do logowania na zapleczu.
                </p>
              </div>
              <button
                onClick={openNewEmployeeModal}
                className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs sm:text-sm px-5 py-3.5 rounded-2xl flex items-center gap-2 shrink-0 shadow-lg transition-all"
              >
                <UserPlus className="w-4 h-4 stroke-[2.5]" />
                <span>Dodaj pracownika</span>
              </button>
            </div>

            {/* Team KPIs */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-5">
                <span className="text-xs text-gray-400 block">Liczba pracowników</span>
                <strong className="text-2xl font-black text-white mt-1 block">
                  {employees.length} osób
                </strong>
              </div>
              <div className="bg-dark-900 border border-emerald-500/25 rounded-2xl p-5">
                <span className="text-xs text-gray-400 block">Aktywne konta z PIN-em</span>
                <strong className="text-2xl font-black text-emerald-400 mt-1 block">
                  {employees.filter((e) => e.active === 1).length} aktywnych
                </strong>
              </div>
              <div className="bg-dark-900 border border-brand-500/25 rounded-2xl p-5">
                <span className="text-xs text-gray-400 block">Obsadzone stanowiska</span>
                <strong className="text-2xl font-black text-brand-400 mt-1 block">
                  {new Set(employees.filter((e) => e.active === 1).map((e) => e.assignedBay)).size} / 3 stanowiska
                </strong>
              </div>
            </div>

            {employees.length === 0 ? (
              <div className="bg-dark-900 border border-dashed border-white/15 rounded-3xl p-12 text-center space-y-3">
                <UserPlus className="w-10 h-10 text-gray-600 mx-auto" />
                <p className="text-sm text-gray-400">
                  Brak dodanych pracowników. Kliknij „Dodaj pracownika”, aby utworzyć pierwsze konto mechanika.
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {employees.map((emp) => {
                  const bayObj = BAYS.find((b) => b.id === Number(emp.assignedBay));
                  const pinVisible = visiblePinIds.includes(emp.id);
                  return (
                    <div
                      key={emp.id}
                      className={`bg-dark-900 border rounded-3xl p-5 sm:p-6 space-y-4 transition-all ${
                        emp.active === 1
                          ? "border-white/10 hover:border-brand-500/40"
                          : "border-white/5 opacity-65"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <label
                            className="relative group cursor-pointer shrink-0"
                            title="Kliknij, aby wgrać lub zmienić zdjęcie pracownika"
                          >
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleQuickEmployeeAvatarUpload(emp, e)}
                              className="hidden"
                            />
                            {emp.avatar ? (
                              <img
                                src={emp.avatar}
                                alt={emp.name}
                                className={`w-14 h-14 rounded-2xl object-cover border-2 transition-all ${
                                  emp.active === 1
                                    ? "border-brand-500/50 group-hover:border-brand-400"
                                    : "border-white/10 grayscale"
                                }`}
                              />
                            ) : (
                              <div
                                className={`w-14 h-14 rounded-2xl font-black text-sm flex items-center justify-center transition-all ${
                                  emp.active === 1
                                    ? "bg-brand-500/20 text-brand-400 border border-brand-500/40 group-hover:border-brand-400"
                                    : "bg-dark-800 text-gray-500 border border-white/10"
                                }`}
                              >
                                {getInitials(emp.name)}
                              </div>
                            )}
                            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-brand-500 text-dark-950 flex items-center justify-center shadow-lg border-2 border-dark-900 group-hover:scale-110 transition-transform">
                              <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                            </span>
                          </label>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-black text-white text-base">{emp.name}</h3>
                              <span
                                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                                  emp.active === 1
                                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                                    : "bg-red-500/20 text-red-300 border border-red-500/30"
                                }`}
                              >
                                {emp.active === 1 ? "Aktywny" : "Nieaktywny"}
                              </span>
                            </div>
                            <p className="text-xs text-brand-400 font-semibold mt-0.5 flex items-center gap-1">
                              <Briefcase className="w-3.5 h-3.5" />
                              <span>{emp.role}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => openEditEmployeeModal(emp)}
                            className="p-2 rounded-xl bg-dark-800 hover:bg-brand-500 text-gray-300 hover:text-dark-950 transition-colors"
                            title="Edytuj pracownika"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteEmployee(emp.id)}
                            className="p-2 rounded-xl bg-dark-800 hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                            title="Usuń pracownika"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {emp.specialty && (
                        <div className="bg-dark-950/80 border border-white/5 rounded-2xl p-3 text-xs text-gray-300">
                          <span className="text-[10px] font-bold uppercase text-gray-500 block mb-0.5">
                            Specjalizacja:
                          </span>
                          {emp.specialty}
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-2.5 text-xs">
                        <div className="bg-dark-950 rounded-xl p-3 border border-white/5">
                          <span className="text-[10px] text-gray-500 block">Przypisane stanowisko</span>
                          <strong className="text-white">
                            {bayObj ? bayObj.short : `Stanowisko #${emp.assignedBay}`}
                          </strong>
                        </div>
                        <div className="bg-dark-950 rounded-xl p-3 border border-white/5 flex items-center justify-between gap-2">
                          <div>
                            <span className="text-[10px] text-gray-500 block">Kod PIN logowania</span>
                            <strong className="font-mono text-brand-400 tracking-widest">
                              {emp.pin ? (pinVisible ? emp.pin : "••••") : "Brak PIN"}
                            </strong>
                          </div>
                          {emp.pin && (
                            <button
                              type="button"
                              onClick={() =>
                                setVisiblePinIds((prev) =>
                                  prev.includes(emp.id)
                                    ? prev.filter((id) => id !== emp.id)
                                    : [...prev, emp.id]
                                )
                              }
                              className="p-1.5 rounded-lg bg-dark-800 text-gray-400 hover:text-white"
                              title={pinVisible ? "Ukryj PIN" : "Pokaż PIN"}
                            >
                              {pinVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="space-y-0.5 text-gray-400">
                          {emp.phone && (
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3.5 h-3.5 text-brand-400" />
                              <a href={`tel:${emp.phone}`} className="text-gray-200 hover:underline">
                                {emp.phone}
                              </a>
                            </div>
                          )}
                          {emp.email && (
                            <div className="flex items-center gap-1.5">
                              <Mail className="w-3.5 h-3.5 text-gray-500" />
                              <span>{emp.email}</span>
                            </div>
                          )}
                          {emp.hiredAt && (
                            <div className="text-[11px] text-gray-500">
                              W zespole od: {emp.hiredAt}
                            </div>
                          )}
                        </div>

                        <button
                          onClick={() => handleToggleEmployeeActive(emp)}
                          className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all ${
                            emp.active === 1
                              ? "bg-dark-800 hover:bg-red-500/20 text-gray-300 hover:text-red-300 border-white/10"
                              : "bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-dark-950 border-emerald-500/30"
                          }`}
                        >
                          {emp.active === 1 ? "Zablokuj dostęp" : "Aktywuj dostęp"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ===================================================================== */}
        {/* CATEGORY 7: PROFIL ADMINA (WŁAŚCICIEL, STATYSTYKI, BEZPIECZEŃSTWO)    */}
        {/* ===================================================================== */}
        {activeTab === "profil_admina" && (
          <div className="space-y-6">
            {/* Hero Profile Banner */}
            <div className="bg-gradient-to-br from-dark-900 via-dark-900 to-brand-950/40 border border-brand-500/30 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="flex flex-col items-center gap-2 shrink-0">
                  <label
                    className="relative group cursor-pointer"
                    title="Kliknij, aby wgrać zdjęcie właściciela"
                  >
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAdminAvatarUpload}
                      className="hidden"
                    />
                    {settings.adminAvatar ? (
                      <img
                        src={settings.adminAvatar}
                        alt={settings.ownerName || "Michał Ciosek"}
                        className="w-24 h-24 rounded-3xl object-cover border-2 border-brand-400 shadow-[0_0_30px_rgba(245,158,11,0.3)] group-hover:brightness-90 transition-all"
                      />
                    ) : (
                      <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-brand-400 to-brand-600 text-dark-950 font-black text-2xl flex items-center justify-center shadow-[0_0_30px_rgba(245,158,11,0.35)]">
                        {getInitials(settings.ownerName || "Michał Ciosek")}
                      </div>
                    )}
                    <span className="absolute -bottom-1.5 -right-1.5 w-8 h-8 rounded-xl bg-brand-500 text-dark-950 flex items-center justify-center shadow-lg border-2 border-dark-900 group-hover:scale-110 transition-transform">
                      <Camera className="w-4 h-4 stroke-[2.5]" />
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="text-[11px] font-bold text-brand-400 hover:text-brand-300 cursor-pointer">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAdminAvatarUpload}
                        className="hidden"
                      />
                      {settings.adminAvatar ? "Zmień zdjęcie" : "Wgraj zdjęcie"}
                    </label>
                    {settings.adminAvatar && (
                      <>
                        <span className="text-gray-600">•</span>
                        <button
                          type="button"
                          onClick={handleRemoveAdminAvatar}
                          className="text-[11px] font-bold text-red-400 hover:text-red-300"
                        >
                          Usuń
                        </button>
                      </>
                    )}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-2xl font-black text-white">
                      {settings.ownerName || "Michał Ciosek"}
                    </h2>
                    <span className="inline-flex items-center gap-1 bg-brand-500/20 text-brand-300 border border-brand-500/40 text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                      <BadgeCheck className="w-3.5 h-3.5" />
                      <span>Administrator Główny</span>
                    </span>
                  </div>
                  <p className="text-sm text-brand-400 font-semibold mt-0.5">
                    {settings.adminTitle || "Właściciel & Główny Mechanik"}
                  </p>
                  <p className="text-xs text-gray-400 mt-1.5 max-w-xl">
                    {settings.adminBio ||
                      "Założyciel warsztatu Auto Ciosek. Nadzór nad mechaniką pojazdową, geometrią kół 3D i obsługą klienta."}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 shrink-0">
                <div className="bg-dark-950/90 border border-white/10 rounded-2xl px-4 py-3 text-xs">
                  <span className="text-gray-400 block">Aktywna sesja:</span>
                  <strong className="text-emerald-400 flex items-center gap-1.5 mt-0.5">
                    <UserCheck className="w-4 h-4" />
                    <span>
                      {currentUser.ownerName} ({currentUser.userRoleTitle})
                    </span>
                  </strong>
                </div>
                <button
                  onClick={handleAdminLogout}
                  className="bg-red-500/15 hover:bg-red-500/30 border border-red-500/30 text-red-300 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center justify-center gap-2 transition-all"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Wyloguj z bieżącej sesji</span>
                </button>
              </div>
            </div>

            {/* Workshop Summary Metrics */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-4">
                <span className="text-xs text-gray-400 block">Klienci w bazie</span>
                <strong className="text-2xl font-black text-white mt-1 block">{clients.length}</strong>
              </div>
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-4">
                <span className="text-xs text-gray-400 block">Zarejestrowane auta</span>
                <strong className="text-2xl font-black text-brand-400 mt-1 block">
                  {vehicles.length}
                </strong>
              </div>
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-4">
                <span className="text-xs text-gray-400 block">Karty napraw</span>
                <strong className="text-2xl font-black text-emerald-400 mt-1 block">
                  {repairs.length}
                </strong>
              </div>
              <div className="bg-dark-900 border border-white/10 rounded-2xl p-4">
                <span className="text-xs text-gray-400 block">Zespół warsztatu</span>
                <strong className="text-2xl font-black text-blue-300 mt-1 block">
                  {employees.length + 1} osób
                </strong>
              </div>
            </div>

            <div className="grid xl:grid-cols-12 gap-6">
              {/* Left: Edit Admin Profile Info */}
              <form
                onSubmit={handleSaveSettings}
                className="xl:col-span-7 bg-dark-900 border border-white/10 rounded-3xl p-6 space-y-4"
              >
                <h3 className="font-black text-white text-base flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-brand-400" />
                  <span>Dane właściciela i profilu administratora</span>
                </h3>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Imię i nazwisko właściciela
                    </label>
                    <input
                      type="text"
                      value={settings.ownerName || ""}
                      onChange={(e) => setSettings({ ...settings, ownerName: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Stanowisko / Rola
                    </label>
                    <input
                      type="text"
                      value={settings.adminTitle || ""}
                      onChange={(e) => setSettings({ ...settings, adminTitle: e.target.value })}
                      placeholder="np. Właściciel & Główny Mechanik"
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Służbowy e-mail administratora
                    </label>
                    <input
                      type="email"
                      value={settings.adminEmail || ""}
                      onChange={(e) => setSettings({ ...settings, adminEmail: e.target.value })}
                      placeholder="michal@autociosek.pl"
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Bezpośredni telefon kontaktowy
                    </label>
                    <input
                      type="text"
                      value={settings.phone || ""}
                      onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Opis / Bio właściciela
                    </label>
                    <textarea
                      rows={3}
                      value={settings.adminBio || ""}
                      onChange={(e) => setSettings({ ...settings, adminBio: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black px-6 py-3 rounded-2xl text-xs sm:text-sm flex items-center gap-2 shadow-lg"
                >
                  <Save className="w-4 h-4" />
                  <span>Zapisz profil admina</span>
                </button>
              </form>

              {/* Right: Dedicated Admin PIN Security Panel */}
              <form
                onSubmit={handleUpdateAdminPin}
                className="xl:col-span-5 bg-dark-900 border border-brand-500/25 rounded-3xl p-6 space-y-4 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <h3 className="font-black text-white text-base flex items-center gap-2">
                    <Lock className="w-5 h-5 text-brand-400" />
                    <span>Zmiana kodu PIN administratora</span>
                  </h3>
                  <p className="text-xs text-gray-400 leading-relaxed">
                    Kod PIN administratora daje pełny dostęp do wszystkich kategorii panelu. Pracownicy logują się swoimi indywidualnymi PIN-ami ustawionymi w kategorii{" "}
                    <button
                      type="button"
                      onClick={() => setActiveTab("pracownicy")}
                      className="text-brand-400 font-bold hover:underline"
                    >
                      Dodawanie pracowników
                    </button>
                    .
                  </p>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Nowy kod PIN (min. 4 znaki)
                    </label>
                    <input
                      type="password"
                      required
                      value={newAdminPin}
                      onChange={(e) => setNewAdminPin(e.target.value)}
                      placeholder="••••"
                      className="w-full bg-dark-950 border border-white/15 focus:border-brand-500 rounded-xl px-4 py-2.5 text-sm text-white tracking-widest font-bold"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Powtórz nowy kod PIN
                    </label>
                    <input
                      type="password"
                      required
                      value={confirmAdminPin}
                      onChange={(e) => setConfirmAdminPin(e.target.value)}
                      placeholder="••••"
                      className="w-full bg-dark-950 border border-white/15 focus:border-brand-500 rounded-xl px-4 py-2.5 text-sm text-white tracking-widest font-bold"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full bg-dark-800 hover:bg-brand-500 text-brand-400 hover:text-dark-950 border border-brand-500/40 font-black py-3 rounded-2xl text-xs sm:text-sm transition-all flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>Zmień kod PIN administratora</span>
                </button>
              </form>
            </div>
          </div>
        )}
          </section>
        </div>
      </main>

      {/* ======================================================================= */}
      {/* MODAL 1: APPOINTMENT & WORKFLOW TIME-WINDOW EDITOR                      */}
      {/* ======================================================================= */}
      {showApptModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-2xl w-full p-6 sm:p-7 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-lg font-black text-white">
                  {editingApptId
                    ? "Edycja Okienka Czasowego i Przepływu Pracy"
                    : "Nowa Wizyta w Terminarzu Michała"}
                </h3>
                <p className="text-xs text-gray-400">
                  Dodaj usługi z cennika i dowolnie edytuj ich czasy trwania, aby precyzyjnie zaplanować obłożenie stanowiska.
                </p>
              </div>
              <button onClick={() => setShowApptModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAppointment} className="space-y-4">
              <div className="bg-dark-950 p-3.5 rounded-2xl border border-white/10">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-brand-400 mb-1.5">
                  Szybki wybór stałego klienta z bazy (opcjonalnie):
                </label>
                <select
                  value={apptForm.clientId}
                  onChange={(e) => {
                    const cId = Number(e.target.value);
                    const c = clients.find((cl) => cl.id === cId);
                    const v = vehicles.find((vh) => vh.clientId === cId);
                    if (c) {
                      setApptForm({
                        ...apptForm,
                        clientId: String(c.id),
                        vehicleId: v ? String(v.id) : "",
                        clientName: c.name,
                        clientPhone: c.phone,
                        vehicleInfo: v ? `${v.make} ${v.model} (${v.plate})` : apptForm.vehicleInfo,
                      });
                    } else {
                      setApptForm({ ...apptForm, clientId: "" });
                    }
                  }}
                  className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="">-- Wpisz ręcznie nowego klienta poniżej lub wybierz z kartoteki --</option>
                  {clients.map((c) => {
                    const v = vehicles.find((vh) => vh.clientId === c.id);
                    return (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.phone}) {v ? `• ${v.make} ${v.model} [${v.plate}]` : ""}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Klient *</label>
                  <input
                    type="text"
                    required
                    value={apptForm.clientName}
                    onChange={(e) => setApptForm({ ...apptForm, clientName: e.target.value })}
                    placeholder="Imię i nazwisko"
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Telefon *</label>
                  <input
                    type="text"
                    required
                    value={apptForm.clientPhone}
                    onChange={(e) => setApptForm({ ...apptForm, clientPhone: e.target.value })}
                    placeholder="600 000 000"
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Samochód i nr rej. *</label>
                  <input
                    type="text"
                    required
                    value={apptForm.vehicleInfo}
                    onChange={(e) => setApptForm({ ...apptForm, vehicleInfo: e.target.value })}
                    placeholder="np. Audi A4 WPR 1234"
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Data</label>
                  <input
                    type="date"
                    required
                    value={apptForm.date}
                    onChange={(e) => setApptForm({ ...apptForm, date: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Godzina startu</label>
                  <select
                    value={apptForm.startTime}
                    onChange={(e) => setApptForm({ ...apptForm, startTime: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {TIME_SLOTS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Stanowisko</label>
                  <select
                    value={apptForm.bay}
                    onChange={(e) => setApptForm({ ...apptForm, bay: Number(e.target.value) })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {BAYS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.short}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Status zlecenia</label>
                  <select
                    value={apptForm.status}
                    onChange={(e) => setApptForm({ ...apptForm, status: e.target.value as any })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    <option value="confirmed">Umówione</option>
                    <option value="in_progress">W trakcie pracy</option>
                    <option value="completed">Zakończone</option>
                    <option value="cancelled">Anulowane</option>
                  </select>
                </div>
              </div>

              <div className="bg-dark-950 border border-brand-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-brand-400">
                    Lista usług w okienku (z edytowalnymi czasami pracy):
                  </label>
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        handleAddServiceToAppt(e.target.value);
                        e.target.value = "";
                      }
                    }}
                    className="bg-dark-800 border border-brand-500/40 rounded-xl px-3 py-1.5 text-xs text-white"
                  >
                    <option value="">+ Dodaj usługę z cennika do wizyty...</option>
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        [{s.category}] {s.name} ({s.durationMinutes} min • {s.priceFrom}-{s.priceTo} zł)
                      </option>
                    ))}
                  </select>
                </div>

                {apptForm.services.length === 0 ? (
                  <p className="text-xs text-gray-500 italic">
                    Wybierz usługę z rozwijanej listy powyżej, aby dodać ją do okienka czasowego.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {apptForm.services.map((srv, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-12 gap-2 items-center bg-dark-900 p-2 rounded-xl border border-white/10 text-xs"
                      >
                        <div className="col-span-6">
                          <input
                            type="text"
                            value={srv.name}
                            onChange={(e) =>
                              handleUpdateApptServiceTimingOrPrice(idx, "name", e.target.value)
                            }
                            className="w-full bg-dark-950 border border-white/10 rounded-lg px-2.5 py-1.5 text-white"
                          />
                        </div>
                        <div className="col-span-3 flex items-center gap-1">
                          <input
                            type="number"
                            min={5}
                            step={5}
                            value={srv.durationMinutes}
                            onChange={(e) =>
                              handleUpdateApptServiceTimingOrPrice(idx, "durationMinutes", e.target.value)
                            }
                            className="w-full bg-dark-950 border border-brand-500/40 rounded-lg px-2 py-1.5 text-brand-400 font-bold text-right"
                          />
                          <span className="text-gray-400">min</span>
                        </div>
                        <div className="col-span-2 flex items-center gap-1">
                          <input
                            type="number"
                            value={srv.price}
                            onChange={(e) =>
                              handleUpdateApptServiceTimingOrPrice(idx, "price", e.target.value)
                            }
                            className="w-full bg-dark-950 border border-white/10 rounded-lg px-2 py-1.5 text-emerald-400 font-bold text-right"
                          />
                          <span className="text-gray-400">zł</span>
                        </div>
                        <div className="col-span-1 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveApptService(idx)}
                            className="text-gray-400 hover:text-red-400 p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-white/10 grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">
                      Całkowity czas okienka (koniec o{" "}
                      <strong className="text-brand-400">
                        {addMinutesToTime(apptForm.startTime, apptForm.durationMinutes)}
                      </strong>
                      ):
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={15}
                        step={5}
                        value={apptForm.durationMinutes}
                        onChange={(e) =>
                          setApptForm({ ...apptForm, durationMinutes: Number(e.target.value) })
                        }
                        className="w-28 bg-dark-900 border border-brand-500/50 rounded-xl px-3 py-1.5 text-sm font-black text-brand-400"
                      />
                      <span className="text-xs text-gray-300">minut</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">
                      Szacowany koszt całkowity wizyty (zł):
                    </label>
                    <input
                      type="number"
                      value={apptForm.estimatedCost}
                      onChange={(e) =>
                        setApptForm({ ...apptForm, estimatedCost: Number(e.target.value) })
                      }
                      className="w-36 bg-dark-900 border border-emerald-500/50 rounded-xl px-3 py-1.5 text-sm font-black text-emerald-400"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Notatki warsztatowe / zamówione części
                </label>
                <textarea
                  rows={2}
                  value={apptForm.notes}
                  onChange={(e) => setApptForm({ ...apptForm, notes: e.target.value })}
                  placeholder="np. Klient zostawia auto rano, części zamówione w InterCars..."
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                {editingApptId ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteAppointment(editingApptId)}
                    className="bg-red-500/20 hover:bg-red-500 text-red-300 hover:text-white font-bold text-xs px-4 py-2.5 rounded-xl transition-colors"
                  >
                    Usuń wizytę
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowApptModal(false)}
                    className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                  >
                    Anuluj
                  </button>
                  <button
                    type="submit"
                    className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs px-6 py-2.5 rounded-xl shadow-lg"
                  >
                    Zapisz w terminarzu
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 2: NEW CLIENT + VEHICLE MODAL                                     */}
      {/* ======================================================================= */}
      {showClientModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-black text-white">Nowy Klient i Samochód</h3>
              <button onClick={() => setShowClientModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Imię i nazwisko / Firma *
                  </label>
                  <input
                    type="text"
                    required
                    value={clientForm.name}
                    onChange={(e) => setClientForm({ ...clientForm, name: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Telefon *</label>
                  <input
                    type="text"
                    required
                    value={clientForm.phone}
                    onChange={(e) => setClientForm({ ...clientForm, phone: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">E-mail (do mailingu przypomnień)</label>
                  <input
                    type="email"
                    value={clientForm.email}
                    onChange={(e) => setClientForm({ ...clientForm, email: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Uwagi do klienta</label>
                  <input
                    type="text"
                    value={clientForm.notes}
                    onChange={(e) => setClientForm({ ...clientForm, notes: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400 block mb-3">
                  Dane pierwszego samochodu klienta (VIN, Olej, Rozrząd):
                </span>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Marka *</label>
                    <input
                      type="text"
                      required
                      placeholder="np. Audi"
                      value={clientForm.make}
                      onChange={(e) => setClientForm({ ...clientForm, make: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Model *</label>
                    <input
                      type="text"
                      required
                      placeholder="np. A4 B9"
                      value={clientForm.model}
                      onChange={(e) => setClientForm({ ...clientForm, model: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Nr rejestracyjny *</label>
                    <input
                      type="text"
                      required
                      placeholder="np. WPR 12345"
                      value={clientForm.plate}
                      onChange={(e) => setClientForm({ ...clientForm, plate: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Rok produkcji</label>
                    <input
                      type="number"
                      value={clientForm.year}
                      onChange={(e) => setClientForm({ ...clientForm, year: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Silnik</label>
                    <input
                      type="text"
                      placeholder="np. 2.0 TDI 190KM"
                      value={clientForm.engine}
                      onChange={(e) => setClientForm({ ...clientForm, engine: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Aktualny przebieg (km)</label>
                    <input
                      type="number"
                      value={clientForm.mileage}
                      onChange={(e) => setClientForm({ ...clientForm, mileage: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs text-gray-400 mb-1">Numer VIN</label>
                    <input
                      type="text"
                      placeholder="17-znakowy numer nadwozia VIN"
                      value={clientForm.vin}
                      onChange={(e) => setClientForm({ ...clientForm, vin: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white uppercase font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-brand-400 mb-1">Data wymiany oleju</label>
                    <input
                      type="date"
                      value={clientForm.oilChangeDate}
                      onChange={(e) => setClientForm({ ...clientForm, oilChangeDate: e.target.value })}
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-brand-400 mb-1">Licznik przy oleju (km)</label>
                    <input
                      type="number"
                      value={clientForm.oilChangeMileage}
                      onChange={(e) =>
                        setClientForm({ ...clientForm, oilChangeMileage: e.target.value })
                      }
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-brand-400 mb-1">Data rozrządu</label>
                    <input
                      type="date"
                      value={clientForm.timingBeltDate}
                      onChange={(e) =>
                        setClientForm({ ...clientForm, timingBeltDate: e.target.value })
                      }
                      className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowClientModal(false)}
                  className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-brand-500 text-dark-950 font-black text-xs px-6 py-2.5 rounded-xl"
                >
                  Utwórz kartotekę klienta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 3: ADD / EDIT VEHICLE & SERVICE BOOK (VIN, OLEJ, ROZRZĄD)         */}
      {/* ======================================================================= */}
      {showVehicleModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-black text-white">
                {editingVehicleId
                  ? "Edytuj Samochód i Książkę Serwisową (VIN, Olej, Rozrząd)"
                  : `Dodaj samochód dla: ${activeClient?.name}`}
              </h3>
              <button onClick={() => setShowVehicleModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveVehicle} className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Marka *</label>
                  <input
                    type="text"
                    required
                    value={vehicleForm.make}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, make: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Model *</label>
                  <input
                    type="text"
                    required
                    value={vehicleForm.model}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Nr rejestracyjny *</label>
                  <input
                    type="text"
                    required
                    value={vehicleForm.plate}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, plate: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Rok produkcji</label>
                  <input
                    type="number"
                    value={vehicleForm.year}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, year: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Silnik</label>
                  <input
                    type="text"
                    value={vehicleForm.engine}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, engine: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-brand-400 font-bold mb-1">Aktualny przebieg (km)</label>
                  <input
                    type="number"
                    value={vehicleForm.mileage}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, mileage: e.target.value })}
                    className="w-full bg-dark-950 border border-brand-500/40 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  />
                </div>
                <div className="col-span-2 sm:col-span-3">
                  <label className="block text-xs text-gray-400 mb-1">Numer nadwozia VIN</label>
                  <input
                    type="text"
                    value={vehicleForm.vin}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, vin: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono uppercase"
                  />
                </div>
              </div>

              <div className="bg-dark-950 p-3.5 rounded-2xl border border-white/10 space-y-3">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-400 block">
                  🛢️ Serwis olejowy i ⚙️ Rozrząd:
                </span>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">Data wymiany oleju</label>
                    <input
                      type="date"
                      value={vehicleForm.oilChangeDate}
                      onChange={(e) => setVehicleForm({ ...vehicleForm, oilChangeDate: e.target.value })}
                      className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">Stan licznika przy oleju (km)</label>
                    <input
                      type="number"
                      value={vehicleForm.oilChangeMileage}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, oilChangeMileage: e.target.value })
                      }
                      className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">Kiedy robiony rozrząd (data)</label>
                    <input
                      type="date"
                      value={vehicleForm.timingBeltDate}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, timingBeltDate: e.target.value })
                      }
                      className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">Stan licznika przy rozrządzie (km)</label>
                    <input
                      type="number"
                      value={vehicleForm.timingBeltMileage}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, timingBeltMileage: e.target.value })
                      }
                      className="w-full bg-dark-900 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowVehicleModal(false)}
                  className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-brand-500 text-dark-950 font-black text-xs px-6 py-2 rounded-xl"
                >
                  Zapisz dane pojazdu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 4: REPAIR HISTORY & COST ESTIMATE (KOSZTORYS) CREATOR             */}
      {/* ======================================================================= */}
      {showRepairModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-3xl w-full p-6 sm:p-7 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="text-lg font-black text-white">
                  {editingRepairId ? "Edytuj Naprawę i Kosztorys" : "Nowa Naprawa i Kosztorys dla Klienta"}
                </h3>
                <p className="text-xs text-gray-400">
                  Klient: <strong className="text-white">{activeClient?.name}</strong>
                </p>
              </div>
              <button onClick={() => setShowRepairModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRepair} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Samochód *</label>
                  <select
                    value={repairForm.vehicleId}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      const v = vehicles.find((vh) => vh.id === nextId);
                      setRepairForm({
                        ...repairForm,
                        vehicleId: nextId,
                        mileage: v?.mileage || repairForm.mileage,
                      });
                    }}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {(activeTab === "naprawy" ? vehicles : activeClientVehicles).map((v) => {
                      const owner = clients.find((c) => c.id === v.clientId);
                      return (
                        <option key={v.id} value={v.id}>
                          {v.make} {v.model} ({v.plate})
                          {activeTab === "naprawy" && owner ? ` – ${owner.name}` : ""}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Data naprawy *</label>
                  <input
                    type="date"
                    required
                    value={repairForm.date}
                    onChange={(e) => setRepairForm({ ...repairForm, date: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Przebieg przy naprawie (km)</label>
                  <input
                    type="number"
                    value={repairForm.mileage}
                    onChange={(e) => setRepairForm({ ...repairForm, mileage: Number(e.target.value) })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Tytuł zlecenia / zakres główny *
                </label>
                <input
                  type="text"
                  required
                  placeholder="np. Wymiana wahaczy przód + Pełna Geometria Kół 3D"
                  value={repairForm.title}
                  onChange={(e) => setRepairForm({ ...repairForm, title: e.target.value })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Diagnoza warsztatowa / opis usterki
                </label>
                <textarea
                  rows={2}
                  value={repairForm.diagnosis}
                  onChange={(e) => setRepairForm({ ...repairForm, diagnosis: e.target.value })}
                  placeholder="Stwierdzone usterki podczas weryfikacji..."
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white"
                />
              </div>

              <div className="bg-dark-950 border border-brand-500/30 rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-brand-400">
                    Pozycje kosztorysu (Części zamienne i Robocizna):
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      onChange={(e) => {
                        const part = inventoryParts.find((p) => p.id === Number(e.target.value));
                        if (part) {
                          setRepairForm({
                            ...repairForm,
                            items: [
                              ...repairForm.items,
                              {
                                id: String(Date.now()),
                                type: "part",
                                name: part.sku ? `${part.name} [${part.sku}]` : part.name,
                                qty: 1,
                                unitPrice: Number(part.sellPrice) || Number(part.purchasePrice) || 0,
                              },
                            ],
                          });
                          e.target.value = "";
                        }
                      }}
                      className="bg-dark-800 border border-blue-500/40 rounded-xl px-2.5 py-1 text-xs text-blue-200"
                    >
                      <option value="">+ Pobierz część z magazynu...</option>
                      {inventoryParts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (stan: {p.quantity} {p.unit} • {p.sellPrice} zł)
                        </option>
                      ))}
                    </select>
                    <select
                      onChange={(e) => {
                        const srv = services.find((s) => s.id === Number(e.target.value));
                        if (srv) {
                          setRepairForm({
                            ...repairForm,
                            items: [
                              ...repairForm.items,
                              {
                                id: String(Date.now()),
                                type: "labor",
                                name: srv.name,
                                qty: 1,
                                unitPrice: Math.round((srv.priceFrom + srv.priceTo) / 2),
                              },
                            ],
                          });
                          e.target.value = "";
                        }
                      }}
                      className="bg-dark-800 border border-brand-500/40 rounded-xl px-2.5 py-1 text-xs text-white"
                    >
                      <option value="">+ Wstaw usługę z cennika Michała...</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.priceFrom}-{s.priceTo} zł)
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setRepairForm({
                          ...repairForm,
                          items: [
                            ...repairForm.items,
                            { id: String(Date.now()), type: "part", name: "", qty: 1, unitPrice: 0 },
                          ],
                        })
                      }
                      className="text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30 px-2.5 py-1 rounded-xl"
                    >
                      + Dodaj część
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRepairForm({
                          ...repairForm,
                          items: [
                            ...repairForm.items,
                            { id: String(Date.now()), type: "labor", name: "", qty: 1, unitPrice: 0 },
                          ],
                        })
                      }
                      className="text-xs font-bold bg-brand-500/20 text-brand-300 border border-brand-500/30 px-2.5 py-1 rounded-xl"
                    >
                      + Dodaj robociznę
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {repairForm.items.map((item, idx) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center text-xs">
                      <div className="col-span-2">
                        <select
                          value={item.type}
                          onChange={(e) => {
                            const next = [...repairForm.items];
                            next[idx].type = e.target.value as "part" | "labor";
                            setRepairForm({ ...repairForm, items: next });
                          }}
                          className="w-full bg-dark-900 border border-white/15 rounded-lg px-2 py-1.5 text-white"
                        >
                          <option value="part">Część</option>
                          <option value="labor">Robocizna</option>
                        </select>
                      </div>
                      <div className="col-span-5">
                        <input
                          type="text"
                          required
                          placeholder="Nazwa części lub wykonanej usługi..."
                          value={item.name}
                          onChange={(e) => {
                            const next = [...repairForm.items];
                            next[idx].name = e.target.value;
                            setRepairForm({ ...repairForm, items: next });
                          }}
                          className="w-full bg-dark-900 border border-white/15 rounded-lg px-2.5 py-1.5 text-white"
                        />
                      </div>
                      <div className="col-span-2 flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) => {
                            const next = [...repairForm.items];
                            next[idx].qty = Number(e.target.value) || 1;
                            setRepairForm({ ...repairForm, items: next });
                          }}
                          className="w-full bg-dark-900 border border-white/15 rounded-lg px-2 py-1.5 text-right text-white"
                        />
                        <span className="text-gray-500">szt</span>
                      </div>
                      <div className="col-span-2 flex items-center gap-1">
                        <input
                          type="number"
                          value={item.unitPrice}
                          onChange={(e) => {
                            const next = [...repairForm.items];
                            next[idx].unitPrice = Number(e.target.value) || 0;
                            setRepairForm({ ...repairForm, items: next });
                          }}
                          className="w-full bg-dark-900 border border-white/15 rounded-lg px-2 py-1.5 text-right text-emerald-400 font-bold"
                        />
                        <span className="text-gray-500">zł</span>
                      </div>
                      <div className="col-span-1 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setRepairForm({
                              ...repairForm,
                              items: repairForm.items.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-gray-400 hover:text-red-400 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Zalecenia po naprawie (np. termin następnej wymiany oleju / kontroli)
                </label>
                <input
                  type="text"
                  value={repairForm.recommendations}
                  onChange={(e) => setRepairForm({ ...repairForm, recommendations: e.target.value })}
                  placeholder="np. Następny serwis olejowy przy przebiegu 195 000 km"
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowRepairModal(false)}
                  className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs px-6 py-2.5 rounded-xl shadow-lg"
                >
                  Zapisz naprawę i kosztorys
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 5: SERVICE PRICELIST EDITOR                                       */}
      {/* ======================================================================= */}
      {showServiceModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-black text-white">
                {editingService ? "Edytuj usługę w cenniku" : "Dodaj nową usługę do cennika"}
              </h3>
              <button onClick={() => setShowServiceModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveService} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Kategoria</label>
                <select
                  value={serviceForm.category}
                  onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white"
                >
                  <option value="Mechanika Pojazdowa">Mechanika Pojazdowa</option>
                  <option value="Wulkanizacja">Wulkanizacja</option>
                  <option value="Geometria Kół">Geometria Kół</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Nazwa usługi *</label>
                <input
                  type="text"
                  required
                  value={serviceForm.name}
                  onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Opis zakresu prac</label>
                <textarea
                  rows={2}
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Cena Od (zł)</label>
                  <input
                    type="number"
                    required
                    value={serviceForm.priceFrom}
                    onChange={(e) => setServiceForm({ ...serviceForm, priceFrom: Number(e.target.value) })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Cena Do (zł)</label>
                  <input
                    type="number"
                    required
                    value={serviceForm.priceTo}
                    onChange={(e) => setServiceForm({ ...serviceForm, priceTo: Number(e.target.value) })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Czas pracy (min)</label>
                  <input
                    type="number"
                    required
                    step={5}
                    value={serviceForm.durationMinutes}
                    onChange={(e) =>
                      setServiceForm({ ...serviceForm, durationMinutes: Number(e.target.value) })
                    }
                    className="w-full bg-dark-950 border border-brand-500/40 rounded-xl px-3 py-2 text-xs text-brand-400 font-bold"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={serviceForm.popular}
                  onChange={(e) => setServiceForm({ ...serviceForm, popular: e.target.checked })}
                  className="rounded accent-brand-500"
                />
                <span>Oznacz jako popularną usługę w cenniku</span>
              </label>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setShowServiceModal(false)}
                  className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-brand-500 text-dark-950 font-black text-xs px-6 py-2.5 rounded-xl"
                >
                  Zapisz w cenniku
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 6: PRINTABLE REPAIR ORDER & COST ESTIMATE SHEET                   */}
      {/* ======================================================================= */}
      {printableRepair && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white text-gray-900 rounded-3xl max-w-3xl w-full p-8 space-y-6 shadow-2xl my-8">
            <div className="flex items-start justify-between border-b-2 border-gray-900 pb-5">
              <div className="flex items-center gap-4">
                <AutoCiosekLogo variant="light" className="h-14 w-auto" />
                <div className="pl-3 border-l border-gray-300">
                  <p className="font-black text-sm text-gray-900">Michał Ciosek</p>
                  <p className="text-xs text-gray-600">
                    Mechanika Pojazdowa • Wulkanizacja • Geometria Kół 3D
                  </p>
                  <p className="text-xs text-gray-600 mt-0.5">
                    {settings.address} • Tel: {settings.phone}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500 block">
                  Karta Naprawy / Kosztorys Serwisowy
                </span>
                <span className="text-lg font-black">NR #{printableRepair.id}/2026</span>
                <span className="text-xs text-gray-600 block">Data: {printableRepair.date}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 bg-gray-100 p-4 rounded-2xl text-xs">
              {(() => {
                const c = clients.find((cl) => cl.id === printableRepair.clientId) || activeClient;
                return (
                  <div>
                    <strong className="uppercase text-gray-500 block mb-1">Klient:</strong>
                    <div className="font-bold text-sm">{c?.name}</div>
                    <div>Tel: {c?.phone}</div>
                  </div>
                );
              })()}
              {(() => {
                const v = vehicles.find((vh) => vh.id === printableRepair.vehicleId);
                return (
                  <div>
                    <strong className="uppercase text-gray-500 block mb-1">Pojazd:</strong>
                    <div className="font-bold text-sm">
                      {v ? `${v.make} ${v.model} (${v.year})` : "Samochód klienta"}
                    </div>
                    <div>
                      Nr rej.: <strong>{v?.plate}</strong> • Przebieg:{" "}
                      <strong>{printableRepair.mileage.toLocaleString("pl-PL")} km</strong>
                    </div>
                    {v?.vin && <div className="font-mono text-[11px]">VIN: {v.vin}</div>}
                  </div>
                );
              })()}
            </div>

            <div>
              <h3 className="font-bold text-sm uppercase text-gray-500 mb-1">Zakres zlecenia:</h3>
              <p className="font-bold text-base">{printableRepair.title}</p>
              {printableRepair.diagnosis && (
                <p className="text-xs text-gray-700 mt-1">Diagnoza: {printableRepair.diagnosis}</p>
              )}
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b-2 border-gray-300 uppercase text-gray-600">
                  <th className="py-2">Lp.</th>
                  <th className="py-2">Typ</th>
                  <th className="py-2">Nazwa części / usługi</th>
                  <th className="py-2 text-right">Ilość</th>
                  <th className="py-2 text-right">Cena jedn.</th>
                  <th className="py-2 text-right">Wartość</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {printableRepair.items.map((it, i) => (
                  <tr key={i}>
                    <td className="py-2">{i + 1}.</td>
                    <td className="py-2 font-semibold">
                      {it.type === "part" ? "Część" : "Robocizna"}
                    </td>
                    <td className="py-2">{it.name}</td>
                    <td className="py-2 text-right">{it.qty}</td>
                    <td className="py-2 text-right">{it.unitPrice.toFixed(2)} zł</td>
                    <td className="py-2 text-right font-bold">
                      {(it.qty * it.unitPrice).toFixed(2)} zł
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between pt-4 border-t-2 border-gray-900">
              <div className="text-xs text-gray-600 max-w-md">
                {printableRepair.recommendations && (
                  <>
                    <strong>Zalecenia serwisowe Michała Cioska:</strong> {printableRepair.recommendations}
                  </>
                )}
              </div>
              <div className="text-right space-y-1">
                <div className="text-xs text-gray-600">
                  Suma części: <strong>{printableRepair.partsTotal.toFixed(2)} zł</strong> • Suma robocizny:{" "}
                  <strong>{printableRepair.laborTotal.toFixed(2)} zł</strong>
                </div>
                <div className="text-xl font-black">
                  RAZEM DO ZAPŁATY: {printableRepair.totalCost.toFixed(2)} zł
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 no-print">
              <button
                onClick={() => setPrintableRepair(null)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold text-xs px-5 py-2.5 rounded-xl"
              >
                Zamknij podgląd
              </button>
              <button
                onClick={() => window.print()}
                className="bg-amber-500 hover:bg-amber-400 text-gray-950 font-black text-xs px-6 py-2.5 rounded-xl flex items-center gap-2"
              >
                <Printer className="w-4 h-4" />
                <span>Drukuj / Zapisz PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 7: BLOCK HOURS IN CALENDAR                                        */}
      {/* ======================================================================= */}
      {showBlockModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-red-500/40 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Lock className="w-5 h-5 text-red-400" />
                <span>Zablokuj godziny w kalendarzu</span>
              </h3>
              <button
                onClick={() => setShowBlockModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Zablokowane godziny znikną z wyboru dla klientów na stronie głównej i w czacie Przemka.
            </p>
            <form onSubmit={handleCreateScheduleBlock} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Data *</label>
                <input
                  type="date"
                  required
                  value={blockForm.date}
                  onChange={(e) => setBlockForm({ ...blockForm, date: e.target.value })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Godzina OD *
                  </label>
                  <select
                    value={blockForm.startTime}
                    onChange={(e) => setBlockForm({ ...blockForm, startTime: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {TIME_SLOTS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Godzina DO *
                  </label>
                  <select
                    value={blockForm.endTime}
                    onChange={(e) => setBlockForm({ ...blockForm, endTime: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {[...TIME_SLOTS, "18:00", "18:30", "19:00"].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Zakres blokady
                </label>
                <select
                  value={blockForm.bay}
                  onChange={(e) => setBlockForm({ ...blockForm, bay: Number(e.target.value) })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value={0}>Cały warsztat (blokuje rezerwacje na wszystkich 3 stanowiskach)</option>
                  {BAYS.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Powód / notatka
                </label>
                <input
                  type="text"
                  value={blockForm.reason}
                  onChange={(e) => setBlockForm({ ...blockForm, reason: e.target.value })}
                  placeholder="np. Przerwa techniczna, wyjazd po części, urlop..."
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBlockModal(false)}
                  className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-red-500 hover:bg-red-400 text-white font-black text-xs px-5 py-2.5 rounded-xl"
                >
                  Zablokuj termin
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 8: CLIENT BOOKING HOURS & AVAILABILITY WINDOWS CONFIGURATOR       */}
      {/* ======================================================================= */}
      {showAvailabilityModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-brand-400" />
                <span>Wyznacz godziny umawiania wizyt dla klientów</span>
              </h3>
              <button
                onClick={() => setShowAvailabilityModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-gray-400">
              Określ w jakich dniach i przedziałach godzinowych klienci mogą samodzielnie rezerwować wizyty ze strony głównej oraz przez czat doradcy Przemka.
            </p>
            <form onSubmit={handleSaveScheduleConfig} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-400 mb-2">
                  Dni tygodnia otwarte do umawiania online:
                </label>
                <div className="grid grid-cols-7 gap-1.5">
                  {[
                    { id: 1, label: "Pn" },
                    { id: 2, label: "Wt" },
                    { id: 3, label: "Śr" },
                    { id: 4, label: "Cz" },
                    { id: 5, label: "Pt" },
                    { id: 6, label: "Sb" },
                    { id: 0, label: "Nd" },
                  ].map((d) => {
                    const active = scheduleConfig.bookingDays.includes(d.id);
                    return (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => {
                          const next = active
                            ? scheduleConfig.bookingDays.filter((x) => x !== d.id)
                            : [...scheduleConfig.bookingDays, d.id];
                          setScheduleConfig({ ...scheduleConfig, bookingDays: next });
                        }}
                        className={`py-2.5 rounded-xl text-xs font-black border transition-all ${
                          active
                            ? "bg-brand-500 text-dark-950 border-brand-400"
                            : "bg-dark-950 text-gray-400 border-white/10"
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Pierwsze okienko (OD)
                  </label>
                  <select
                    value={scheduleConfig.bookingStartTime}
                    onChange={(e) =>
                      setScheduleConfig({ ...scheduleConfig, bookingStartTime: e.target.value })
                    }
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {["07:00", "07:30", "08:00", "08:30", "09:00", "09:30", "10:00"].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Ostatnie okienko Pn–Pt (DO)
                  </label>
                  <select
                    value={scheduleConfig.bookingEndTime}
                    onChange={(e) =>
                      setScheduleConfig({ ...scheduleConfig, bookingEndTime: e.target.value })
                    }
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {["14:00", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00"].map(
                      (t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      )
                    )}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Ostatnie okienko Sobota
                  </label>
                  <select
                    value={scheduleConfig.bookingSaturdayEndTime}
                    onChange={(e) =>
                      setScheduleConfig({
                        ...scheduleConfig,
                        bookingSaturdayEndTime: e.target.value,
                      })
                    }
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {["11:00", "12:00", "12:30", "13:00", "13:30", "14:00"].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Odstęp między okienkami w kalendarzu (co ile minut):
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[30, 45, 60].map((step) => (
                    <button
                      type="button"
                      key={step}
                      onClick={() =>
                        setScheduleConfig({ ...scheduleConfig, bookingSlotStepMinutes: step })
                      }
                      className={`py-2.5 rounded-xl text-xs font-bold border ${
                        scheduleConfig.bookingSlotStepMinutes === step
                          ? "bg-brand-500/20 border-brand-500 text-brand-300"
                          : "bg-dark-950 border-white/10 text-gray-400"
                      }`}
                    >
                      Co {step} min
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAvailabilityModal(false)}
                  className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs px-6 py-2.5 rounded-xl"
                >
                  Zapisz godziny umawiania
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 9: ADD / EDIT WORKSHOP EMPLOYEE                                   */}
      {/* ======================================================================= */}
      {showEmployeeModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-brand-400" />
                <span>
                  {editingEmployeeId
                    ? "Edytuj dane pracownika"
                    : "Dodaj nowego pracownika do zespołu"}
                </span>
              </h3>
              <button
                onClick={() => setShowEmployeeModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} className="space-y-4">
              {/* Employee Avatar Upload Picker */}
              <div className="bg-dark-950 border border-white/10 rounded-2xl p-4 flex items-center gap-4">
                <label className="relative group cursor-pointer shrink-0">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleEmployeeAvatarUpload}
                    className="hidden"
                  />
                  {employeeForm.avatar ? (
                    <img
                      src={employeeForm.avatar}
                      alt={employeeForm.name || "Pracownik"}
                      className="w-16 h-16 rounded-2xl object-cover border-2 border-brand-400 shadow-lg"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-brand-500/20 border border-brand-500/40 text-brand-400 font-black text-base flex items-center justify-center">
                      {getInitials(employeeForm.name || "PR")}
                    </div>
                  )}
                  <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-lg bg-brand-500 text-dark-950 flex items-center justify-center border-2 border-dark-950">
                    <Camera className="w-3.5 h-3.5 stroke-[2.5]" />
                  </span>
                </label>
                <div className="space-y-1.5 min-w-0">
                  <span className="text-xs font-bold text-white block">
                    Zdjęcie / awatar pracownika
                  </span>
                  <p className="text-[11px] text-gray-400">
                    Zdjęcie zostanie automatycznie przycięte do kwadratu i zoptymalizowane.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <label className="bg-dark-800 hover:bg-brand-500 text-brand-300 hover:text-dark-950 border border-brand-500/40 text-[11px] font-bold px-3 py-1.5 rounded-xl cursor-pointer inline-flex items-center gap-1.5 transition-all">
                      <Camera className="w-3.5 h-3.5" />
                      <span>{employeeForm.avatar ? "Zmień zdjęcie" : "Wgraj zdjęcie"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleEmployeeAvatarUpload}
                        className="hidden"
                      />
                    </label>
                    {employeeForm.avatar && (
                      <button
                        type="button"
                        onClick={() => setEmployeeForm({ ...employeeForm, avatar: "" })}
                        className="bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-[11px] font-bold px-3 py-1.5 rounded-xl transition-all"
                      >
                        Usuń zdjęcie
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Imię i nazwisko *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="np. Jan Kowalski"
                    value={employeeForm.name}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, name: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Stanowisko / Rola *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="np. Mechanik samochodowy"
                    value={employeeForm.role}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, role: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Telefon</label>
                  <input
                    type="text"
                    placeholder="+48 600 000 000"
                    value={employeeForm.phone}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, phone: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">E-mail</label>
                  <input
                    type="email"
                    placeholder="pracownik@autociosek.pl"
                    value={employeeForm.email}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, email: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Specjalizacja i uprawnienia
                </label>
                <input
                  type="text"
                  placeholder="np. Rozrządy, hamulce, wulkanizacja, geometria 3D..."
                  value={employeeForm.specialty}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, specialty: e.target.value })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Główne stanowisko
                  </label>
                  <select
                    value={employeeForm.assignedBay}
                    onChange={(e) =>
                      setEmployeeForm({ ...employeeForm, assignedBay: Number(e.target.value) })
                    }
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {BAYS.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.short}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-400 mb-1">
                    Kod PIN do zaplecza
                  </label>
                  <input
                    type="text"
                    placeholder="np. 4444"
                    value={employeeForm.pin}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, pin: e.target.value })}
                    className="w-full bg-dark-950 border border-brand-500/40 rounded-xl px-3 py-2 text-xs text-brand-400 font-mono font-bold tracking-widest"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Data zatrudnienia
                  </label>
                  <input
                    type="date"
                    value={employeeForm.hiredAt}
                    onChange={(e) => setEmployeeForm({ ...employeeForm, hiredAt: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={employeeForm.active}
                  onChange={(e) => setEmployeeForm({ ...employeeForm, active: e.target.checked })}
                  className="rounded accent-brand-500"
                />
                <span>Konto aktywne (pracownik może logować się swoim kodem PIN)</span>
              </label>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowEmployeeModal(false)}
                  className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs px-6 py-2.5 rounded-xl shadow-lg"
                >
                  {editingEmployeeId ? "Zapisz zmiany" : "Dodaj pracownika"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================================= */}
      {/* MODAL 10: ADD / EDIT INVENTORY PART                                     */}
      {/* ======================================================================= */}
      {showPartModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-dark-900 border border-brand-500/40 rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                <Package className="w-5 h-5 text-brand-400" />
                <span>
                  {editingPartId ? "Edytuj część w magazynie" : "Dodaj nową część do magazynu"}
                </span>
              </h3>
              <button
                onClick={() => setShowPartModal(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePart} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Nazwa części / materiału *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="np. Filtr oleju Mann-Filter HU 7020 z"
                    value={partForm.name}
                    onChange={(e) => setPartForm({ ...partForm, name: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Indeks / SKU
                  </label>
                  <input
                    type="text"
                    placeholder="np. HU 7020 z"
                    value={partForm.sku}
                    onChange={(e) => setPartForm({ ...partForm, sku: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Marka</label>
                  <input
                    type="text"
                    placeholder="np. Mann-Filter"
                    value={partForm.brand}
                    onChange={(e) => setPartForm({ ...partForm, brand: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Kategoria</label>
                  <select
                    value={partForm.category}
                    onChange={(e) => setPartForm({ ...partForm, category: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {INVENTORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Lokalizacja / Regał
                  </label>
                  <input
                    type="text"
                    placeholder="np. Regał A-2"
                    value={partForm.location}
                    onChange={(e) => setPartForm({ ...partForm, location: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Ilość</label>
                  <input
                    type="number"
                    step="any"
                    min={0}
                    value={partForm.quantity}
                    onChange={(e) =>
                      setPartForm({ ...partForm, quantity: Number(e.target.value) || 0 })
                    }
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Jednostka</label>
                  <select
                    value={partForm.unit}
                    onChange={(e) => setPartForm({ ...partForm, unit: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white"
                  >
                    <option value="szt.">szt.</option>
                    <option value="kpl.">kpl.</option>
                    <option value="op.">op.</option>
                    <option value="l">l</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Stan min.</label>
                  <input
                    type="number"
                    min={0}
                    value={partForm.minQuantity}
                    onChange={(e) =>
                      setPartForm({ ...partForm, minQuantity: Number(e.target.value) || 0 })
                    }
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-amber-300 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-brand-400 mb-1">
                    Zakup (zł)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={partForm.purchasePrice}
                    onChange={(e) => {
                      const p = Number(e.target.value) || 0;
                      setPartForm({
                        ...partForm,
                        purchasePrice: p,
                        sellPrice: partForm.sellPrice > 0 ? partForm.sellPrice : Math.round(p * 1.3),
                      });
                    }}
                    className="w-full bg-dark-950 border border-brand-500/40 rounded-xl px-3 py-2 text-xs text-brand-400 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-emerald-400 mb-1">
                    Sprzedaż (zł)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={partForm.sellPrice}
                    onChange={(e) =>
                      setPartForm({ ...partForm, sellPrice: Number(e.target.value) || 0 })
                    }
                    className="w-full bg-dark-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-xs text-emerald-400 font-bold"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Dostawca</label>
                  <input
                    type="text"
                    placeholder="np. Inter Cars S.A."
                    value={partForm.supplier}
                    onChange={(e) => setPartForm({ ...partForm, supplier: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
                    Numer faktury zakupu
                  </label>
                  <input
                    type="text"
                    placeholder="np. FV/2026/12/001"
                    value={partForm.invoiceNumber}
                    onChange={(e) => setPartForm({ ...partForm, invoiceNumber: e.target.value })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">
                  Uwagi / zastosowanie w autach
                </label>
                <input
                  type="text"
                  placeholder="np. Pasuje do VW Passat B8, Audi A4 B9 2.0 TDI..."
                  value={partForm.notes}
                  onChange={(e) => setPartForm({ ...partForm, notes: e.target.value })}
                  className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowPartModal(false)}
                  className="bg-dark-800 text-gray-300 font-bold text-xs px-4 py-2.5 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black text-xs px-6 py-2.5 rounded-xl shadow-lg"
                >
                  {editingPartId ? "Zapisz zmiany" : "Dodaj do magazynu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* INVOICE PHOTO SCANNER MODAL */}
      {showInvoiceScannerModal && (
        <InvoiceScannerModal
          onClose={() => setShowInvoiceScannerModal(false)}
          onImported={async ({ addedCount, updatedCount }) => {
            setShowInvoiceScannerModal(false);
            await loadAllData();
            showNotification(
              `Zaimportowano fakturę do magazynu! Nowych pozycji: ${addedCount}, zaktualizowanych stanów: ${updatedCount}.`
            );
          }}
        />
      )}

      {/* FLOATING TECH CHAT QUICK ACCESS (HIDDEN WHEN VIEWING FULL ASYSTENT TAB) */}
      {activeTab !== "asystent" && (
        <TechChatAssistant
          userName={currentUser.ownerName}
          selectedDate={selectedDate}
          vehicles={vehicles}
          isOpen={techChatOpen}
          onToggle={setTechChatOpen}
          onDataChanged={async (hint) => {
            await loadAllData();
            if (hint?.focusDate) setSelectedDate(hint.focusDate);
            if (hint?.focusClientId) setSelectedClientId(hint.focusClientId);
          }}
        />
      )}
    </div>
  );
}
