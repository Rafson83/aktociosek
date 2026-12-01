"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Wrench,
  Gauge,
  Compass,
  Phone,
  MapPin,
  Clock,
  ShieldCheck,
  Sparkles,
  Calendar,
  ChevronRight,
  Smartphone,
  CheckCircle2,
  ArrowRight,
  Star,
  Settings,
  Menu,
  X,
  Download,
  Award,
  Cookie,
  Lock,
  User,
  Car,
} from "lucide-react";
import MarcinAssistant from "@/components/MarcinAssistant";
import PrivacyAndCookies from "@/components/PrivacyAndCookies";
import AutoCiosekLogo from "@/components/AutoCiosekLogo";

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

export default function HomePage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("Wszystkie");
  const [settings, setSettings] = useState<Record<string, string>>({
    workshopName: "Auto Ciosek – Michał Ciosek",
    ownerName: "Michał Ciosek",
    phone: "+48 512 840 920",
    email: "kontakt@autociosek.pl",
    address: "ul. Warsztatowa 18, 05-800 Pruszków",
    hoursWeekdays: "Pon - Pt: 08:00 - 18:00",
    hoursSaturday: "Sobota: 08:00 - 14:00",
  });

  // Chat state triggers
  const [chatOpen, setChatOpen] = useState(false);
  const [chatPrompt, setChatPrompt] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Privacy & Cookie Policy Modal Trigger
  const [policyModalType, setPolicyModalType] = useState<"privacy" | "cookies" | null>(null);

  // PWA Install Prompt
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showPwaModal, setShowPwaModal] = useState(false);

  // Online Booking Form State
  const [selectedServices, setSelectedServices] = useState<ServiceItem[]>([]);
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [vehicleInfo, setVehicleInfo] = useState("");
  const [bookDate, setBookDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [bookTime, setBookTime] = useState("09:00");
  const [availableSlots, setAvailableSlots] = useState<
    { time: string; available: boolean; reason?: string }[]
  >([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [bookNotes, setBookNotes] = useState("");
  const [rodoAccepted, setRodoAccepted] = useState(true);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const handleBeforeInstall = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    fetch("/api/services")
      .then((r) => r.json())
      .then((d) => {
        if (d.services) setServices(d.services);
      })
      .catch(() => {});

    fetch("/api/settings")
      .then((r) => r.json())
      .then((d) => {
        if (d.settings && Object.keys(d.settings).length > 0) {
          setSettings((prev) => ({ ...prev, ...d.settings }));
        }
      })
      .catch(() => {});

    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  const handleInstallPwa = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      setDeferredPrompt(null);
    } else {
      setShowPwaModal(true);
    }
  };

  const toggleSelectServiceForBooking = (srv: ServiceItem) => {
    setSelectedServices((prev) => {
      const exists = prev.some((s) => s.id === srv.id);
      if (exists) return prev.filter((s) => s.id !== srv.id);
      return [...prev, srv];
    });
  };

  const handleBookFromSection = (srv: ServiceItem) => {
    setSelectedServices((prev) => (prev.some((s) => s.id === srv.id) ? prev : [...prev, srv]));
    const el = document.getElementById("rezerwacja");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  const totalBookingDuration = selectedServices.reduce((acc, s) => acc + s.durationMinutes, 0) || 60;
  const totalBookingPriceFrom = selectedServices.reduce((acc, s) => acc + s.priceFrom, 0);
  const totalBookingPriceTo = selectedServices.reduce((acc, s) => acc + s.priceTo, 0);

  // Fetch live open / unblocked booking slots from Michał's calendar whenever date or services change
  useEffect(() => {
    const primaryCat = selectedServices[0]?.category || "";
    const bay =
      primaryCat === "Geometria Kół"
        ? 3
        : primaryCat === "Wulkanizacja"
        ? 2
        : primaryCat === "Mechanika Pojazdowa"
        ? 1
        : 0;
    setSlotsLoading(true);
    fetch(`/api/schedule?date=${bookDate}&bay=${bay}&duration=${totalBookingDuration}`)
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.slots)) {
          setAvailableSlots(d.slots);
          const firstOpen = d.slots.find((s: any) => s.available);
          if (firstOpen) {
            setBookTime((prev) =>
              d.slots.some((s: any) => s.time === prev && s.available) ? prev : firstOpen.time
            );
          } else {
            setBookTime("");
          }
        }
      })
      .catch(() => {})
      .finally(() => setSlotsLoading(false));
  }, [bookDate, selectedServices, totalBookingDuration]);

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName || !clientPhone || !vehicleInfo || !rodoAccepted) return;
    setBookingLoading(true);

    try {
      const avgCost =
        selectedServices.length > 0
          ? Math.round((totalBookingPriceFrom + totalBookingPriceTo) / 2)
          : 180;

      const primaryCat = selectedServices[0]?.category || "Mechanika Pojazdowa";
      const bay =
        primaryCat === "Geometria Kół" ? 3 : primaryCat === "Wulkanizacja" ? 2 : 1;

      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          clientPhone,
          vehicleInfo,
          date: bookDate,
          startTime: bookTime,
          durationMinutes: totalBookingDuration,
          bay,
          status: "confirmed",
          services:
            selectedServices.length > 0
              ? selectedServices.map((s) => ({
                  id: s.id,
                  name: s.name,
                  durationMinutes: s.durationMinutes,
                  price: Math.round((s.priceFrom + s.priceTo) / 2),
                }))
              : [{ name: "Diagnostyka / Weryfikacja usterki", durationMinutes: 60, price: 150 }],
          estimatedCost: avgCost,
          notes: bookNotes,
          source: "website",
        }),
      });

      if (res.ok) {
        setBookingSuccess(true);
        setClientName("");
        setClientPhone("");
        setVehicleInfo("");
        setBookNotes("");
        setSelectedServices([]);
      }
    } finally {
      setBookingLoading(false);
    }
  };

  const categories = ["Wszystkie", "Mechanika Pojazdowa", "Wulkanizacja", "Geometria Kół"];
  const filteredServices =
    activeCategory === "Wszystkie"
      ? services
      : services.filter((s) => s.category === activeCategory);

  return (
    <div className="min-h-screen bg-[#faf8f5] text-[#181c24] flex flex-col">
      {/* Top Info Bar */}
      <div className="bg-[#f3efe9] border-b border-[#e5dccb] text-xs text-gray-600 py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex items-center gap-1.5 text-[#181c24] font-medium">
              <MapPin className="w-3.5 h-3.5 text-[#c8963e] shrink-0" />
              <span>{settings.address}</span>
            </span>
            <span className="hidden lg:flex items-center gap-1.5 text-gray-600">
              <Clock className="w-3.5 h-3.5 text-[#c8963e] shrink-0" />
              <span>{settings.hoursWeekdays} • {settings.hoursSaturday}</span>
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3 ml-auto">
            <a
              href={`tel:${settings.phone}`}
              className="flex items-center gap-1 text-[#b86c1c] font-bold hover:text-[#945118]"
            >
              <Phone className="w-3.5 h-3.5 shrink-0" />
              <span>{settings.phone}</span>
            </a>
            <button
              onClick={handleInstallPwa}
              className="hidden md:flex items-center gap-1 bg-white hover:bg-[#faf1dd] text-[#945118] border border-[#e5dccb] px-2.5 py-1 rounded-lg font-semibold shadow-sm transition-all"
            >
              <Smartphone className="w-3.5 h-3.5 text-[#c8963e]" />
              <span>Aplikacja PWA</span>
            </button>
            <Link
              href="/zaplecze"
              className="flex items-center gap-1 bg-white hover:bg-[#faf1dd] text-[#181c24] hover:text-[#945118] border border-[#e5dccb] px-2.5 py-1 rounded-lg font-semibold shadow-sm transition-all"
            >
              <Settings className="w-3.5 h-3.5 text-[#c8963e]" />
              <span>Panel Michała</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Navigation - Guaranteed to fit in one window without overflow */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xl border-b border-[#e5dccb] shadow-[0_4px_25px_rgba(24,28,36,0.04)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-18 sm:h-20 flex items-center justify-between gap-2">
          <a href="#" className="flex items-center shrink-0 group py-1">
            <AutoCiosekLogo
              variant="light"
              className="h-12 sm:h-14 w-auto group-hover:scale-[1.02] transition-transform"
            />
          </a>

          {/* Desktop Links - Compact & cleanly spaced */}
          <nav className="hidden lg:flex items-center gap-4 xl:gap-6 text-xs xl:text-sm font-bold text-gray-700">
            <a href="#specjalizacje" className="hover:text-[#b86c1c] transition-colors">
              Specjalizacje
            </a>
            <a href="#asystent-marcin" className="hover:text-[#b86c1c] transition-colors">
              Diagnoza AI
            </a>
            <a href="#cennik" className="hover:text-[#b86c1c] transition-colors">
              Cennik
            </a>
            <a href="#rezerwacja" className="hover:text-[#b86c1c] transition-colors">
              Terminarz
            </a>
            <Link
              href="/konto"
              className="hover:text-[#b86c1c] transition-colors flex items-center gap-1.5 text-[#945118] bg-[#faf1dd]/60 px-3 py-1.5 rounded-xl border border-[#e5dccb]"
            >
              <Car className="w-4 h-4 text-[#c8963e]" />
              <span>Profil Klienta</span>
            </Link>
          </nav>

          {/* Desktop CTA Buttons */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            <button
              onClick={() => setChatOpen(true)}
              className="bg-[#faf8f5] hover:bg-[#faf1dd] border border-[#d6c3a5] text-[#181c24] text-xs font-bold pl-2 pr-3 py-1.5 rounded-xl flex items-center gap-2 transition-all shadow-sm"
            >
              <img
                src="/marcin-avatar.jpg"
                alt="Doradca Przemek"
                className="w-6 h-6 rounded-full object-cover border border-[#c8963e]"
              />
              <span>Czat z Przemkiem</span>
            </button>
            <a
              href="#rezerwacja"
              className="bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white font-bold text-xs px-4 py-2 rounded-xl shadow-[0_10px_25px_rgba(200,150,62,0.35)] transition-all"
            >
              Umów wizytę
            </a>
          </div>

          {/* Mobile & Tablet Action + Hamburger Button */}
          <div className="flex lg:hidden items-center gap-2">
            <Link
              href="/konto"
              className="bg-[#faf8f5] hover:bg-[#faf1dd] border border-[#e5dccb] text-[#945118] text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5"
            >
              <User className="w-3.5 h-3.5 text-[#c8963e]" />
              <span>Konto</span>
            </Link>
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2.5 rounded-xl bg-[#faf8f5] hover:bg-[#faf1dd] border border-[#e5dccb] text-[#181c24] transition-colors"
              aria-label="Otwórz menu"
            >
              <Menu className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer Menu from the Right Side */}
      <div
        className={`fixed inset-0 z-50 lg:hidden transition-opacity duration-300 ${
          mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Backdrop */}
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Drawer Panel Sliding from Right */}
        <aside
          className={`absolute top-0 right-0 h-full w-[85vw] max-w-sm bg-white border-l border-[#e5dccb] shadow-2xl flex flex-col justify-between p-6 transform transition-transform duration-300 ease-out ${
            mobileMenuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="space-y-6 overflow-y-auto">
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-4 border-b border-[#e5dccb]">
              <AutoCiosekLogo variant="light" className="h-11 w-auto" />
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl bg-[#faf8f5] hover:bg-[#f3efe9] text-[#181c24] border border-[#e5dccb]"
                aria-label="Zamknij menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Navigation Links */}
            <nav className="space-y-1.5">
              <a
                href="#specjalizacje"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold text-[#181c24] hover:bg-[#faf8f5] transition-colors"
              >
                <span>Specjalizacje Warsztatu</span>
                <ChevronRight className="w-4 h-4 text-[#c8963e]" />
              </a>
              <a
                href="#asystent-marcin"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold text-[#b86c1c] bg-[#faf1dd]/50 hover:bg-[#faf1dd] transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <img
                    src="/marcin-avatar.jpg"
                    alt="Przemek"
                    className="w-6 h-6 rounded-full object-cover border border-[#c8963e]"
                  />
                  <span>Doradca Przemek (Diagnoza)</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#b86c1c]" />
              </a>
              <a
                href="#cennik"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold text-[#181c24] hover:bg-[#faf8f5] transition-colors"
              >
                <span>Cennik Usług</span>
                <ChevronRight className="w-4 h-4 text-[#c8963e]" />
              </a>
              <a
                href="#rezerwacja"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between px-3.5 py-3 rounded-xl text-sm font-bold text-[#181c24] hover:bg-[#faf8f5] transition-colors"
              >
                <span>Terminarz Online</span>
                <ChevronRight className="w-4 h-4 text-[#c8963e]" />
              </a>

              <div className="pt-3 mt-3 border-t border-gray-100 space-y-2">
                <Link
                  href="/konto"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-extrabold bg-[#faf8f5] hover:bg-[#faf1dd] text-[#945118] border border-[#e5dccb] transition-colors"
                >
                  <Car className="w-4 h-4 text-[#c8963e] shrink-0" />
                  <span>Profil Klienta – Moje Auto (VIN, Olej, Rozrząd)</span>
                </Link>
                <Link
                  href="/zaplecze"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-xs font-bold bg-[#faf8f5] hover:bg-gray-100 text-gray-700 border border-[#e5dccb] transition-colors"
                >
                  <Settings className="w-4 h-4 text-[#c8963e] shrink-0" />
                  <span>Panel Administracyjny Michała (Zaplecze)</span>
                </Link>
              </div>
            </nav>
          </div>

          {/* Drawer Bottom Actions */}
          <div className="pt-4 border-t border-[#e5dccb] space-y-2.5">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                handleInstallPwa();
              }}
              className="w-full py-3 px-4 rounded-xl bg-[#faf8f5] hover:bg-[#faf1dd] border border-[#c8963e] text-[#945118] text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Smartphone className="w-4 h-4" />
              <span>Zainstaluj aplikację PWA</span>
            </button>
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                setChatOpen(true);
              }}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md"
            >
              <span>Porozmawiaj z doradcą Przemkiem</span>
            </button>
          </div>
        </aside>
      </div>

      {/* BRIGHT LUXURY VIP HERO SECTION WITH FEMALE MECHANIC MODEL */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24 border-b border-[#e5dccb] bg-gradient-to-b from-white via-[#faf8f5] to-[#f3efe9]">
        {/* Soft Luxury Gold Ambient Highlights */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#e6be74]/25 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute top-10 right-0 w-[34rem] h-[34rem] bg-[#c8963e]/15 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Value Proposition */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#faf1dd] border border-[#e2c286] text-[#945118] text-xs font-extrabold uppercase tracking-wider shadow-sm">
                <Award className="w-4 h-4 text-[#c8963e]" />
                <span>Nowoczesny Warsztat Samochodowy • Auto Ciosek – Michał Ciosek</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-black tracking-tight text-[#181c24] leading-[1.12]">
                Precyzyjna{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#c8963e] via-[#b86c1c] to-[#945118]">
                  Mechanika
                </span>
                , Wulkanizacja i Geometria Kół 3D.
              </h1>

              <p className="text-base sm:text-lg text-gray-600 leading-relaxed">
                W warsztacie <strong className="text-[#181c24]">Auto Ciosek</strong> pod okiem{" "}
                <strong className="text-[#181c24]">Michała Cioska</strong> dbamy o każdy szczegół Twojego samochodu. Opisz objawy naszemu doradcy{" "}
                <strong className="text-[#b86c1c]">Przemkowi</strong>, poznaj orientacyjną wycenę w 30 sekund i zarezerwuj dogodny termin bez kolejek.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <button
                  onClick={() => setChatOpen(true)}
                  className="bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white font-extrabold pl-3 pr-6 py-3.5 rounded-2xl shadow-[0_15px_35px_rgba(200,150,62,0.35)] flex items-center gap-3 text-sm sm:text-base transition-all hover:scale-[1.02]"
                >
                  <img
                    src="/marcin-avatar.jpg"
                    alt="Doradca Przemek"
                    className="w-9 h-9 rounded-full object-cover border-2 border-white shadow"
                  />
                  <span>Wycena i diagnoza z Przemkiem</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <a
                  href="#rezerwacja"
                  className="bg-white hover:bg-[#faf1dd] border border-[#d6c3a5] text-[#181c24] font-bold px-6 py-4 rounded-2xl flex items-center gap-2.5 text-sm sm:text-base shadow-sm transition-all"
                >
                  <Calendar className="w-5 h-5 text-[#c8963e]" />
                  <span>Zarezerwuj termin online</span>
                </a>
              </div>

              {/* Quick Diagnostic Chips directly under Hero */}
              <div className="pt-3">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                  Szybka konsultacja z doradcą Przemkiem – kliknij objaw:
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    {
                      label: "Auto ściąga w prawo / Geometria 3D",
                      prompt:
                        "Moje auto ściąga w prawo podczas jazdy na wprost i kierownica jest lekko przekrzywiona. Co to może być i ile kosztuje naprawa?",
                    },
                    {
                      label: "Stuka w zawieszeniu na dziurach",
                      prompt:
                        "Słychać głuche stukanie w przednim zawieszeniu na dziurach. Jaka jest możliwa przyczyna i wycena?",
                    },
                    {
                      label: "Drgania przy hamowaniu",
                      prompt:
                        "Podczas hamowania słychać pisk i czuć drgania na kierownicy. Co trzeba wymienić i jaki jest koszt?",
                    },
                    {
                      label: "Wymiana opon z wyważaniem",
                      prompt:
                        "Ile kosztuje sezonowa wymiana opon na felgach aluminiowych z wyważaniem i jak długo trwa?",
                    },
                  ].map((chip, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        setChatPrompt(chip.prompt);
                        setChatOpen(true);
                      }}
                      className="text-xs bg-white hover:bg-[#faf1dd] text-gray-700 hover:text-[#945118] border border-[#e5dccb] hover:border-[#c8963e] px-3.5 py-2 rounded-xl font-semibold shadow-sm transition-all flex items-center gap-1.5"
                    >
                      <span>„{chip.label}”</span>
                      <ChevronRight className="w-3.5 h-3.5 text-[#c8963e]" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Trust Metrics */}
              <div className="pt-6 grid grid-cols-3 gap-4 border-t border-[#e5dccb]">
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-[#181c24]">3D HD</div>
                  <p className="text-xs text-gray-500 mt-0.5">Laserowa geometria zawieszenia obu osi</p>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-[#b86c1c]">100%</div>
                  <p className="text-xs text-gray-500 mt-0.5">Przejrzysty kosztorys przed naprawą</p>
                </div>
                <div>
                  <div className="text-2xl sm:text-3xl font-black text-[#181c24]">24/7</div>
                  <p className="text-xs text-gray-500 mt-0.5">Doradca Przemek i rezerwacje PWA</p>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Mechanic Model Showcase + Floating Invitation Badge */}
            <div className="lg:col-span-6">
              <div className="relative">
                {/* Gold Decorative Frame */}
                <div className="absolute -inset-2.5 bg-gradient-to-tr from-[#c8963e]/30 via-[#e6be74]/20 to-transparent rounded-[2.2rem] blur-md pointer-events-none" />

                <div className="relative bg-white p-3 rounded-[2rem] border border-[#e5dccb] shadow-[0_25px_70px_rgba(24,28,36,0.14)] overflow-hidden">
                  <div className="relative rounded-[1.5rem] overflow-hidden aspect-[4/3]">
                    <img
                      src="/hero-mechanic-model.jpg"
                      alt="Specjalistka serwisu Auto Ciosek zaprasza do warsztatu"
                      className="w-full h-full object-cover object-center transform hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#181c24]/80 via-[#181c24]/15 to-transparent" />

                    {/* Top Right Rating Badge */}
                    <div className="absolute top-4 right-4 bg-white/95 backdrop-blur-md border border-[#e5dccb] px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg">
                      <div className="flex text-[#c8963e]">
                        <Star className="w-3.5 h-3.5 fill-[#c8963e]" />
                        <Star className="w-3.5 h-3.5 fill-[#c8963e]" />
                        <Star className="w-3.5 h-3.5 fill-[#c8963e]" />
                        <Star className="w-3.5 h-3.5 fill-[#c8963e]" />
                        <Star className="w-3.5 h-3.5 fill-[#c8963e]" />
                      </div>
                      <span className="text-[11px] font-black text-[#181c24]">5.0 Gwarancja Jakości</span>
                    </div>

                    {/* Bottom Overlay Quote from Hero Model */}
                    <div className="absolute bottom-4 left-4 right-4 bg-white/95 backdrop-blur-md border border-[#e5dccb] rounded-2xl p-4 shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#b86c1c] block">
                          Zapraszamy do Auto Ciosek
                        </span>
                        <p className="text-xs sm:text-sm font-bold text-[#181c24]">
                          „Twój samochód zasługuje na precyzyjną diagnostykę, idealną geometrię 3D i pełen komfort obsługi!”
                        </p>
                      </div>
                      <a
                        href="#rezerwacja"
                        className="shrink-0 bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white text-xs font-extrabold px-4 py-2.5 rounded-xl shadow transition-all text-center"
                      >
                        Sprawdź wolne terminy
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 PILLARS OF MICHAŁ CIOSEK'S WORKSHOP (BRIGHT VIP CARDS) */}
      <section id="specjalizacje" className="py-20 bg-[#faf8f5] border-b border-[#e5dccb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <span className="text-xs font-extrabold uppercase tracking-widest text-[#b86c1c]">
              Główne Filary Warsztatu
            </span>
            <h2 className="text-3xl sm:text-4xl font-black text-[#181c24] mt-2">
              W czym specjalizuje się Michał Ciosek?
            </h2>
            <p className="text-sm sm:text-base text-gray-600 mt-3">
              Kompleksowa obsługa pod jednym dachem – od naprawy zawieszenia i silnika, przez serwis ogumienia, aż po laserowe ustawienie geometrii 3D po naprawie.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-7">
            {/* Mechanika Pojazdowa */}
            <div className="bg-white border border-[#e5dccb] hover:border-[#c8963e] rounded-3xl p-7 flex flex-col justify-between transition-all group shadow-[0_12px_35px_rgba(24,28,36,0.05)]">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#faf1dd] border border-[#e5dccb] flex items-center justify-center text-[#b86c1c] mb-6 group-hover:bg-[#c8963e] group-hover:text-white transition-colors">
                  <Wrench className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-black text-[#181c24] mb-3">Mechanika Pojazdowa</h3>
                <p className="text-sm text-gray-600 leading-relaxed mb-6">
                  Od bieżących serwisów olejowo-filtrowych i układów hamulcowych, po zaawansowane wymiany rozrządów, sprzęgieł z kołem dwumasowym oraz pełną naprawę zawieszenia.
                </p>
                <ul className="space-y-2.5 text-xs sm:text-sm text-gray-700 mb-6 font-medium">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Wymiana rozrządów, sprzęgieł i dwumas</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Układy hamulcowe z pomiarem bicia piasty</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Wahacze, amortyzatory, sworznie i diagnostyka</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => {
                  setActiveCategory("Mechanika Pojazdowa");
                  document.getElementById("cennik")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="w-full py-3 rounded-xl bg-[#faf8f5] hover:bg-[#c8963e] text-[#181c24] hover:text-white border border-[#e5dccb] font-bold text-xs uppercase tracking-wider transition-all"
              >
                Zobacz cennik mechaniki
              </button>
            </div>

            {/* Wulkanizacja */}
            <div className="bg-white border border-[#e5dccb] hover:border-[#c8963e] rounded-3xl p-7 flex flex-col justify-between transition-all group shadow-[0_12px_35px_rgba(24,28,36,0.05)]">
              <div>
                <div className="w-14 h-14 rounded-2xl bg-[#faf1dd] border border-[#e5dccb] flex items-center justify-center text-[#b86c1c] mb-6 group-hover:bg-[#c8963e] group-hover:text-white transition-colors">
                  <Gauge className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-black text-[#181c24] mb-3">Wulkanizacja & Serwis Opon</h3>
                <p className="text-sm text-gray-600 leading-relaxed mb-6">
                  Bezpieczna wymiana opon na felgach stalowych i aluminiowych do 22 cali (w tym RunFlat i niskoprofilowych). Dynamiczne wyważanie eliminujące drgania na kierownicy.
                </p>
                <ul className="space-y-2.5 text-xs sm:text-sm text-gray-700 mb-6 font-medium">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Sezonowa przekładka opon i całych kół</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Programowanie i serwis czujników ciśnienia TPMS</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Naprawa opon po przebiciu oraz Hotel Opon</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => {
                  setActiveCategory("Wulkanizacja");
                  document.getElementById("cennik")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="w-full py-3 rounded-xl bg-[#faf8f5] hover:bg-[#c8963e] text-[#181c24] hover:text-white border border-[#e5dccb] font-bold text-xs uppercase tracking-wider transition-all"
              >
                Zobacz cennik wulkanizacji
              </button>
            </div>

            {/* Geometria Kół 3D */}
            <div className="bg-white border-2 border-[#c8963e] rounded-3xl p-7 flex flex-col justify-between transition-all group shadow-[0_18px_45px_rgba(200,150,62,0.16)] relative">
              <span className="absolute -top-3 right-6 bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white text-[10px] font-black uppercase tracking-widest px-3.5 py-1 rounded-full shadow">
                Specjalność Zakładu
              </span>
              <div>
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#e2b86b] to-[#b86c1c] text-white flex items-center justify-center mb-6 shadow-md">
                  <Compass className="w-7 h-7" />
                </div>
                <h3 className="text-xl font-black text-[#181c24] mb-3">Geometria i Zbieżność Kół 3D</h3>
                <p className="text-sm text-gray-600 leading-relaxed mb-6">
                  Komputerowe ustawianie geometrii zawieszenia w technologii 3D. Idealnie prosta kierownica, pewne prowadzenie w zakrętach i brak ścinania bieżnika opon.
                </p>
                <ul className="space-y-2.5 text-xs sm:text-sm text-gray-700 mb-6 font-medium">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Regulacja zbieżności osi przedniej i tylnej 3D</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Kąty pochylenia kół i wyprzedzenia sworznia</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#c8963e] shrink-0" />
                    <span>Wydruk protokołu pomiarowego przed i po regulacji</span>
                  </li>
                </ul>
              </div>
              <button
                onClick={() => {
                  setActiveCategory("Geometria Kół");
                  document.getElementById("cennik")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white font-bold text-xs uppercase tracking-wider transition-all shadow"
              >
                Zobacz cennik geometrii 3D
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* VIRTUAL ADVISOR MARCIN HUMAN SHOWCASE SECTION */}
      <section id="asystent-marcin" className="py-16 bg-[#f3efe9] border-b border-[#e5dccb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-[#e5dccb] rounded-3xl p-8 sm:p-10 lg:p-12 shadow-[0_20px_60px_rgba(24,28,36,0.08)]">
            <div className="grid lg:grid-cols-12 gap-8 items-center">
              {/* Przemek Human Portrait Showcase */}
              <div className="lg:col-span-4 flex flex-col items-center text-center">
                <div className="relative">
                  <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-full p-1.5 bg-gradient-to-tr from-[#c8963e] via-[#e6be74] to-[#945118] shadow-xl">
                    <img
                      src="/marcin-avatar.jpg"
                      alt="Przemek - Wirtualny Doradca Serwisowy Auto Ciosek"
                      className="w-full h-full rounded-full object-cover border-4 border-white"
                    />
                  </div>
                  <span className="absolute bottom-2 right-3 bg-emerald-500 text-white text-xs font-extrabold px-3 py-1 rounded-full border-2 border-white shadow">
                    Dostępny 24/7
                  </span>
                </div>
                <h3 className="text-xl font-black text-[#181c24] mt-4">Przemek</h3>
                <p className="text-xs font-bold uppercase tracking-wider text-[#b86c1c]">
                  Twój Osobisty Doradca & Diagnosta Online
                </p>
              </div>

              {/* Right Text & Steps */}
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#faf1dd] text-[#945118] text-xs font-bold border border-[#e5dccb]">
                  <Sparkles className="w-3.5 h-3.5 text-[#c8963e]" />
                  <span>Wirtualny Concierge Serwisowy Auto Ciosek</span>
                </div>
                <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black text-[#181c24]">
                  Nie wiesz co stuka lub ile będzie kosztować naprawa? Porozmawiaj z Przemkiem!
                </h2>
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                  Nasz doradca <strong className="text-[#181c24]">Przemek</strong> ma bezpośredni dostęp do aktualnego cennika oraz terminarza Michała Cioska. Opisz mu własnymi słowami jak zachowuje się samochód, a od ręki otrzymasz:
                </p>
                <div className="grid sm:grid-cols-3 gap-4 pt-2">
                  <div className="bg-[#faf8f5] border border-[#e5dccb] rounded-2xl p-4">
                    <span className="text-[#b86c1c] font-black text-sm">1. Analizę usterki</span>
                    <p className="text-xs text-gray-600 mt-1">
                      Wstępne rozpoznanie możliwych przyczyn i ocena pilności awarii po Twoim opisie.
                    </p>
                  </div>
                  <div className="bg-[#faf8f5] border border-[#e5dccb] rounded-2xl p-4">
                    <span className="text-[#b86c1c] font-black text-sm">2. Orientacyjną wycenę</span>
                    <p className="text-xs text-gray-600 mt-1">
                      Orientacyjne widełki cenowe robocizny bezpośrednio z cennika Michała.
                    </p>
                  </div>
                  <div className="bg-[#faf8f5] border border-[#e5dccb] rounded-2xl p-4">
                    <span className="text-[#b86c1c] font-black text-sm">3. Zapis do terminarza</span>
                    <p className="text-xs text-gray-600 mt-1">
                      Rezerwacja dogodnego terminu wizyty jednym kliknięciem prosto z rozmowy.
                    </p>
                  </div>
                </div>

                <div className="pt-3">
                  <button
                    onClick={() => setChatOpen(true)}
                    className="bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white font-black px-8 py-4 rounded-2xl shadow-[0_12px_30px_rgba(200,150,62,0.35)] inline-flex items-center gap-3 text-sm sm:text-base transition-all hover:scale-[1.02]"
                  >
                    <span>Rozpocznij czat z doradcą Przemkiem</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE EDITABLE PRICELIST SECTION (LIGHT THEME - ORIENTACYJNE CENY BEZ CZASÓW) */}
      <section id="cennik" className="py-20 bg-[#faf8f5] border-b border-[#e5dccb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#b86c1c]">
                Transparentne Stawki Serwisowe
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#181c24] mt-2">
                Cennik Usług Auto Ciosek
              </h2>
              <p className="text-sm text-gray-600 mt-2 max-w-2xl">
                Orientacyjne ceny robocizny dla najpopularniejszych usług. Wybierz interesujące Cię pozycje, aby poznać orientacyjny kosztorys i umówić wizytę u Michała.
              </p>
            </div>

            {/* Category Filter Tabs */}
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                    activeCategory === cat
                      ? "bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white shadow-md"
                      : "bg-white text-gray-700 hover:bg-[#faf1dd] border border-[#e5dccb]"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {filteredServices.map((srv) => {
              const isSelected = selectedServices.some((s) => s.id === srv.id);
              return (
                <div
                  key={srv.id}
                  className={`bg-white border rounded-2xl p-5 flex flex-col justify-between transition-all shadow-sm ${
                    isSelected
                      ? "border-2 border-[#c8963e] bg-[#faf1dd]/30 shadow-md"
                      : "border-[#e5dccb] hover:border-[#c8963e]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#faf8f5] text-[#945118] border border-[#e5dccb]">
                          {srv.category}
                        </span>
                        {srv.popular === 1 && (
                          <span className="ml-2 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#faf1dd] text-[#b86c1c]">
                            Popularne
                          </span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-lg sm:text-xl font-black text-[#b86c1c]">
                          {srv.priceFrom === srv.priceTo
                            ? `${srv.priceFrom} zł`
                            : `${srv.priceFrom} – ${srv.priceTo} zł`}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-base sm:text-lg font-bold text-[#181c24] mt-2">{srv.name}</h3>
                    <p className="text-xs sm:text-sm text-gray-600 mt-1 leading-relaxed">
                      {srv.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between gap-3">
                    <span className="text-xs text-gray-500">
                      Orientacyjna cena robocizny:{" "}
                      <strong className="text-[#181c24]">
                        {srv.priceFrom === srv.priceTo
                          ? `${srv.priceFrom} zł`
                          : `${srv.priceFrom} – ${srv.priceTo} zł`}
                      </strong>
                    </span>

                    <button
                      onClick={() => handleBookFromSection(srv)}
                      className={`text-xs font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 transition-all ${
                        isSelected
                          ? "bg-emerald-600 text-white"
                          : "bg-[#faf8f5] hover:bg-[#c8963e] text-[#181c24] hover:text-white border border-[#e5dccb]"
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>{isSelected ? "Wybrano do wizyty" : "Wybierz i umów"}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ONLINE APPOINTMENT BOOKING CONNECTED TO MICHAŁ'S WORKFLOW SCHEDULER */}
      <section id="rezerwacja" className="py-20 bg-[#f3efe9] border-b border-[#e5dccb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid lg:grid-cols-12 gap-10">
            {/* Left Info */}
            <div className="lg:col-span-5 space-y-6">
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#b86c1c]">
                Terminarz Warsztatowy Online
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-[#181c24]">
                Zarezerwuj termin wizyty u Michała
              </h2>
              <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                Wybierz usługi z listy – system automatycznie podliczy orientacyjny kosztorys robocizny, a Twoje zgłoszenie trafi bezpośrednio do terminarza Michała Cioska.
              </p>

              {/* Summary Box of Selected Services */}
              <div className="bg-white border border-[#e5dccb] rounded-3xl p-6 space-y-4 shadow-md">
                <h3 className="font-bold text-[#181c24] text-sm uppercase tracking-wider flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-[#c8963e]" />
                  Orientacyjny kosztorys wybranych usług
                </h3>

                {selectedServices.length === 0 ? (
                  <p className="text-xs text-gray-500">
                    Nie wybrano jeszcze konkretnych usług z cennika (możesz zaznaczyć je po prawej stronie lub opisać problem w uwagach).
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selectedServices.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between text-xs bg-[#faf8f5] px-3 py-2 rounded-xl border border-[#e5dccb]"
                      >
                        <div>
                          <span className="font-bold text-[#181c24] block">{s.name}</span>
                          <span className="text-[#b86c1c] font-semibold">
                            Orientacyjna cena: {s.priceFrom}–{s.priceTo} zł
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleSelectServiceForBooking(s)}
                          className="text-gray-400 hover:text-red-500 p-1"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
                  <span className="text-xs text-gray-500">Orientacyjna cena robocizny łącznie:</span>
                  <span className="text-xl font-black text-[#b86c1c]">
                    {selectedServices.length > 0
                      ? `${totalBookingPriceFrom} – ${totalBookingPriceTo} zł`
                      : "Wg weryfikacji na miejscu"}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Form */}
            <div className="lg:col-span-7">
              <div className="bg-white border border-[#e5dccb] rounded-3xl p-6 sm:p-8 shadow-xl">
                {bookingSuccess ? (
                  <div className="py-12 text-center space-y-4">
                    <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-700 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-9 h-9" />
                    </div>
                    <h3 className="text-2xl font-black text-[#181c24]">
                      Wizyta została zapisana w terminarzu Michała!
                    </h3>
                    <p className="text-sm text-gray-600 max-w-md mx-auto">
                      Twoje okienko czasowe zostało zarezerwowane. Michał Ciosek ma już Twoje zgłoszenie na zapleczu warsztatu.
                    </p>
                    <button
                      onClick={() => setBookingSuccess(false)}
                      className="bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white font-bold text-xs px-6 py-3 rounded-xl shadow"
                    >
                      Umów kolejną wizytę
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleBookingSubmit} className="space-y-5">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 mb-2">
                        1. Wybierz usługi (możesz zaznaczyć kilka, aby poznać orientacyjną cenę):
                      </label>
                      <div className="max-h-48 overflow-y-auto grid sm:grid-cols-2 gap-2 p-2.5 bg-[#faf8f5] rounded-2xl border border-[#e5dccb]">
                        {services.map((srv) => {
                          const checked = selectedServices.some((s) => s.id === srv.id);
                          return (
                            <button
                              type="button"
                              key={srv.id}
                              onClick={() => toggleSelectServiceForBooking(srv)}
                              className={`text-left p-2.5 rounded-xl border text-xs transition-all flex items-start justify-between gap-2 ${
                                checked
                                  ? "bg-[#faf1dd] border-[#c8963e] text-[#181c24] shadow-sm"
                                  : "bg-white border-gray-200 text-gray-700 hover:border-[#c8963e]"
                              }`}
                            >
                              <div>
                                <div className="font-bold line-clamp-1">{srv.name}</div>
                                <div className="text-[11px] text-[#b86c1c] font-semibold mt-0.5">
                                  Orientacyjnie: {srv.priceFrom}–{srv.priceTo} zł
                                </div>
                              </div>
                              <div
                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 ${
                                  checked ? "bg-[#c8963e] text-white" : "border border-gray-300"
                                }`}
                              >
                                {checked && <CheckCircle2 className="w-3.5 h-3.5" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Imię i nazwisko *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="np. Jan Kowalski"
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          className="w-full bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-4 py-3 text-sm text-[#181c24] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Numer telefonu *
                        </label>
                        <input
                          type="tel"
                          required
                          placeholder="np. 600 123 456"
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          className="w-full bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-4 py-3 text-sm text-[#181c24] outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="sm:col-span-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Marka, model i nr rej. *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="np. Audi A4 WPR 1234"
                          value={vehicleInfo}
                          onChange={(e) => setVehicleInfo(e.target.value)}
                          className="w-full bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-4 py-3 text-sm text-[#181c24] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Preferowana data *
                        </label>
                        <input
                          type="date"
                          required
                          value={bookDate}
                          onChange={(e) => setBookDate(e.target.value)}
                          className="w-full bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-4 py-3 text-sm text-[#181c24] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1.5">
                          Dostępne godziny (kalendarz Michała) *
                        </label>
                        {slotsLoading ? (
                          <div className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-4 py-3 text-xs text-gray-500">
                            Sprawdzam wolne okienka...
                          </div>
                        ) : availableSlots.filter((s) => s.available).length === 0 ? (
                          <div className="w-full bg-red-50 border border-red-200 rounded-xl px-3 py-2.5 text-xs text-red-700 font-semibold">
                            Brak wolnych terminów w tym dniu – wybierz inną datę.
                          </div>
                        ) : (
                          <select
                            required
                            value={bookTime}
                            onChange={(e) => setBookTime(e.target.value)}
                            className="w-full bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-4 py-3 text-sm text-[#181c24] outline-none font-bold"
                          >
                            {availableSlots.map((slot) => (
                              <option
                                key={slot.time}
                                value={slot.time}
                                disabled={!slot.available}
                              >
                                {slot.time}
                                {!slot.available ? ` (${slot.reason || "niedostępne"})` : " – wolne"}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">
                        Opis usterki / dodatkowe uwagi dla Michała
                      </label>
                      <textarea
                        rows={2}
                        placeholder="Opisz objawy (np. stuka w prawym przednim kole, potrzebna też geometria 3D)..."
                        value={bookNotes}
                        onChange={(e) => setBookNotes(e.target.value)}
                        className="w-full bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-4 py-2.5 text-sm text-[#181c24] outline-none"
                      />
                    </div>

                    {/* RODO / Privacy Consent Checkbox */}
                    <label className="flex items-start gap-2.5 text-xs text-gray-600 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={rodoAccepted}
                        onChange={(e) => setRodoAccepted(e.target.checked)}
                        className="mt-0.5 accent-[#c8963e] w-4 h-4 rounded"
                      />
                      <span>
                        Akceptuję{" "}
                        <button
                          type="button"
                          onClick={() => setPolicyModalType("privacy")}
                          className="text-[#b86c1c] font-bold underline"
                        >
                          Politykę Prywatności (RODO)
                        </button>{" "}
                        i wyrażam zgodę na przetwarzanie moich danych w celu realizacji rezerwacji wizyty w warsztacie Auto Ciosek.
                      </span>
                    </label>

                    <button
                      type="submit"
                      disabled={bookingLoading || !bookTime}
                      className="w-full bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] disabled:opacity-45 text-white font-black py-4 rounded-2xl shadow-lg text-sm uppercase tracking-wider transition-all"
                    >
                      {bookingLoading
                        ? "Rezerwowanie terminu..."
                        : selectedServices.length > 0
                        ? `Zarezerwuj termin u Michała (Orientacyjnie: ${totalBookingPriceFrom}–${totalBookingPriceTo} zł)`
                        : "Zarezerwuj termin u Michała"}
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PWA SMARTPHONE APP INSTALL SECTION */}
      <section className="py-16 bg-[#faf8f5] border-b border-[#e5dccb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="bg-white border border-[#e5dccb] rounded-3xl p-8 sm:p-10 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-md">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#b86c1c]">
                <Smartphone className="w-4 h-4 text-[#c8963e]" />
                <span>Aplikacja Mobilna PWA na Smartfona</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-[#181c24]">
                Zainstaluj „Auto Ciosek” na ekranie głównym swojego telefonu
              </h3>
              <p className="text-sm text-gray-600 leading-relaxed">
                Strona posiada pełną technologię <strong className="text-[#181c24]">PWA (Progressive Web App)</strong>. Zainstaluj ikonę <strong className="text-[#b86c1c]">AC</strong> na smartfonie (Android / iPhone), aby mieć natychmiastowy dostęp do czatu z doradcą Przemkiem, wyceny awarii i rezerwacji wizyt, a Michał – wygodny dostęp do terminarza i kartotek klientów na telefonie w warsztacie.
              </p>
            </div>
            <button
              onClick={handleInstallPwa}
              className="shrink-0 bg-[#181c24] hover:bg-[#c8963e] text-white font-extrabold px-6 py-4 rounded-2xl flex items-center gap-3 text-sm transition-all shadow-lg"
            >
              <Download className="w-5 h-5" />
              <span>Zainstaluj aplikację PWA</span>
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER WITH PRIVACY POLICY & COOKIES LINKS */}
      <footer className="bg-white py-12 text-xs text-gray-600 mt-auto border-t border-[#e5dccb]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-3.5">
              <AutoCiosekLogo variant="light" className="h-14 w-auto" />
              <div className="text-center sm:text-left sm:pl-3 sm:border-l sm:border-[#e5dccb]">
                <p className="font-black text-[#181c24] text-sm">{settings.workshopName}</p>
                <p className="text-gray-500">
                  Mechanika Pojazdowa • Wulkanizacja • Geometria Kół 3D
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6">
              <span className="font-medium text-[#181c24]">📍 {settings.address}</span>
              <span className="font-bold text-[#b86c1c]">📞 {settings.phone}</span>
              <Link
                href="/zaplecze"
                className="text-[#181c24] hover:text-[#b86c1c] font-bold flex items-center gap-1 bg-[#faf8f5] px-3 py-1.5 rounded-xl border border-[#e5dccb]"
              >
                <Settings className="w-3.5 h-3.5 text-[#c8963e]" />
                Panel Zarządzania Michała (Zaplecze)
              </Link>
            </div>
          </div>

          <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-gray-500">
            <p>© {new Date().getFullYear()} {settings.workshopName}. Wszystkie prawa zastrzeżone.</p>
            <div className="flex flex-wrap items-center gap-5">
              <button
                onClick={() => setPolicyModalType("privacy")}
                className="hover:text-[#b86c1c] font-semibold flex items-center gap-1 underline"
              >
                <Lock className="w-3 h-3 text-[#c8963e]" />
                Polityka Prywatności i RODO
              </button>
              <button
                onClick={() => setPolicyModalType("cookies")}
                className="hover:text-[#b86c1c] font-semibold flex items-center gap-1 underline"
              >
                <Cookie className="w-3 h-3 text-[#c8963e]" />
                Polityka Plików Cookies
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* PWA Manual Installation Helper Modal */}
      {showPwaModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-[#e5dccb] rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-6 h-6 text-[#c8963e]" />
                <h3 className="font-black text-[#181c24] text-lg">Instalacja aplikacji Auto Ciosek</h3>
              </div>
              <button onClick={() => setShowPwaModal(false)} className="text-gray-400 hover:text-gray-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              Aby zainstalować aplikację <strong className="text-[#181c24]">Auto Ciosek (PWA)</strong> na swoim smartfonie lub komputerze:
            </p>
            <div className="space-y-3 text-xs bg-[#faf8f5] p-4 rounded-2xl border border-[#e5dccb]">
              <div>
                <strong className="text-[#b86c1c] block mb-0.5">📱 Android (Chrome / Samsung):</strong>
                Dotknij menu przeglądarki (3 kropki w rogu) i wybierz{" "}
                <strong className="text-[#181c24]">„Zainstaluj aplikację”</strong> lub{" "}
                <strong className="text-[#181c24]">„Dodaj do ekranu głównego”</strong>.
              </div>
              <div className="pt-2 border-t border-gray-200">
                <strong className="text-[#b86c1c] block mb-0.5">🍏 iPhone / iOS (Safari):</strong>
                Dotknij ikony <strong className="text-[#181c24]">Udostępnij</strong> na dolnym pasku i wybierz{" "}
                <strong className="text-[#181c24]">„Do ekranu początkowego”</strong>.
              </div>
              <div className="pt-2 border-t border-gray-200">
                <strong className="text-[#b86c1c] block mb-0.5">💻 Komputer (Chrome / Edge):</strong>
                Kliknij ikonę instalacji w prawym końcu paska adresu URL.
              </div>
            </div>
            <button
              onClick={() => setShowPwaModal(false)}
              className="w-full bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider"
            >
              Rozumiem
            </button>
          </div>
        </div>
      )}

      {/* Privacy Policy & Cookie Consent Banner + Modal */}
      <PrivacyAndCookies
        workshopName={settings.workshopName}
        address={settings.address}
        email={settings.email}
        phone={settings.phone}
        openPolicyType={policyModalType}
        onClosePolicyModal={() => setPolicyModalType(null)}
      />

      {/* Floating Marcin Assistant with Human Avatar */}
      <MarcinAssistant
        isOpenExternal={chatOpen}
        onCloseExternal={() => setChatOpen(false)}
        initialPrompt={chatPrompt}
      />
    </div>
  );
}
