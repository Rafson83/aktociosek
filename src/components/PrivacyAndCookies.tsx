"use client";

import React, { useState, useEffect } from "react";
import { ShieldCheck, Cookie, X, CheckCircle2, Lock, FileText } from "lucide-react";

interface PrivacyAndCookiesProps {
  workshopName?: string;
  address?: string;
  email?: string;
  phone?: string;
  openPolicyType?: "privacy" | "cookies" | null;
  onClosePolicyModal?: () => void;
}

export default function PrivacyAndCookies({
  workshopName = "Auto Ciosek – Michał Ciosek",
  address = "ul. Warsztatowa 18, 05-800 Pruszków",
  email = "kontakt@autociosek.pl",
  phone = "+48 512 840 920",
  openPolicyType,
  onClosePolicyModal,
}: PrivacyAndCookiesProps) {
  const [showBanner, setShowBanner] = useState(false);
  const [showSettingsInBanner, setShowSettingsInBanner] = useState(false);
  const [analyticsConsent, setAnalyticsConsent] = useState(true);
  const [functionalConsent, setFunctionalConsent] = useState(true);
  const [activeModalTab, setActiveModalTab] = useState<"privacy" | "cookies">("privacy");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem("autociosek_cookie_consent_v1");
    if (!saved) {
      setShowBanner(true);
    }
  }, []);

  useEffect(() => {
    if (openPolicyType) {
      setActiveModalTab(openPolicyType);
      setIsModalOpen(true);
    }
  }, [openPolicyType]);

  const handleCloseModal = () => {
    setIsModalOpen(false);
    if (onClosePolicyModal) onClosePolicyModal();
  };

  const acceptAllCookies = () => {
    localStorage.setItem(
      "autociosek_cookie_consent_v1",
      JSON.stringify({
        necessary: true,
        functional: true,
        analytics: true,
        acceptedAt: new Date().toISOString(),
      })
    );
    setShowBanner(false);
  };

  const acceptSelectedCookies = () => {
    localStorage.setItem(
      "autociosek_cookie_consent_v1",
      JSON.stringify({
        necessary: true,
        functional: functionalConsent,
        analytics: analyticsConsent,
        acceptedAt: new Date().toISOString(),
      })
    );
    setShowBanner(false);
  };

  const acceptNecessaryOnly = () => {
    localStorage.setItem(
      "autociosek_cookie_consent_v1",
      JSON.stringify({
        necessary: true,
        functional: false,
        analytics: false,
        acceptedAt: new Date().toISOString(),
      })
    );
    setShowBanner(false);
  };

  return (
    <>
      {/* VIP Cookie Banner */}
      {showBanner && (
        <div className="fixed bottom-4 left-4 right-4 md:left-6 md:right-auto md:max-w-xl z-50 bg-white/95 backdrop-blur-xl border border-[#e5dccb] rounded-3xl p-5 sm:p-6 shadow-[0_20px_60px_rgba(24,28,36,0.16)] animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#e2b86b] to-[#c8963e] text-white flex items-center justify-center shrink-0 shadow-md">
              <Cookie className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-[#181c24] text-sm sm:text-base">
                  Cenimy Twoją prywatność – Pliki Cookies & RODO
                </h4>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#faf1dd] text-[#945118]">
                  RODO & Cookies
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1.5 leading-relaxed">
                Strona warsztatu <strong>{workshopName}</strong> korzysta z plików cookies, aby zapewnić poprawne działanie aplikacji mobilnej PWA, czatu wirtualnego doradcy <strong>Przemka</strong> oraz systemu rezerwacji wizyt online. Szczegóły znajdziesz w naszej{" "}
                <button
                  onClick={() => {
                    setActiveModalTab("privacy");
                    setIsModalOpen(true);
                  }}
                  className="text-[#b86c1c] font-bold underline hover:text-[#945118]"
                >
                  Polityce Prywatności
                </button>{" "}
                oraz{" "}
                <button
                  onClick={() => {
                    setActiveModalTab("cookies");
                    setIsModalOpen(true);
                  }}
                  className="text-[#b86c1c] font-bold underline hover:text-[#945118]"
                >
                  Polityce Cookies
                </button>
                .
              </p>

              {showSettingsInBanner && (
                <div className="mt-3 pt-3 border-t border-gray-200 space-y-2 text-xs">
                  <label className="flex items-center justify-between bg-[#faf8f5] px-3 py-2 rounded-xl border border-gray-200">
                    <div>
                      <strong className="text-[#181c24] block">Niezbędne techniczne (Zawsze aktywne)</strong>
                      <span className="text-[11px] text-gray-500">
                        Działanie terminarza, czatu Przemka oraz instalacji PWA na smartfonie.
                      </span>
                    </div>
                    <input type="checkbox" checked disabled className="accent-[#c8963e] w-4 h-4" />
                  </label>
                  <label className="flex items-center justify-between bg-[#faf8f5] px-3 py-2 rounded-xl border border-gray-200 cursor-pointer">
                    <div>
                      <strong className="text-[#181c24] block">Funkcjonalne i zapamiętywanie sesji</strong>
                      <span className="text-[11px] text-gray-500">
                        Zapamiętywanie historii rozmowy z doradcą Przemkiem i wybranych usług.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={functionalConsent}
                      onChange={(e) => setFunctionalConsent(e.target.checked)}
                      className="accent-[#c8963e] w-4 h-4"
                    />
                  </label>
                  <label className="flex items-center justify-between bg-[#faf8f5] px-3 py-2 rounded-xl border border-gray-200 cursor-pointer">
                    <div>
                      <strong className="text-[#181c24] block">Analityczne i statystyczne</strong>
                      <span className="text-[11px] text-gray-500">
                        Pomagają nam ulepszać ofertę i szybkość działania serwisu.
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={analyticsConsent}
                      onChange={(e) => setAnalyticsConsent(e.target.checked)}
                      className="accent-[#c8963e] w-4 h-4"
                    />
                  </label>
                </div>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  onClick={acceptAllCookies}
                  className="bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] text-white font-bold text-xs px-4 py-2.5 rounded-xl shadow-md transition-all"
                >
                  Akceptuję wszystkie
                </button>
                {showSettingsInBanner ? (
                  <button
                    onClick={acceptSelectedCookies}
                    className="bg-[#181c24] hover:bg-gray-800 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition-all"
                  >
                    Zapisz wybrane
                  </button>
                ) : (
                  <button
                    onClick={() => setShowSettingsInBanner(true)}
                    className="bg-[#f3efe9] hover:bg-[#e8e2d8] text-[#181c24] font-semibold text-xs px-3.5 py-2.5 rounded-xl border border-[#e5dccb] transition-all"
                  >
                    Dostosuj zgody
                  </button>
                )}
                <button
                  onClick={acceptNecessaryOnly}
                  className="text-xs text-gray-500 hover:text-[#181c24] font-medium px-2 py-2"
                >
                  Tylko niezbędne
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Privacy Policy & Cookie Policy Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-[#e5dccb] rounded-3xl max-w-3xl w-full p-6 sm:p-8 shadow-2xl my-8 max-h-[88vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#faf1dd] text-[#b86c1c] flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-[#181c24]">
                    Polityka Prywatności (RODO) i Polityka Plików Cookies
                  </h3>
                  <p className="text-xs text-gray-500">{workshopName}</p>
                </div>
              </div>
              <button
                onClick={handleCloseModal}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-800 hover:bg-gray-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="flex gap-2 py-3 border-b border-gray-100">
              <button
                onClick={() => setActiveModalTab("privacy")}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                  activeModalTab === "privacy"
                    ? "bg-[#c8963e] text-white shadow"
                    : "bg-[#faf8f5] text-gray-600 hover:bg-[#f3efe9]"
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>1. Polityka Prywatności i RODO</span>
              </button>
              <button
                onClick={() => setActiveModalTab("cookies")}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
                  activeModalTab === "cookies"
                    ? "bg-[#c8963e] text-white shadow"
                    : "bg-[#faf8f5] text-gray-600 hover:bg-[#f3efe9]"
                }`}
              >
                <Cookie className="w-3.5 h-3.5" />
                <span>2. Polityka Plików Cookies & PWA</span>
              </button>
            </div>

            {/* Policy Content */}
            <div className="flex-1 overflow-y-auto py-4 pr-2 space-y-4 text-xs sm:text-sm text-gray-700 leading-relaxed">
              {activeModalTab === "privacy" ? (
                <>
                  <div className="bg-[#faf8f5] p-4 rounded-2xl border border-[#e5dccb]">
                    <h4 className="font-bold text-[#181c24] mb-1">§1. Administrator Danych Osobowych</h4>
                    <p>
                      Administratorem Twoich danych osobowych jest warsztat samochodowy{" "}
                      <strong>{workshopName}</strong> z siedzibą pod adresem:{" "}
                      <strong>{address}</strong>. Kontakt z Administratorem możliwy jest telefonicznie pod numerem{" "}
                      <strong>{phone}</strong> lub drogą elektroniczną pod adresem e-mail:{" "}
                      <strong>{email}</strong>.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[#181c24] mb-1">§2. Zakres i cel przetwarzania danych</h4>
                    <p>Przetwarzamy dane osobowe podane dobrowolnie przez Klienta wyłącznie w celu:</p>
                    <ul className="list-disc pl-5 mt-1.5 space-y-1">
                      <li>
                        <strong>Rezerwacji terminu wizyty serwisowej</strong> (imię i nazwisko, numer telefonu, marka/model/nr rejestracyjny pojazdu oraz opis usterki) – na podstawie art. 6 ust. 1 lit. b RODO (podjęcie działań przed zawarciem umowy oraz realizacja usługi serwisowej).
                      </li>
                      <li>
                        <strong>Wstępnej wyceny i diagnozy usterki na czacie Wirtualnego Asystenta Przemka</strong> – zapis kontekstu zgłoszenia przekazywanego do terminarza Michała Cioska (art. 6 ust. 1 lit. b i f RODO).
                      </li>
                      <li>
                        <strong>Prowadzenia historii serwisowej pojazdu oraz kosztorysów napraw</strong> – umożliwiającej wydruk karty naprawy, gwarancję na zamontowane części i obsługę posprzedażową (art. 6 ust. 1 lit. b, c oraz f RODO).
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-bold text-[#181c24] mb-1">§3. Prawa Klienta wynikające z RODO</h4>
                    <p>
                      Każdej osobie, której dane są przetwarzane przez warsztat <strong>{workshopName}</strong>, przysługuje prawo do:
                    </p>
                    <ul className="list-disc pl-5 mt-1.5 space-y-1">
                      <li>Dostępu do swoich danych oraz otrzymania kopii historii napraw i kosztorysów swojego pojazdu,</li>
                      <li>Sprostowania (poprawiania) swoich danych kontaktowych oraz danych pojazdu,</li>
                      <li>Usunięcia danych („prawo do bycia zapomnianym”), o ile nie stoją temu na przeszkodzie obowiązki księgowo-podatkowe,</li>
                      <li>Ograniczenia przetwarzania, przenoszenia danych oraz wniesienia sprzeciwu,</li>
                      <li>Wniesienia skargi do Prezesa Urzędu Ochrony Danych Osobowych (PUODO).</li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-bold text-[#181c24] mb-1">§4. Okres przechowywania i bezpieczeństwo</h4>
                    <p>
                      Dane związane z rezerwacją wizyty oraz historią serwisową pojazdu są przechowywane w zabezpieczonej bazie warsztatu przez okres niezbędny do realizacji usługi, obsługi rękojmi/gwarancji na zamontowane części zamienne oraz zgodnie z przepisami rachunkowymi.
                    </p>
                  </div>
                </>
              ) : (
                <>
                  <div className="bg-[#faf8f5] p-4 rounded-2xl border border-[#e5dccb]">
                    <h4 className="font-bold text-[#181c24] mb-1">§1. Czym są pliki Cookies i pamięć lokalna PWA?</h4>
                    <p>
                      Pliki cookies (tzw. „ciasteczka”) oraz pamięć podręczna przeglądarki (`localStorage` i `Cache Storage` aplikacji PWA) to niewielkie dane tekstowe zapisywane na urządzeniu końcowym Klienta (smartfonie, tablecie lub komputerze) podczas korzystania z serwisu internetowego <strong>{workshopName}</strong>.
                    </p>
                  </div>

                  <div>
                    <h4 className="font-bold text-[#181c24] mb-1">§2. Rodzaje wykorzystywanych plików Cookies</h4>
                    <ul className="list-disc pl-5 mt-1.5 space-y-1.5">
                      <li>
                        <strong>Niezbędne techniczne i serwisowe:</strong> wymagane do poprawnego działania formularza rezerwacji terminarza, komunikacji z Wirtualnym Asystentem Przemkiem oraz zapamiętania Twojego wyboru dot. prywatności.
                      </li>
                      <li>
                        <strong>Pliki aplikacji mobilnej PWA (Service Worker Cache):</strong> umożliwiają zainstalowanie skrótu aplikacji <em>Auto Ciosek</em> na ekranie głównym smartfona i błyskawiczne wczytywanie interfejsu.
                      </li>
                      <li>
                        <strong>Funkcjonalne:</strong> pozwalają zachować wybrane pozycje z cennika podczas przechodzenia do sekcji rezerwacji okienka czasowego.
                      </li>
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-bold text-[#181c24] mb-1">§3. Zarządzanie plikami Cookies</h4>
                    <p>
                      W każdej chwili możesz zmienić swoje preferencje dotyczące plików cookies za pomocą przycisku poniżej lub bezpośrednio w ustawieniach swojej przeglądarki internetowej (Chrome, Safari, Firefox, Edge).
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="pt-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => {
                  handleCloseModal();
                  setShowBanner(true);
                  setShowSettingsInBanner(true);
                }}
                className="text-xs font-bold text-[#b86c1c] hover:underline"
              >
                Zmień moje ustawienia zgód Cookies
              </button>
              <button
                onClick={handleCloseModal}
                className="bg-[#181c24] hover:bg-gray-800 text-white font-bold text-xs px-6 py-2.5 rounded-xl"
              >
                Zamknij dokument
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
