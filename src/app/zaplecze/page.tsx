"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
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

export default function ZapleczeMichalaPage() {
  // ---------------- ADMIN LOGIN GATE STATE ----------------
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState("");
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);

  const [activeTab, setActiveTab] = useState<
    "terminarz" | "klienci" | "mailing" | "cennik" | "ustawienia"
  >("terminarz");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Shared state loaded from SQLite API
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [repairs, setRepairs] = useState<RepairRecord[]>([]);
  const [mailLogs, setMailLogs] = useState<MailLog[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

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
    if (savedAdmin === "authenticated") {
      setIsAdminLoggedIn(true);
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
        setIsAdminLoggedIn(true);
        localStorage.setItem("autociosek_admin_session", "authenticated");
        showNotification("Zalogowano do Panelu Administracyjnego Michała Cioska");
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
      const [srvRes, apptRes, cliRes, setRes, mailRes] = await Promise.all([
        fetch("/api/services"),
        fetch("/api/appointments"),
        fetch("/api/clients"),
        fetch("/api/settings"),
        fetch("/api/mailing"),
      ]);
      const [srvData, apptData, cliData, setData, mailData] = await Promise.all([
        srvRes.json(),
        apptRes.json(),
        cliRes.json(),
        setRes.json(),
        mailRes.json(),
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
    } catch (e) {
      console.error(e);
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
    const vId = preselectedVehicleId || activeClientVehicles[0]?.id || 0;
    const veh = activeClientVehicles.find((v) => v.id === vId);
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
    if (!selectedClientId) return;
    const method = editingRepairId ? "PUT" : "POST";
    const res = await fetch("/api/repairs", {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingRepairId,
        clientId: selectedClientId,
        ...repairForm,
      }),
    });
    if (res.ok) {
      setShowRepairModal(false);
      await loadAllData();
      showNotification(editingRepairId ? "Zaktualizowano kosztorys naprawy" : "Zapisano nową naprawę i kosztorys w historii pojazdu");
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

  // ============================================================================
  // ADMIN LOGIN GATE UI
  // ============================================================================
  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-dark-950 text-gray-100 flex flex-col justify-center items-center p-4">
        <div className="max-w-md w-full bg-dark-900 border border-brand-500/30 rounded-3xl p-8 shadow-2xl space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-dark-950 font-black flex items-center justify-center text-xl shadow-lg">
                AC
              </div>
              <div>
                <h1 className="font-black text-white text-lg">PANEL ADMINISTRACYJNY</h1>
                <p className="text-xs text-gray-400">Auto Ciosek – Michał Ciosek</p>
              </div>
            </div>
            <Lock className="w-6 h-6 text-brand-400" />
          </div>

          <p className="text-xs text-gray-300 leading-relaxed">
            Zaloguj się kodem PIN administratora, aby uzyskać dostęp do terminarza przepływu pracy, kartoteki klientów, edytora cennika oraz systemu mailingu przypomnień.
          </p>

          {adminLoginError && (
            <div className="bg-red-500/20 border border-red-500/40 text-red-300 rounded-xl p-3 text-xs font-semibold">
              {adminLoginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                Kod PIN / Hasło Michała *
              </label>
              <input
                type="password"
                required
                placeholder="Wpisz PIN (domyślnie: 1234)"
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
              {adminAuthLoading ? "Weryfikacja..." : "Zaloguj do Zaplecza Michała"}
            </button>
          </form>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-gray-400">
            <span>Domyślny PIN: <strong className="text-brand-400">1234</strong></span>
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
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-500 text-dark-950 font-bold text-xs sm:text-sm px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Admin Header */}
      <header className="bg-dark-900 border-b border-white/10 sticky top-0 z-30 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-dark-950 font-black flex items-center justify-center text-lg shadow-md">
              AC
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-black text-white text-base sm:text-xl tracking-tight">
                  PANEL ADMINISTRACYJNY <span className="text-brand-400">AUTO CIOSEK</span>
                </h1>
                <span className="hidden sm:inline-block bg-brand-500/20 text-brand-400 border border-brand-500/30 text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full">
                  Michał Ciosek
                </span>
              </div>
              <p className="text-xs text-gray-400">
                Terminarz • Klienci & Książki Serwisowe (VIN, Olej, Rozrząd) • Mailing Przypomnień • Cennik
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/konto"
              className="hidden md:flex bg-dark-800 hover:bg-dark-700 border border-white/15 text-gray-200 text-xs font-semibold px-3.5 py-2.5 rounded-xl items-center gap-1.5 transition-all"
            >
              <Users className="w-4 h-4 text-brand-400" />
              <span>Strefa Klienta</span>
            </Link>
            <Link
              href="/"
              className="hidden sm:flex bg-dark-800 hover:bg-dark-700 border border-white/15 text-gray-200 text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl items-center gap-2 transition-all"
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

        {/* Desktop Navigation Tabs - Fits on one page without horizontal scrolling */}
        <div className="hidden lg:grid max-w-7xl mx-auto px-4 sm:px-6 grid-cols-5 border-t border-white/5 gap-2 py-2.5">
          {[
            {
              id: "terminarz",
              label: "Terminarz & Przepływ",
              icon: Calendar,
              badge: dayAppointments.length,
            },
            {
              id: "klienci",
              label: "Klienci & Samochody",
              icon: Users,
              badge: clients.length,
            },
            {
              id: "mailing",
              label: "Mailing & Przypomnienia",
              icon: Mail,
              badge: enrichedVehiclesForMailing.filter((v) => v.isOilDue || v.isTimingDue).length,
            },
            {
              id: "cennik",
              label: "Cennik & Czasy Usług",
              icon: Wrench,
              badge: services.length,
            },
            {
              id: "ustawienia",
              label: "Ustawienia & Przemek",
              icon: Settings,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs xl:text-sm font-bold transition-all ${
                  active
                    ? "bg-brand-500 text-dark-950 shadow-[0_0_20px_rgba(245,158,11,0.3)]"
                    : "bg-dark-800/80 text-gray-300 hover:bg-dark-800 hover:text-white border border-white/5"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
                {typeof tab.badge === "number" && (
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full font-extrabold shrink-0 ${
                      active ? "bg-dark-950 text-brand-400" : "bg-dark-950 text-gray-400"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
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
          className={`absolute top-0 right-0 h-full w-[85vw] max-w-sm bg-dark-900 border-l border-white/15 shadow-2xl flex flex-col justify-between p-6 transform transition-transform duration-300 ease-out ${
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="space-y-6 overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-500 text-dark-950 font-black flex items-center justify-center text-sm">
                  AC
                </div>
                <div>
                  <span className="font-black text-white text-sm block">PANEL MICHAŁA</span>
                  <span className="text-[10px] text-gray-400 uppercase tracking-wider">
                    Menu Administracyjne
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

            <nav className="space-y-2">
              {[
                {
                  id: "terminarz",
                  label: "Terminarz & Przepływ Pracy",
                  icon: Calendar,
                  badge: dayAppointments.length,
                },
                {
                  id: "klienci",
                  label: "Klienci, Auta (VIN/Olej) & Kosztorysy",
                  icon: Users,
                  badge: clients.length,
                },
                {
                  id: "mailing",
                  label: "Mailing & Przypomnienia",
                  icon: Mail,
                  badge: enrichedVehiclesForMailing.filter((v) => v.isOilDue || v.isTimingDue)
                    .length,
                },
                {
                  id: "cennik",
                  label: "Edytor Cennika i Czasów Usług",
                  icon: Wrench,
                  badge: services.length,
                },
                {
                  id: "ustawienia",
                  label: "Ustawienia & Asystent Przemek",
                  icon: Settings,
                },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      setActiveTab(tab.id as any);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3.5 rounded-2xl text-xs font-bold transition-all ${
                      active
                        ? "bg-brand-500 text-dark-950 shadow-lg"
                        : "bg-dark-800 text-gray-200 hover:bg-dark-700 border border-white/5"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{tab.label}</span>
                    </span>
                    {typeof tab.badge === "number" && (
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full font-extrabold ${
                          active ? "bg-dark-950 text-brand-400" : "bg-dark-950 text-gray-400"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2.5">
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

      {/* MAIN CONTENT CONTAINER */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 no-print">
        {/* ===================================================================== */}
        {/* TAB 1: TERMINARZ & PRZEPŁYWY PRACY (WORKFLOW PLANNER)                 */}
        {/* ===================================================================== */}
        {activeTab === "terminarz" && (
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

            <div className="grid lg:grid-cols-3 gap-6">
              {bayWorkload.map((bay) => (
                <div
                  key={bay.id}
                  className="bg-dark-900 border border-white/10 rounded-3xl overflow-hidden flex flex-col"
                >
                  <div className="p-5 bg-dark-800/80 border-b border-white/10">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <h3 className="font-bold text-white text-sm sm:text-base">{bay.name}</h3>
                      <button
                        onClick={() => openNewApptModal("10:00", bay.id)}
                        className="text-xs font-bold bg-brand-500/20 hover:bg-brand-500 text-brand-300 hover:text-dark-950 border border-brand-500/30 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Dodaj okienko</span>
                      </button>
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
                    {bay.appointments.length === 0 ? (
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
              ))}
            </div>
          </div>
        )}

        {/* ===================================================================== */}
        {/* TAB 2: KLIENCI, SAMOCHODY (VIN/OLEJ/ROZRZĄD) I HISTORIA NAPRAW        */}
        {/* ===================================================================== */}
        {activeTab === "klienci" && (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Left Sidebar: Clients & Vehicles List */}
            <div className="lg:col-span-4 bg-dark-900 border border-white/10 rounded-3xl p-5 flex flex-col max-h-[82vh]">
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
            <div className="lg:col-span-8 space-y-6">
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

        {/* ===================================================================== */}
        {/* TAB 3: MAILING & PRZYPOMNIENIA SERWISOWE (OLEJ, ROZRZĄD, PRZEGLĄD)    */}
        {/* ===================================================================== */}
        {activeTab === "mailing" && (
          <div className="space-y-8">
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

        {/* ===================================================================== */}
        {/* TAB 4: EDYTOR CENNIKA USŁUG I CZASÓW PRACY                            */}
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
        {/* TAB 5: USTAWIENIA WARSZTATU, PIN ADMINA & KONFIGURACJA MARCINA        */}
        {/* ===================================================================== */}
        {activeTab === "ustawienia" && (
          <form onSubmit={handleSaveSettings} className="max-w-3xl space-y-6">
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

            <button
              type="submit"
              className="bg-brand-500 hover:bg-brand-400 text-dark-950 font-black px-8 py-4 rounded-2xl text-sm flex items-center gap-2 shadow-lg"
            >
              <Save className="w-4 h-4" />
              <span>Zapisz wszystkie ustawienia</span>
            </button>
          </form>
        )}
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
                    onChange={(e) => setRepairForm({ ...repairForm, vehicleId: Number(e.target.value) })}
                    className="w-full bg-dark-950 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                  >
                    {activeClientVehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.make} {v.model} ({v.plate})
                      </option>
                    ))}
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
              <div>
                <h2 className="text-2xl font-black tracking-tight">AUTO CIOSEK – MICHAŁ CIOSEK</h2>
                <p className="text-xs text-gray-600">
                  Mechanika Pojazdowa • Wulkanizacja • Geometria Kół 3D
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {settings.address} • Tel: {settings.phone}
                </p>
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
              <div>
                <strong className="uppercase text-gray-500 block mb-1">Klient:</strong>
                <div className="font-bold text-sm">{activeClient?.name}</div>
                <div>Tel: {activeClient?.phone}</div>
              </div>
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
    </div>
  );
}
