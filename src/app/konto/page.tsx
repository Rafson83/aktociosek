"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  User,
  Car,
  Wrench,
  Calendar,
  LogOut,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  ShieldCheck,
  Clock,
  FileText,
  Droplets,
  Cog,
  KeyRound,
  Phone,
  Mail,
  Hash,
  Gauge,
  X,
  Menu,
  Settings,
} from "lucide-react";

interface ClientProfile {
  id: number;
  name: string;
  phone: string;
  email: string;
}

interface VehicleRecord {
  id: number;
  clientId: number;
  make: string;
  model: string;
  year: number;
  plate: string;
  vin: string;
  engine: string;
  mileage: number;
  oilChangeDate: string;
  oilChangeMileage: number;
  oilIntervalKm: number;
  timingBeltDate: string;
  timingBeltMileage: number;
  timingIntervalKm: number;
  inspectionDate: string;
}

interface RepairItem {
  id: string;
  type: "part" | "labor";
  name: string;
  qty: number;
  unitPrice: number;
}

interface RepairRecord {
  id: number;
  vehicleId: number;
  date: string;
  mileage: number;
  title: string;
  diagnosis: string;
  recommendations: string;
  items: RepairItem[];
  partsTotal: number;
  laborTotal: number;
  totalCost: number;
}

export default function KontoKlientaPage() {
  const [client, setClient] = useState<ClientProfile | null>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Login form
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register form with optional initial vehicle
  const [regForm, setRegForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    make: "",
    model: "",
    year: "2020",
    plate: "",
    vin: "",
    engine: "",
    mileage: "120000",
    oilChangeDate: "",
    oilChangeMileage: "110000",
    timingBeltDate: "",
    timingBeltMileage: "90000",
  });

  // Client Portal Data
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [repairs, setRepairs] = useState<RepairRecord[]>([]);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Add / Edit Vehicle & Maintenance Modal
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<VehicleRecord | null>(null);
  const [vehicleForm, setVehicleForm] = useState({
    make: "",
    model: "",
    year: "2020",
    plate: "",
    vin: "",
    engine: "",
    mileage: "125000",
    oilChangeDate: "",
    oilChangeMileage: "115000",
    oilIntervalKm: "12000",
    timingBeltDate: "",
    timingBeltMileage: "80000",
    timingIntervalKm: "100000",
    inspectionDate: "",
  });

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const saved = localStorage.getItem("autociosek_client_session");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.id) {
          setClient(parsed);
        }
      } catch {
        // ignore
      }
    }
  }, []);

  const loadClientPortalData = async (clientId: number) => {
    try {
      const res = await fetch(`/api/clients?clientId=${clientId}`);
      const data = await res.json();
      if (data.client) {
        setClient({
          id: data.client.id,
          name: data.client.name,
          phone: data.client.phone,
          email: data.client.email,
        });
      }
      if (data.vehicles) setVehicles(data.vehicles);
      if (data.repairs) setRepairs(data.repairs);
      if (data.appointments) setAppointments(data.appointments);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (client?.id) {
      loadClientPortalData(client.id);
    }
  }, [client?.id]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "client_login",
          identifier: loginIdentifier,
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Błąd logowania");
      } else if (data.client) {
        setClient(data.client);
        localStorage.setItem("autociosek_client_session", JSON.stringify(data.client));
        showNotice(`Witaj ponownie, ${data.client.name}!`);
      }
    } catch {
      setAuthError("Błąd połączenia z serwerem.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "client_register",
          name: regForm.name,
          phone: regForm.phone,
          email: regForm.email,
          password: regForm.password || "1234",
          vehicle: regForm.make
            ? {
                make: regForm.make,
                model: regForm.model,
                year: Number(regForm.year) || 2020,
                plate: regForm.plate,
                vin: regForm.vin,
                engine: regForm.engine,
                mileage: Number(regForm.mileage) || 0,
                oilChangeDate: regForm.oilChangeDate,
                oilChangeMileage: Number(regForm.oilChangeMileage) || 0,
                timingBeltDate: regForm.timingBeltDate,
                timingBeltMileage: Number(regForm.timingBeltMileage) || 0,
              }
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Nie udało się utworzyć konta");
      } else if (data.client) {
        setClient(data.client);
        localStorage.setItem("autociosek_client_session", JSON.stringify(data.client));
        showNotice("Konto oraz książka serwisowa zostały utworzone!");
      }
    } catch {
      setAuthError("Błąd połączenia z serwerem.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("autociosek_client_session");
    setClient(null);
    setVehicles([]);
    setRepairs([]);
  };

  const openAddVehicleModal = () => {
    setEditingVehicle(null);
    setVehicleForm({
      make: "",
      model: "",
      year: "2020",
      plate: "",
      vin: "",
      engine: "",
      mileage: "120000",
      oilChangeDate: new Date().toISOString().split("T")[0],
      oilChangeMileage: "110000",
      oilIntervalKm: "12000",
      timingBeltDate: "",
      timingBeltMileage: "60000",
      timingIntervalKm: "100000",
      inspectionDate: "",
    });
    setShowVehicleModal(true);
  };

  const openEditVehicleModal = (v: VehicleRecord) => {
    setEditingVehicle(v);
    setVehicleForm({
      make: v.make || "",
      model: v.model || "",
      year: String(v.year || 2020),
      plate: v.plate || "",
      vin: v.vin || "",
      engine: v.engine || "",
      mileage: String(v.mileage || 0),
      oilChangeDate: v.oilChangeDate || "",
      oilChangeMileage: String(v.oilChangeMileage || 0),
      oilIntervalKm: String(v.oilIntervalKm || 12000),
      timingBeltDate: v.timingBeltDate || "",
      timingBeltMileage: String(v.timingBeltMileage || 0),
      timingIntervalKm: String(v.timingIntervalKm || 100000),
      inspectionDate: v.inspectionDate || "",
    });
    setShowVehicleModal(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;

    const action = editingVehicle ? "update_vehicle" : "create_vehicle";
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        id: editingVehicle?.id,
        clientId: client.id,
        make: vehicleForm.make,
        model: vehicleForm.model,
        year: Number(vehicleForm.year) || 2020,
        plate: vehicleForm.plate.toUpperCase(),
        vin: vehicleForm.vin.toUpperCase(),
        engine: vehicleForm.engine,
        mileage: Number(vehicleForm.mileage) || 0,
        oilChangeDate: vehicleForm.oilChangeDate,
        oilChangeMileage: Number(vehicleForm.oilChangeMileage) || 0,
        oilIntervalKm: Number(vehicleForm.oilIntervalKm) || 12000,
        timingBeltDate: vehicleForm.timingBeltDate,
        timingBeltMileage: Number(vehicleForm.timingBeltMileage) || 0,
        timingIntervalKm: Number(vehicleForm.timingIntervalKm) || 100000,
        inspectionDate: vehicleForm.inspectionDate,
      }),
    });

    if (res.ok) {
      setShowVehicleModal(false);
      await loadClientPortalData(client.id);
      showNotice(
        editingVehicle
          ? "Zaktualizowano dane samochodu, przebieg oraz wpisy wymiany oleju i rozrządu!"
          : "Dodano nowy samochód do Twojego garażu!"
      );
    }
  };

  const handleDeleteVehicle = async (id: number) => {
    if (!client) return;
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete_vehicle", id }),
    });
    if (res.ok) {
      await loadClientPortalData(client.id);
      showNotice("Usunięto pojazd z Twojego profilu");
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#181c24] flex flex-col">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-emerald-600 text-white font-bold text-xs sm:text-sm px-5 py-3.5 rounded-2xl shadow-2xl flex items-center gap-2.5 animate-in fade-in slide-in-from-bottom-4">
          <CheckCircle2 className="w-5 h-5 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <header className="bg-white border-b border-[#e5dccb] sticky top-0 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3.5 group">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#e2b86b] via-[#c8963e] to-[#945118] text-white font-black flex items-center justify-center text-lg shadow-md">
              AC
            </div>
            <div>
              <h1 className="font-black text-[#181c24] text-base sm:text-xl tracking-tight">
                AUTO <span className="text-[#c8963e]">CIOSEK</span> • STREFA KLIENTA
              </h1>
              <p className="text-xs text-gray-500">
                Twoje Samochody • Elektroniczna Książka Serwisowa (VIN, Olej, Rozrząd) • Historia Napraw
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="hidden sm:flex bg-[#faf8f5] hover:bg-[#f3efe9] border border-[#e5dccb] text-[#181c24] text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl items-center gap-2 transition-all"
            >
              <ArrowLeft className="w-4 h-4 text-[#c8963e]" />
              <span>Strona główna</span>
            </Link>
            {client && (
              <button
                onClick={handleLogout}
                className="hidden sm:flex bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl items-center gap-1.5 transition-all"
              >
                <LogOut className="w-4 h-4" />
                <span>Wyloguj</span>
              </button>
            )}

            <button
              onClick={() => setMobileMenuOpen(true)}
              className="sm:hidden p-2.5 rounded-xl bg-[#faf8f5] hover:bg-[#faf1dd] border border-[#e5dccb] text-[#181c24]"
              aria-label="Otwórz menu"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer Menu from the Right Side */}
      <div
        className={`fixed inset-0 z-50 sm:hidden transition-opacity duration-300 ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />
        <aside
          className={`absolute top-0 right-0 h-full w-[82vw] max-w-xs bg-white border-l border-[#e5dccb] shadow-2xl flex flex-col justify-between p-6 transform transition-transform duration-300 ease-out ${
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="space-y-6">
            <div className="flex items-center justify-between pb-4 border-b border-[#e5dccb]">
              <span className="font-black text-[#181c24] text-base">STREFA KLIENTA</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-[#faf8f5] text-[#181c24] border border-[#e5dccb]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-2">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#faf8f5] text-[#181c24] font-bold text-xs border border-[#e5dccb]"
              >
                <ArrowLeft className="w-4 h-4 text-[#c8963e]" />
                <span>Powrót na stronę główną</span>
              </Link>
              <Link
                href="/#rezerwacja"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#faf1dd] text-[#945118] font-bold text-xs border border-[#c8963e]/40"
              >
                <Calendar className="w-4 h-4 text-[#b86c1c]" />
                <span>Umów wizytę w warsztacie</span>
              </Link>
              <Link
                href="/zaplecze"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#faf8f5] text-gray-700 font-bold text-xs border border-[#e5dccb]"
              >
                <Settings className="w-4 h-4 text-[#c8963e]" />
                <span>Panel Administracyjny Michała</span>
              </Link>
            </nav>
          </div>

          {client && (
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleLogout();
              }}
              className="w-full py-3 px-4 rounded-xl bg-red-50 text-red-700 border border-red-200 font-bold text-xs flex items-center justify-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              <span>Wyloguj z konta</span>
            </button>
          )}
        </aside>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {!client ? (
          /* ================================================================= */
          /* EKRAN LOGOWANIA I REJESTRACJI KLIENTA                             */
          /* ================================================================= */
          <div className="max-w-2xl mx-auto">
            <div className="bg-white border border-[#e5dccb] rounded-3xl p-6 sm:p-10 shadow-[0_20px_60px_rgba(24,28,36,0.08)]">
              <div className="flex items-center justify-between mb-6 pb-4 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#faf1dd] text-[#b86c1c] flex items-center justify-center">
                    <User className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl sm:text-2xl font-black text-[#181c24]">
                      {authMode === "login" ? "Logowanie do Profilu Klienta" : "Załóż Konto Klienta i Dodaj Auto"}
                    </h2>
                    <p className="text-xs text-gray-500">
                      Zarządzaj swoimi autami, numerem VIN, historią wymian oleju oraz rozrządu
                    </p>
                  </div>
                </div>
              </div>

              {/* Switch Login / Register */}
              <div className="grid grid-cols-2 gap-2 p-1.5 bg-[#faf8f5] rounded-2xl border border-[#e5dccb] mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("login");
                    setAuthError(null);
                  }}
                  className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    authMode === "login"
                      ? "bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white shadow"
                      : "text-gray-600 hover:text-[#181c24]"
                  }`}
                >
                  Mam już konto (Logowanie)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode("register");
                    setAuthError(null);
                  }}
                  className={`py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    authMode === "register"
                      ? "bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white shadow"
                      : "text-gray-600 hover:text-[#181c24]"
                  }`}
                >
                  Nowy Klient (Rejestracja + Auto)
                </button>
              </div>

              {authError && (
                <div className="mb-5 bg-red-50 border border-red-200 text-red-700 rounded-2xl p-3.5 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {authMode === "login" ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Numer telefonu lub adres e-mail *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="np. 604 231 890 lub t.kowalski@example.pl"
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-4 py-3 text-sm text-[#181c24] outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Hasło / kod PIN *
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Wpisz hasło (dla kont demonstracyjnych: 1234)"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-4 py-3 text-sm text-[#181c24] outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white font-black py-3.5 rounded-2xl shadow-lg text-sm transition-all"
                  >
                    {authLoading ? "Logowanie..." : "Zaloguj się do swojego garażu"}
                  </button>

                  {/* Demo Quick Login Box */}
                  <div className="mt-6 pt-5 border-t border-gray-100 bg-[#faf8f5] p-4 rounded-2xl border border-[#e5dccb]">
                    <p className="text-xs font-bold text-[#945118] mb-2">
                      💡 Szybkie logowanie testowe na przykładowe konto klienta:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setLoginIdentifier("604 231 890");
                          setLoginPassword("1234");
                        }}
                        className="text-xs bg-white hover:bg-[#faf1dd] border border-[#e5dccb] px-3 py-1.5 rounded-xl font-semibold text-[#181c24]"
                      >
                        Tomasz Kowalski (Audi A4 + Mazda CX-5) • PIN: 1234
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLoginIdentifier("508 912 340");
                          setLoginPassword("1234");
                        }}
                        className="text-xs bg-white hover:bg-[#faf1dd] border border-[#e5dccb] px-3 py-1.5 rounded-xl font-semibold text-[#181c24]"
                      >
                        Anna Nowakowska (BMW G20) • PIN: 1234
                      </button>
                    </div>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRegister} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Imię i nazwisko *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="np. Marek Adamski"
                        value={regForm.name}
                        onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                        className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs text-[#181c24]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Telefon kontaktowy *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="np. 600 111 222"
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs text-[#181c24]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Adres e-mail (do powiadomień o przeglądzie i oleju) *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="marek@example.pl"
                        value={regForm.email}
                        onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                        className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs text-[#181c24]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        Ustaw hasło / PIN do konta *
                      </label>
                      <input
                        type="password"
                        required
                        placeholder="Minimum 4 znaki"
                        value={regForm.password}
                        onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                        className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs text-[#181c24]"
                      />
                    </div>
                  </div>

                  {/* First Vehicle + Oil & Timing Belt Data */}
                  <div className="pt-4 border-t border-gray-200 space-y-3">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#b86c1c] block">
                      Dodaj swój pierwszy samochód i dane serwisowe (VIN, Olej, Rozrząd):
                    </span>
                    <div className="grid sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">Marka *</label>
                        <input
                          type="text"
                          required
                          placeholder="np. Volvo"
                          value={regForm.make}
                          onChange={(e) => setRegForm({ ...regForm, make: e.target.value })}
                          className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">Model *</label>
                        <input
                          type="text"
                          required
                          placeholder="np. XC60"
                          value={regForm.model}
                          onChange={(e) => setRegForm({ ...regForm, model: e.target.value })}
                          className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">Nr rejestracyjny *</label>
                        <input
                          type="text"
                          required
                          placeholder="np. WPR 7788K"
                          value={regForm.plate}
                          onChange={(e) => setRegForm({ ...regForm, plate: e.target.value })}
                          className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs uppercase"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          Numer nadwozia VIN (17 znaków) *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="np. YV1DZ8256C2109876"
                          value={regForm.vin}
                          onChange={(e) => setRegForm({ ...regForm, vin: e.target.value })}
                          className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-gray-600 mb-1">
                          Aktualny stan licznika (km) *
                        </label>
                        <input
                          type="number"
                          required
                          value={regForm.mileage}
                          onChange={(e) => setRegForm({ ...regForm, mileage: e.target.value })}
                          className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs font-bold"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 bg-[#faf8f5] p-3.5 rounded-2xl border border-[#e5dccb]">
                      <div>
                        <label className="block text-[11px] font-bold text-[#945118] mb-1">
                          🛢️ Data ostatniej wymiany oleju
                        </label>
                        <input
                          type="date"
                          value={regForm.oilChangeDate}
                          onChange={(e) => setRegForm({ ...regForm, oilChangeDate: e.target.value })}
                          className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#945118] mb-1">
                          🛢️ Stan licznika przy wymianie oleju (km)
                        </label>
                        <input
                          type="number"
                          placeholder="np. 110000"
                          value={regForm.oilChangeMileage}
                          onChange={(e) => setRegForm({ ...regForm, oilChangeMileage: e.target.value })}
                          className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#945118] mb-1">
                          ⚙️ Data wymiany rozrządu
                        </label>
                        <input
                          type="date"
                          value={regForm.timingBeltDate}
                          onChange={(e) => setRegForm({ ...regForm, timingBeltDate: e.target.value })}
                          className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#945118] mb-1">
                          ⚙️ Stan licznika przy wymianie rozrządu (km)
                        </label>
                        <input
                          type="number"
                          placeholder="np. 85000"
                          value={regForm.timingBeltMileage}
                          onChange={(e) => setRegForm({ ...regForm, timingBeltMileage: e.target.value })}
                          className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={authLoading}
                    className="w-full bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white font-black py-3.5 rounded-2xl shadow-lg text-sm transition-all"
                  >
                    {authLoading ? "Rejestracja..." : "Utwórz konto i zapisz samochód"}
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          /* ================================================================= */
          /* ZALOGOWANY PROFIL KLIENTA – GARAŻ, VIN, OLEJ, ROZRZĄD             */
          /* ================================================================= */
          <div className="space-y-8">
            {/* Client Welcome Banner */}
            <div className="bg-white border border-[#e5dccb] rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-1">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#b86c1c]">
                  Zalogowany profil klienta
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-[#181c24]">{client.name}</h2>
                <div className="flex flex-wrap items-center gap-4 text-xs text-gray-600 pt-1">
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-[#c8963e]" />
                    {client.phone}
                  </span>
                  {client.email && (
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#c8963e]" />
                      {client.email}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={openAddVehicleModal}
                  className="bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white font-black text-xs sm:text-sm px-5 py-3.5 rounded-2xl shadow-md flex items-center gap-2 transition-all"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Dodaj samochód do garażu</span>
                </button>
                <Link
                  href="/#rezerwacja"
                  className="bg-[#faf8f5] hover:bg-[#faf1dd] border border-[#e5dccb] text-[#181c24] font-bold text-xs sm:text-sm px-5 py-3.5 rounded-2xl flex items-center gap-2 transition-all"
                >
                  <Calendar className="w-4 h-4 text-[#c8963e]" />
                  <span>Umów wizytę u Michała</span>
                </Link>
              </div>
            </div>

            {/* Client's Vehicles & Electronic Service Book (VIN, Oil Change, Timing Belt) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-black text-[#181c24] flex items-center gap-2">
                  <Car className="w-6 h-6 text-[#c8963e]" />
                  <span>Moje Samochody i Książka Serwisowa (Olej & Rozrząd)</span>
                </h3>
                <span className="text-xs font-bold text-gray-500">
                  Pojazdów: {vehicles.length}
                </span>
              </div>

              {vehicles.length === 0 ? (
                <div className="bg-white border border-dashed border-[#e5dccb] rounded-3xl p-12 text-center space-y-3">
                  <Car className="w-10 h-10 text-gray-400 mx-auto" />
                  <h4 className="font-bold text-[#181c24] text-base">
                    Nie dodałeś jeszcze żadnego samochodu
                  </h4>
                  <p className="text-xs text-gray-500 max-w-md mx-auto">
                    Dodaj swoje auto wraz z numerem VIN, datą i przebiegiem wymiany oleju oraz rozrządu, aby system automatycznie pilnował terminów kolejnych wymian.
                  </p>
                  <button
                    onClick={openAddVehicleModal}
                    className="bg-[#c8963e] text-white font-bold text-xs px-5 py-3 rounded-xl inline-flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Dodaj pierwszy samochód</span>
                  </button>
                </div>
              ) : (
                <div className="grid lg:grid-cols-2 gap-6">
                  {vehicles.map((v) => {
                    const oilInterval = v.oilIntervalKm || 12000;
                    const nextOilMileage = v.oilChangeMileage > 0 ? v.oilChangeMileage + oilInterval : 0;
                    const kmToOil = nextOilMileage > 0 ? nextOilMileage - v.mileage : null;
                    const oilUrgent = kmToOil !== null && kmToOil <= 1500;

                    const timingInterval = v.timingIntervalKm || 100000;
                    const nextTimingMileage =
                      v.timingBeltMileage > 0 ? v.timingBeltMileage + timingInterval : 0;
                    const kmToTiming =
                      nextTimingMileage > 0 ? nextTimingMileage - v.mileage : null;
                    const timingUrgent = kmToTiming !== null && kmToTiming <= 10000;

                    return (
                      <div
                        key={v.id}
                        className="bg-white border border-[#e5dccb] rounded-3xl p-6 shadow-md space-y-5 flex flex-col justify-between"
                      >
                        <div>
                          {/* Top Vehicle Header */}
                          <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-100">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="text-xl font-black text-[#181c24]">
                                  {v.make} {v.model} ({v.year})
                                </h4>
                                <span className="bg-[#181c24] text-white font-black text-xs px-2.5 py-0.5 rounded-lg">
                                  {v.plate}
                                </span>
                              </div>
                              <div className="text-xs text-gray-500 mt-1.5 space-y-0.5">
                                <div>
                                  Numer VIN:{" "}
                                  <strong className="font-mono text-[#181c24] bg-[#faf8f5] px-2 py-0.5 rounded border border-gray-200">
                                    {v.vin || "Brak – kliknij Edytuj, aby uzupełnić"}
                                  </strong>
                                </div>
                                <div>
                                  Silnik: <strong className="text-[#181c24]">{v.engine || "—"}</strong> • Aktualny stan licznika:{" "}
                                  <strong className="text-[#b86c1c] font-black">
                                    {v.mileage.toLocaleString("pl-PL")} km
                                  </strong>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => openEditVehicleModal(v)}
                                className="bg-[#faf8f5] hover:bg-[#c8963e] text-[#181c24] hover:text-white border border-[#e5dccb] font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1.5 transition-all"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edytuj</span>
                              </button>
                              <button
                                onClick={() => handleDeleteVehicle(v.id)}
                                className="p-2 rounded-xl bg-[#faf8f5] hover:bg-red-50 text-gray-400 hover:text-red-600 border border-[#e5dccb] transition-colors"
                                title="Usuń pojazd"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Oil Change & Timing Belt Cards */}
                          <div className="grid sm:grid-cols-2 gap-3.5 mt-4">
                            {/* Oil Service Box */}
                            <div
                              className={`p-4 rounded-2xl border ${
                                oilUrgent
                                  ? "bg-amber-50/80 border-amber-400"
                                  : "bg-[#faf8f5] border-[#e5dccb]"
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-extrabold uppercase tracking-wider text-[#945118] flex items-center gap-1.5">
                                  <Droplets className="w-4 h-4 text-[#c8963e]" />
                                  Serwis Olejowy
                                </span>
                                {oilUrgent && (
                                  <span className="text-[10px] font-black uppercase bg-amber-500 text-white px-2 py-0.5 rounded-full">
                                    Wymiana wkrótce!
                                  </span>
                                )}
                              </div>

                              <div className="space-y-1 text-xs text-gray-600">
                                <div>
                                  Ostatnia wymiana:{" "}
                                  <strong className="text-[#181c24]">
                                    {v.oilChangeDate || "Nie podano"}
                                  </strong>
                                </div>
                                <div>
                                  Przy stanie licznika:{" "}
                                  <strong className="text-[#181c24]">
                                    {v.oilChangeMileage > 0
                                      ? `${v.oilChangeMileage.toLocaleString("pl-PL")} km`
                                      : "Nie podano"}
                                  </strong>
                                </div>
                                {nextOilMileage > 0 && (
                                  <div className="pt-1.5 mt-1.5 border-t border-gray-200">
                                    Następna wymiana przy:{" "}
                                    <strong className="text-[#b86c1c]">
                                      {nextOilMileage.toLocaleString("pl-PL")} km
                                    </strong>
                                    <span className="block text-[11px] font-semibold text-gray-500">
                                      {kmToOil !== null && kmToOil > 0
                                        ? `(pozostało ok. ${kmToOil.toLocaleString("pl-PL")} km)`
                                        : `(przekroczono interwał o ${Math.abs(kmToOil || 0).toLocaleString("pl-PL")} km!)`}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Timing Belt Box */}
                            <div
                              className={`p-4 rounded-2xl border ${
                                timingUrgent
                                  ? "bg-red-50/80 border-red-300"
                                  : "bg-[#faf8f5] border-[#e5dccb]"
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-extrabold uppercase tracking-wider text-[#945118] flex items-center gap-1.5">
                                  <Cog className="w-4 h-4 text-[#c8963e]" />
                                  Rozrząd
                                </span>
                                {timingUrgent && (
                                  <span className="text-[10px] font-black uppercase bg-red-600 text-white px-2 py-0.5 rounded-full">
                                    Sprawdź rozrząd
                                  </span>
                                )}
                              </div>

                              <div className="space-y-1 text-xs text-gray-600">
                                <div>
                                  Kiedy robiony:{" "}
                                  <strong className="text-[#181c24]">
                                    {v.timingBeltDate || "Nie podano"}
                                  </strong>
                                </div>
                                <div>
                                  Przy stanie licznika:{" "}
                                  <strong className="text-[#181c24]">
                                    {v.timingBeltMileage > 0
                                      ? `${v.timingBeltMileage.toLocaleString("pl-PL")} km`
                                      : "Nie podano"}
                                  </strong>
                                </div>
                                {nextTimingMileage > 0 && (
                                  <div className="pt-1.5 mt-1.5 border-t border-gray-200">
                                    Zalecana wymiana przy:{" "}
                                    <strong className="text-[#b86c1c]">
                                      {nextTimingMileage.toLocaleString("pl-PL")} km
                                    </strong>
                                    <span className="block text-[11px] font-semibold text-gray-500">
                                      {kmToTiming !== null && kmToTiming > 0
                                        ? `(pozostało ok. ${kmToTiming.toLocaleString("pl-PL")} km)`
                                        : `(przekroczono interwał wymiany rozrządu!)`}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                          <span className="text-gray-500">
                            Badanie techniczne / przegląd:{" "}
                            <strong className="text-[#181c24]">
                              {v.inspectionDate || "Nie ustawiono"}
                            </strong>
                          </span>
                          <button
                            onClick={() => openEditVehicleModal(v)}
                            className="text-[#b86c1c] font-bold hover:underline"
                          >
                            Zaktualizuj przebieg / wymianę oleju →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Repair History & Cost Estimates for this Client */}
            <div className="space-y-4">
              <h3 className="text-xl font-black text-[#181c24] flex items-center gap-2">
                <FileText className="w-6 h-6 text-[#c8963e]" />
                <span>Historia Napraw i Kosztorysy Twoich Samochodów w Auto Ciosek ({repairs.length})</span>
              </h3>

              {repairs.length === 0 ? (
                <div className="bg-white border border-[#e5dccb] rounded-3xl p-8 text-center text-xs text-gray-500">
                  Brak zarejestrowanych kosztorysów napraw w warsztacie Auto Ciosek.
                </div>
              ) : (
                <div className="space-y-4">
                  {repairs.map((rep) => {
                    const veh = vehicles.find((v) => v.id === rep.vehicleId);
                    return (
                      <div
                        key={rep.id}
                        className="bg-white border border-[#e5dccb] rounded-3xl p-6 space-y-3 shadow-sm"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                          <div>
                            <div className="flex items-center gap-2 text-xs">
                              <span className="font-bold bg-[#faf1dd] text-[#945118] px-2.5 py-0.5 rounded-lg">
                                📅 {rep.date}
                              </span>
                              {veh && (
                                <span className="font-bold text-[#181c24]">
                                  🚗 {veh.make} {veh.model} ({veh.plate})
                                </span>
                              )}
                              <span className="text-gray-500">
                                Stan licznika: <strong>{rep.mileage.toLocaleString("pl-PL")} km</strong>
                              </span>
                            </div>
                            <h4 className="font-black text-[#181c24] text-base mt-1">{rep.title}</h4>
                          </div>
                          <div className="text-right">
                            <span className="text-xs text-gray-500 block">Koszt całkowity:</span>
                            <span className="text-lg font-black text-[#b86c1c]">{rep.totalCost} zł</span>
                          </div>
                        </div>

                        {rep.diagnosis && (
                          <p className="text-xs text-gray-600 bg-[#faf8f5] p-3 rounded-xl border border-[#e5dccb]">
                            <strong>Diagnoza:</strong> {rep.diagnosis}
                          </p>
                        )}

                        <div className="grid sm:grid-cols-2 gap-2 text-xs">
                          {rep.items.map((it, idx) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between bg-[#faf8f5] px-3 py-2 rounded-xl border border-gray-100"
                            >
                              <span className="text-gray-700">
                                • {it.name} ({it.qty} szt.)
                              </span>
                              <strong className="text-[#181c24]">
                                {(it.qty * it.unitPrice).toFixed(0)} zł
                              </strong>
                            </div>
                          ))}
                        </div>

                        {rep.recommendations && (
                          <p className="text-xs text-[#945118] font-medium pt-1">
                            💡 Zalecenia Michała: {rep.recommendations}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ===================================================================== */}
      {/* MODAL: DODAJ / EDYTUJ SAMOCHÓD (VIN, OLEJ, ROZRZĄD, PRZEBIEG)         */}
      {/* ===================================================================== */}
      {showVehicleModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#e5dccb] rounded-3xl max-w-2xl w-full p-6 sm:p-8 space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-gray-200 pb-3">
              <div>
                <h3 className="text-lg font-black text-[#181c24]">
                  {editingVehicle
                    ? `Książka Serwisowa: ${editingVehicle.make} ${editingVehicle.model}`
                    : "Dodaj Samochód do Swojego Profilu"}
                </h3>
                <p className="text-xs text-gray-500">
                  Uzupełnij numer VIN, aktualny przebieg oraz dane ostatniej wymiany oleju i rozrządu
                </p>
              </div>
              <button
                onClick={() => setShowVehicleModal(false)}
                className="text-gray-400 hover:text-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveVehicle} className="space-y-4">
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Marka *</label>
                  <input
                    type="text"
                    required
                    placeholder="np. Audi"
                    value={vehicleForm.make}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, make: e.target.value })}
                    className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Model *</label>
                  <input
                    type="text"
                    required
                    placeholder="np. A4 B9"
                    value={vehicleForm.model}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })}
                    className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Rok produkcji *</label>
                  <input
                    type="number"
                    required
                    value={vehicleForm.year}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, year: e.target.value })}
                    className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Nr rejestracyjny *</label>
                  <input
                    type="text"
                    required
                    placeholder="np. WPR 4829A"
                    value={vehicleForm.plate}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, plate: e.target.value })}
                    className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24] uppercase font-bold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">Silnik</label>
                  <input
                    type="text"
                    placeholder="np. 2.0 TDI 190KM"
                    value={vehicleForm.engine}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, engine: e.target.value })}
                    className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#b86c1c] mb-1">
                    Aktualny stan licznika (km) *
                  </label>
                  <input
                    type="number"
                    required
                    value={vehicleForm.mileage}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, mileage: e.target.value })}
                    className="w-full bg-[#faf1dd]/50 border border-[#c8963e] rounded-xl px-3 py-2 text-xs text-[#181c24] font-black"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Numer nadwozia VIN (17 znaków) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="np. WAUZZZF48JA091234"
                    value={vehicleForm.vin}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, vin: e.target.value })}
                    className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3.5 py-2.5 text-xs text-[#181c24] font-mono uppercase"
                  />
                </div>
              </div>

              {/* Oil Service Section */}
              <div className="bg-[#faf8f5] border border-[#e5dccb] rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#945118] flex items-center gap-1.5">
                  <Droplets className="w-4 h-4 text-[#c8963e]" />
                  1. Wymiana Oleju Silnikowego
                </h4>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Data wymiany oleju
                    </label>
                    <input
                      type="date"
                      value={vehicleForm.oilChangeDate}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, oilChangeDate: e.target.value })
                      }
                      className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Stan licznika przy wymianie (km)
                    </label>
                    <input
                      type="number"
                      placeholder="np. 171500"
                      value={vehicleForm.oilChangeMileage}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, oilChangeMileage: e.target.value })
                      }
                      className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Interwał wymiany (co ile km)
                    </label>
                    <input
                      type="number"
                      value={vehicleForm.oilIntervalKm}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, oilIntervalKm: e.target.value })
                      }
                      className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Timing Belt Section */}
              <div className="bg-[#faf8f5] border border-[#e5dccb] rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#945118] flex items-center gap-1.5">
                  <Cog className="w-4 h-4 text-[#c8963e]" />
                  2. Wymiana Rozrządu
                </h4>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Kiedy był robiony rozrząd (data)
                    </label>
                    <input
                      type="date"
                      value={vehicleForm.timingBeltDate}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, timingBeltDate: e.target.value })
                      }
                      className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Stan licznika przy rozrządzie (km)
                    </label>
                    <input
                      type="number"
                      placeholder="np. 120000"
                      value={vehicleForm.timingBeltMileage}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, timingBeltMileage: e.target.value })
                      }
                      className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      Interwał rozrządu (co ile km)
                    </label>
                    <input
                      type="number"
                      value={vehicleForm.timingIntervalKm}
                      onChange={(e) =>
                        setVehicleForm({ ...vehicleForm, timingIntervalKm: e.target.value })
                      }
                      className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Technical Inspection Date */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Data kolejnego przeglądu / badania technicznego (opcjonalnie)
                </label>
                <input
                  type="date"
                  value={vehicleForm.inspectionDate}
                  onChange={(e) =>
                    setVehicleForm({ ...vehicleForm, inspectionDate: e.target.value })
                  }
                  className="w-full sm:w-64 bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => setShowVehicleModal(false)}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold text-xs px-5 py-2.5 rounded-xl"
                >
                  Anuluj
                </button>
                <button
                  type="submit"
                  className="bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white font-black text-xs px-6 py-2.5 rounded-xl shadow-md"
                >
                  Zapisz w Książce Serwisowej
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
