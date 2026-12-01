"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  X,
  Send,
  Wrench,
  Sparkles,
  Calendar,
  Clock,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";

interface ServiceItem {
  id: number;
  category: string;
  name: string;
  description: string;
  priceFrom: number;
  priceTo: number;
  durationMinutes: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  recommendedServices?: ServiceItem[];
  diagnosisTitle?: string;
  severity?: "low" | "medium" | "high";
}

interface MarcinAssistantProps {
  isOpenExternal?: boolean;
  onCloseExternal?: () => void;
  initialPrompt?: string;
  onBookService?: (service: ServiceItem, notes?: string) => void;
}

const QUICK_SYMPTOMS = [
  "Auto ściąga w prawo / krzywa kierownica",
  "Stuka w zawieszeniu na dziurach",
  "Piszczy lub bije kierownica przy hamowaniu",
  "Ile kosztuje wymiana opon 17\" z wyważaniem?",
  "Wycena wymiany rozrządu z pompą wody",
  "Drgania kierownicy przy 120 km/h",
];

export default function MarcinAssistant({
  isOpenExternal,
  onCloseExternal,
  initialPrompt,
  onBookService,
}: MarcinAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Cześć! Nazywam się **Przemek** i jestem Twoim wirtualnym doradcą serwisowym w warsztacie **Auto Ciosek** u Michała Cioska.\n\nOpisz mi objawy usterki swojego auta (np. *ściąga na bok, stuka na nierównościach, bije przy hamowaniu*) lub zapytaj o wycenę usługi, a przygotuję dla Ciebie **wstępną analizę awarii, podam orientacyjną cenę z cennika Michała i pomogę zaklepać termin!**",
      timestamp: "Teraz",
    },
  ]);

  // Quick inline booking modal inside Marcin Chat
  const [quickBookService, setQuickBookService] = useState<ServiceItem | null>(null);
  const [bookName, setBookName] = useState("");
  const [bookPhone, setBookPhone] = useState("");
  const [bookVehicle, setBookVehicle] = useState("");
  const [bookDate, setBookDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [bookTime, setBookTime] = useState("10:00");
  const [chatAvailableSlots, setChatAvailableSlots] = useState<
    { time: string; available: boolean; reason?: string }[]
  >([]);
  const [bookSuccess, setBookSuccess] = useState(false);
  const [bookSubmitting, setBookSubmitting] = useState(false);

  useEffect(() => {
    if (!quickBookService) return;
    const bay =
      quickBookService.category === "Geometria Kół"
        ? 3
        : quickBookService.category === "Wulkanizacja"
        ? 2
        : 1;
    fetch(
      `/api/schedule?date=${bookDate}&bay=${bay}&duration=${quickBookService.durationMinutes || 60}`
    )
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.slots)) {
          setChatAvailableSlots(d.slots);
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
      .catch(() => {});
  }, [quickBookService, bookDate]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof isOpenExternal === "boolean") {
      setIsOpen(isOpenExternal);
    }
  }, [isOpenExternal]);

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim().length > 0) {
      setIsOpen(true);
      handleSendMessage(initialPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading, quickBookService]);

  const toggleChat = () => {
    const next = !isOpen;
    setIsOpen(next);
    if (!next && onCloseExternal) {
      onCloseExternal();
    }
  };

  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText ?? input).trim();
    if (!textToSend || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: textToSend,
      timestamp: new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();

      const botMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          data.reply ||
          "Przepraszam, wystąpił chwilowy problem z połączeniem. Zadzwoń bezpośrednio do Michała!",
        timestamp: new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }),
        recommendedServices: data.recommendedServices || [],
        diagnosisTitle: data.diagnosis?.title,
        severity: data.diagnosis?.severity,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "Nie udało się połączyć z serwerem diagnostycznym. Spróbuj ponownie za chwilę.",
          timestamp: "Teraz",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickBookService || !bookName || !bookPhone) return;
    setBookSubmitting(true);

    const lastUserMessage = [...messages].reverse().find((m) => m.role === "user")?.content || "";

    try {
      const avgPrice = Math.round((quickBookService.priceFrom + quickBookService.priceTo) / 2);
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName: bookName,
          clientPhone: bookPhone,
          vehicleInfo: bookVehicle || "Samochód klienta (zgłoszenie z czatu Przemka)",
          date: bookDate,
          startTime: bookTime,
          durationMinutes: quickBookService.durationMinutes,
          bay:
            quickBookService.category === "Geometria Kół"
              ? 3
              : quickBookService.category === "Wulkanizacja"
              ? 2
              : 1,
          status: "confirmed",
          services: [
            {
              id: quickBookService.id,
              name: quickBookService.name,
              durationMinutes: quickBookService.durationMinutes,
              price: avgPrice,
            },
          ],
          estimatedCost: avgPrice,
          notes: `Zgłoszenie przez Wirtualnego Doradcę Przemka. Opis klienta: "${lastUserMessage}"`,
          source: "przemek_ai",
        }),
      });

      if (res.ok) {
        setBookSuccess(true);
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: "assistant",
            content: `✅ **Gotowe, ${bookName}!** Wpisałem Cię bezpośrednio do terminarza Michała na usługę:\n**${quickBookService.name}**\n📅 Data: **${bookDate}** o godz. **${bookTime}**\n💰 Orientacyjna cena robocizny: **${quickBookService.priceFrom}–${quickBookService.priceTo} zł**\n🚗 Pojazd: **${bookVehicle || "Podany na miejscu"}**\n\nMichał widzi już Twoje zgłoszenie wraz z opisem usterki w swoim panelu warsztatowym!`,
            timestamp: "Teraz",
          },
        ]);
        setTimeout(() => {
          setQuickBookService(null);
          setBookSuccess(false);
        }, 1800);
      }
    } finally {
      setBookSubmitting(false);
    }
  };

  // Format simple markdown bold & newlines
  const renderFormattedText = (text: string) => {
    return text.split("\n").map((line, i) => {
      const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/g);
      return (
        <p key={i} className={`${line.trim() === "" ? "h-2" : "mb-1.5 leading-relaxed"}`}>
          {parts.map((part, j) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={j} className="font-bold text-[#181c24]">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            if (part.startsWith("*") && part.endsWith("*")) {
              return (
                <em key={j} className="text-[#945118] font-medium not-italic">
                  {part.slice(1, -1)}
                </em>
              );
            }
            return <span key={j}>{part}</span>;
          })}
        </p>
      );
    });
  };

  return (
    <>
      {/* Floating Launcher Button with Human Portrait Avatar of Przemek */}
      <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3">
        {!isOpen && (
          <button
            onClick={toggleChat}
            className="hidden sm:flex items-center gap-3 bg-white/95 hover:bg-white border border-[#e5dccb] text-[#181c24] pl-3 pr-4 py-2 rounded-full shadow-[0_15px_35px_rgba(24,28,36,0.14)] backdrop-blur-md transition-all group"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-medium text-gray-700 group-hover:text-[#b86c1c] transition-colors">
              Cześć! Tu <strong className="text-[#181c24] font-bold">Przemek</strong> – opisz usterkę, wycenię naprawę
            </span>
          </button>
        )}

        <button
          onClick={toggleChat}
          aria-label="Otwórz czat z doradcą serwisowym Przemkiem"
          className="relative flex items-center justify-center w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-full bg-gradient-to-br from-[#e6be74] to-[#b86c1c] p-1 shadow-[0_12px_35px_rgba(200,150,62,0.45)] hover:scale-105 active:scale-95 transition-all"
        >
          {isOpen ? (
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center text-[#181c24]">
              <X className="w-7 h-7 stroke-[2.5]" />
            </div>
          ) : (
            <img
              src="/marcin-avatar.jpg"
              alt="Doradca Serwisowy Przemek"
              className="w-full h-full rounded-full object-cover border-2 border-white"
            />
          )}
          {!isOpen && (
            <span className="absolute -bottom-0.5 -right-0.5 bg-emerald-500 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full border-2 border-white shadow">
              ONLINE
            </span>
          )}
        </button>
      </div>

      {/* Chat Window - Bright Luxury Style */}
      {isOpen && (
        <div className="fixed bottom-24 right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[445px] max-h-[82vh] flex flex-col bg-white border border-[#e5dccb] rounded-3xl shadow-[0_25px_75px_rgba(24,28,36,0.24)] overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          {/* Header with Human Avatar of Przemek */}
          <div className="bg-gradient-to-r from-[#faf8f5] via-[#f5efe4] to-[#faf1dd] border-b border-[#e5dccb] px-5 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3.5">
              <div className="relative shrink-0">
                <img
                  src="/marcin-avatar.jpg"
                  alt="Doradca Przemek"
                  className="w-13 h-13 w-[52px] h-[52px] rounded-full object-cover border-2 border-[#c8963e] shadow-md"
                />
                <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 border-2 border-white rounded-full"></span>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-black text-[#181c24] text-base">Doradca Serwisowy Przemek</h3>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#c8963e]/15 text-[#945118] border border-[#c8963e]/30">
                    Online
                  </span>
                </div>
                <p className="text-xs text-gray-600">
                  Auto Ciosek • Orientacyjna wycena, diagnoza usterki i rezerwacje
                </p>
              </div>
            </div>
            <button
              onClick={toggleChat}
              className="p-1.5 rounded-xl text-gray-500 hover:text-[#181c24] hover:bg-black/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[52vh] bg-[#faf8f5]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-end gap-2.5 ${
                  msg.role === "user" ? "flex-row-reverse" : "flex-row"
                }`}
              >
                {msg.role === "assistant" && (
                  <img
                    src="/marcin-avatar.jpg"
                    alt="Przemek"
                    className="w-8 h-8 rounded-full object-cover border border-[#c8963e] shrink-0 mb-4 shadow-sm"
                  />
                )}

                <div className={`flex flex-col max-w-[85%] ${msg.role === "user" ? "items-end" : "items-start"}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm ${
                      msg.role === "user"
                        ? "bg-gradient-to-r from-[#c8963e] to-[#b86c1c] text-white font-medium rounded-br-none shadow-md"
                        : "bg-white border border-[#e5dccb] text-gray-700 rounded-bl-none shadow-sm"
                    }`}
                  >
                    {msg.role === "assistant" ? renderFormattedText(msg.content) : msg.content}

                    {/* Recommended services cards from live pricelist */}
                    {msg.recommendedServices && msg.recommendedServices.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-gray-200 space-y-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-[#945118] flex items-center gap-1.5">
                          <Wrench className="w-3.5 h-3.5" />
                          Sugerowane usługi z cennika Michała:
                        </p>
                        {msg.recommendedServices.map((srv) => (
                          <div
                            key={srv.id}
                            className="bg-[#faf8f5] border border-[#e5dccb] hover:border-[#c8963e] rounded-xl p-2.5 transition-all"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-bold text-[#181c24]">{srv.name}</span>
                              <span className="text-xs font-black text-[#b86c1c] whitespace-nowrap">
                                {srv.priceFrom}–{srv.priceTo} zł
                              </span>
                            </div>
                            <div className="flex items-center justify-between mt-2">
                              <span className="text-[11px] text-gray-500">
                                Orientacyjna cena robocizny
                              </span>
                              <button
                                onClick={() => {
                                  if (onBookService) {
                                    onBookService(srv);
                                  } else {
                                    setQuickBookService(srv);
                                  }
                                }}
                                className="text-[11px] font-bold bg-[#c8963e] hover:bg-[#b86c1c] text-white px-2.5 py-1 rounded-lg flex items-center gap-1 transition-colors shadow-sm"
                              >
                                <Calendar className="w-3 h-3" />
                                Umów u Michała
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 mt-1 px-1">
                    {msg.role === "assistant" ? "Przemek • Doradca Auto Ciosek" : "Ty"} • {msg.timestamp}
                  </span>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2.5 bg-white border border-[#e5dccb] text-gray-600 rounded-2xl px-4 py-3 w-fit text-xs shadow-sm">
                <Sparkles className="w-4 h-4 text-[#c8963e] animate-spin" />
                <span>Przemek analizuje objawy i sprawdza cennik Michała...</span>
              </div>
            )}

            {/* Inline Quick Booking Box inside Chat */}
            {quickBookService && (
              <div className="bg-white border-2 border-[#c8963e] rounded-2xl p-4 shadow-xl animate-in fade-in duration-150">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#b86c1c] flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    Szybka rezerwacja w terminarzu Michała
                  </span>
                  <button
                    onClick={() => setQuickBookService(null)}
                    className="text-gray-400 hover:text-gray-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs font-bold text-[#181c24] mb-1">{quickBookService.name}</p>
                <p className="text-[11px] text-gray-500 mb-3">
                  Orientacyjna cena robocizny: {quickBookService.priceFrom}–{quickBookService.priceTo} zł
                </p>

                {bookSuccess ? (
                  <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 rounded-xl p-3 text-xs flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
                    <span>Zapisano w terminarzu Michała!</span>
                  </div>
                ) : (
                  <form onSubmit={handleQuickBookSubmit} className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        required
                        placeholder="Imię i nazwisko"
                        value={bookName}
                        onChange={(e) => setBookName(e.target.value)}
                        className="bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24] focus:border-[#c8963e] outline-none"
                      />
                      <input
                        type="tel"
                        required
                        placeholder="Telefon kontaktowy"
                        value={bookPhone}
                        onChange={(e) => setBookPhone(e.target.value)}
                        className="bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24] focus:border-[#c8963e] outline-none"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      placeholder="Auto (np. Audi A4 2.0 TDI / nr rej.)"
                      value={bookVehicle}
                      onChange={(e) => setBookVehicle(e.target.value)}
                      className="w-full bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24] focus:border-[#c8963e] outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        required
                        value={bookDate}
                        onChange={(e) => setBookDate(e.target.value)}
                        className="bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24] focus:border-[#c8963e] outline-none"
                      />
                      <select
                        required
                        value={bookTime}
                        onChange={(e) => setBookTime(e.target.value)}
                        className="bg-[#faf8f5] border border-gray-300 rounded-xl px-3 py-2 text-xs text-[#181c24] focus:border-[#c8963e] outline-none font-bold"
                      >
                        {chatAvailableSlots.filter((s) => s.available).length === 0 ? (
                          <option value="">Brak wolnych godzin</option>
                        ) : (
                          chatAvailableSlots.map((slot) => (
                            <option
                              key={slot.time}
                              value={slot.time}
                              disabled={!slot.available}
                            >
                              {slot.time}
                              {!slot.available ? ` (${slot.reason || "zajęte"})` : ""}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={bookSubmitting || !bookTime}
                      className="w-full bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] disabled:opacity-45 text-white font-bold text-xs py-2.5 rounded-xl transition-all shadow"
                    >
                      {bookSubmitting ? "Zapisywanie..." : "Potwierdź rezerwację w terminarzu"}
                    </button>
                  </form>
                )}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Symptoms Prompts */}
          <div className="bg-[#f3efe9] border-t border-[#e5dccb] px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1.5 px-1">
              Szybka diagnoza – kliknij objaw lub pytanie:
            </p>
            <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {QUICK_SYMPTOMS.map((symptom, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(symptom)}
                  className="shrink-0 text-[11px] bg-white hover:bg-[#faf1dd] hover:text-[#945118] hover:border-[#c8963e] text-gray-700 border border-[#e5dccb] px-2.5 py-1.5 rounded-xl transition-all font-medium shadow-sm"
                >
                  {symptom}
                </button>
              ))}
            </div>
          </div>

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white border-t border-[#e5dccb] flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Opisz usterkę dla Przemka (np. stuka z przodu)..."
              className="flex-1 bg-[#faf8f5] border border-gray-300 focus:border-[#c8963e] rounded-xl px-3.5 py-2.5 text-sm text-[#181c24] placeholder-gray-400 outline-none transition-colors"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="bg-gradient-to-r from-[#c8963e] to-[#b86c1c] hover:from-[#b86c1c] hover:to-[#945118] disabled:opacity-40 text-white p-2.5 rounded-xl font-bold transition-all shadow"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
