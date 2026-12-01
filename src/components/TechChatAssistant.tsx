"use client";

import React, { useState, useRef, useEffect } from "react";
import { scanOdometerImageInBrowser } from "@/lib/odometerOcr";
import {
  Terminal,
  X,
  Send,
  Mic,
  MicOff,
  Camera,
  Sparkles,
  CheckCircle2,
  Car,
  Gauge,
  Wrench,
  Clock,
  Lock,
  Image as ImageIcon,
} from "lucide-react";

interface VehicleOption {
  id: number;
  clientId: number;
  make: string;
  model: string;
  plate: string;
  mileage: number;
}

interface TechChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  imagePreview?: string;
  pendingOdometer?: {
    vehicleId: number | null;
    suggestedMileage: number;
    croppedPreviewUrl?: string;
    candidates?: { value: number; confidence: number; source: string }[];
  };
}

interface TechChatAssistantProps {
  selectedDate: string;
  vehicles: VehicleOption[];
  isOpen?: boolean;
  onToggle?: (open: boolean) => void;
  onDataChanged: (hint?: { focusDate?: string; focusClientId?: number }) => void;
  embedded?: boolean;
  userName?: string;
}

const QUICK_TECH_COMMANDS = [
  "Zablokuj dzisiaj od 12:00 do 14:00 na stanowisku 1 – przerwa techniczna",
  "Wydłuż wizytę Kowalskiego o 30 minut",
  "Dodaj do karty naprawy Audi A4 część: Filtr oleju Mann 65 zł",
  "Dopisz zalecenie do karty BMW: kontrola klocków za 10000 km",
  "Pokaż plan dnia",
];

export default function TechChatAssistant({
  selectedDate,
  vehicles,
  isOpen = false,
  onToggle = () => {},
  onDataChanged,
  embedded = false,
  userName = "Michał",
}: TechChatAssistantProps) {
  const [messages, setMessages] = useState<TechChatMessage[]>([
    {
      id: "tech-welcome",
      role: "assistant",
      content:
        "Cześć Michał! Jestem Twoim **Tech Chatem Warsztatowym**.\n\nW jednym miejscu możesz:\n• **Blokować godziny** i zmieniać okna umawiania w kalendarzu\n• **Wydłużać lub skracać czas naprawy** (np. *„Wydłuż wizytę Kowalskiego o 45 min”*)\n• **Słownie edytować karty napraw** (dodawać części, robociznę, diagnozę – także głosowo przez mikrofon 🎙️)\n• **Aktualizować przebieg ze zdjęcia licznika** – kliknij ikonę aparatu 📸!",
      timestamp: "Teraz",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState("Przetwarzam polecenie...");
  const [activeVehicleId, setActiveVehicleId] = useState<string>("");
  const [attachedImage, setAttachedImage] = useState<{
    dataUrl: string;
    mimeType: string;
    name: string;
  } | null>(null);

  // Voice Recognition state (Web Speech API pl-PL)
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Inline odometer confirmation form state (per message)
  const [confirmMileageVal, setConfirmMileageVal] = useState<string>("");
  const [confirmVehicleVal, setConfirmVehicleVal] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const startOrStopVoice = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          role: "assistant",
          content:
            "Twoja przeglądarka nie wspiera rozpoznawania mowy (Web Speech API). Użyj Chrome / Edge / Safari lub wpisz polecenie z klawiatury.",
          timestamp: "Teraz",
        },
      ]);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "pl-PL";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onerror = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const handleImageSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setAttachedImage({
        dataUrl: String(reader.result || ""),
        mimeType: file.type || "image/jpeg",
        name: file.name,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const sendTechMessage = async (customText?: string) => {
    const textToSend = (customText ?? input).trim();
    const imgToSend = customText ? null : attachedImage;

    if (!textToSend && !imgToSend) return;
    if (loading) return;

    const userMsg: TechChatMessage = {
      id: String(Date.now()),
      role: "user",
      content: textToSend || `📸 Przesłano zdjęcie licznika (${imgToSend?.name || "licznik.jpg"})`,
      timestamp: new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }),
      imagePreview: imgToSend?.dataUrl,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customText) {
      setInput("");
      setAttachedImage(null);
    }
    setLoading(true);
    setLoadingLabel(
      imgToSend
        ? "Skanuję okienko licznika LCD (detektor ekranu + 7-segmentowy OCR)..."
        : "Przetwarzam polecenie warsztatowe..."
    );

    try {
      let ocrPayload: {
        ocrMileage?: number | null;
        ocrConfidence?: number;
        ocrMethod?: string;
        ocrCandidates?: { value: number; confidence: number; source: string }[];
        croppedPreviewUrl?: string;
      } = {};

      if (imgToSend?.dataUrl) {
        try {
          const activeVeh = vehicles.find((v) => String(v.id) === activeVehicleId);
          const scanResult = await scanOdometerImageInBrowser(
            imgToSend.dataUrl,
            undefined,
            activeVeh?.mileage
          );
          ocrPayload = {
            ocrMileage: scanResult.mileage,
            ocrConfidence: scanResult.confidence,
            ocrMethod: scanResult.method,
            ocrCandidates: scanResult.candidates,
            croppedPreviewUrl: scanResult.croppedPreviewUrl,
          };
        } catch {
          // Proceed cleanly to server-side Vision or manual verification
        }
      }

      const res = await fetch("/api/tech-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          imageBase64: imgToSend?.dataUrl || "",
          imageMimeType: imgToSend?.mimeType || "image/jpeg",
          selectedDate,
          selectedVehicleId: activeVehicleId ? Number(activeVehicleId) : undefined,
          ...ocrPayload,
        }),
      });
      const data = await res.json();

      if (data.pendingOdometer) {
        setConfirmMileageVal(String(data.pendingOdometer.suggestedMileage || ""));
        setConfirmVehicleVal(
          String(data.pendingOdometer.vehicleId || activeVehicleId || vehicles[0]?.id || "")
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: "assistant",
          content: data.reply || "Gotowe.",
          timestamp: new Date().toLocaleTimeString("pl-PL", { hour: "2-digit", minute: "2-digit" }),
          pendingOdometer: data.pendingOdometer,
        },
      ]);

      if (data.dataChanged) {
        onDataChanged({
          focusDate: data.focusDate,
          focusClientId: data.focusClientId,
        });
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now() + 1),
          role: "assistant",
          content: "Wystąpił błąd połączenia z serwerem Tech Chata.",
          timestamp: "Teraz",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmOdometer = async (msgId: string) => {
    const km = Number(confirmMileageVal);
    const vId = Number(confirmVehicleVal);
    if (!km || !vId) return;
    setLoading(true);

    try {
      const res = await fetch("/api/tech-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmOdometerMileage: km,
          selectedVehicleId: vId,
          selectedDate,
        }),
      });
      const data = await res.json();

      // Clear pendingOdometer box from that message
      setMessages((prev) =>
        prev
          .map((m) => (m.id === msgId ? { ...m, pendingOdometer: undefined } : m))
          .concat({
            id: String(Date.now()),
            role: "assistant",
            content: data.reply || "Zapisano nowy stan licznika!",
            timestamp: new Date().toLocaleTimeString("pl-PL", {
              hour: "2-digit",
              minute: "2-digit",
            }),
          })
      );

      if (data.dataChanged) {
        onDataChanged();
      }
    } finally {
      setLoading(false);
    }
  };

  const renderFormatted = (text: string) => {
    return text.split("\n").map((line, i) => {
      const parts = line.split(/(\*\*.*?\*\*|\*.*?\*)/g);
      return (
        <p key={i} className={`${line.trim() === "" ? "h-1.5" : "mb-1 leading-relaxed"}`}>
          {parts.map((part, j) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={j} className="text-white font-bold">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            if (part.startsWith("*") && part.endsWith("*")) {
              return (
                <em key={j} className="text-brand-300 not-italic">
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

  const chatPanel = (
    <div
      className={
        embedded
          ? "w-full h-[74vh] min-h-[560px] flex flex-col bg-dark-900 border border-brand-500/30 rounded-3xl shadow-2xl overflow-hidden no-print"
          : "fixed bottom-24 right-3 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[470px] max-h-[82vh] flex flex-col bg-dark-900 border border-brand-500/40 rounded-3xl shadow-[0_25px_75px_rgba(0,0,0,0.9)] overflow-hidden no-print"
      }
    >
      {/* Header */}
      <div className="bg-gradient-to-r from-dark-800 via-dark-800 to-brand-900/30 border-b border-white/10 px-5 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-500 text-dark-950 flex items-center justify-center shadow-lg">
            <Terminal className="w-5 h-5 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-black text-white text-sm sm:text-base">
                Asystent Warsztatowy (Tech Chat)
              </h3>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-brand-500/20 text-brand-400 border border-brand-500/30">
                Głos + Licznik 📸
              </span>
            </div>
            <p className="text-[11px] text-gray-400">
              Edycja kalendarza, blokady godzin, karty napraw i skaner przebiegów LCD
            </p>
          </div>
        </div>
        {!embedded && (
          <button
            onClick={() => onToggle(false)}
            className="p-1.5 rounded-xl text-gray-400 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Active Vehicle Context Bar */}
      <div className="bg-dark-950 border-b border-white/10 px-4 py-2.5 flex items-center gap-2">
        <Car className="w-4 h-4 text-brand-400 shrink-0" />
        <select
          value={activeVehicleId}
          onChange={(e) => setActiveVehicleId(e.target.value)}
          className="flex-1 bg-dark-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-gray-200 outline-none focus:border-brand-500"
        >
          <option value="">Auto na stanowisku: (wykryj automatycznie z polecenia)</option>
          {vehicles.map((v) => (
            <option key={v.id} value={v.id}>
              {v.make} {v.model} ({v.plate}) • {v.mileage.toLocaleString("pl-PL")} km
            </option>
          ))}
        </select>
      </div>

      {/* Messages */}
      <div
        className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-dark-950/70 ${
          embedded ? "" : "max-h-[48vh]"
        }`}
      >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs sm:text-sm ${
                    msg.role === "user"
                      ? "bg-brand-500 text-dark-950 font-semibold rounded-br-none"
                      : "bg-dark-800 border border-white/10 text-gray-200 rounded-bl-none"
                  }`}
                >
                  {msg.imagePreview && (
                    <div className="mb-2 rounded-xl overflow-hidden border border-black/20">
                      <img
                        src={msg.imagePreview}
                        alt="Zdjęcie licznika"
                        className="max-h-40 w-full object-cover"
                      />
                    </div>
                  )}

                  {msg.role === "assistant" ? renderFormatted(msg.content) : msg.content}

                  {/* Interactive Odometer Confirmation Card with Zoomed LCD Crop */}
                  {msg.pendingOdometer && (
                    <div className="mt-3 pt-3 border-t border-white/15 space-y-2.5">
                      {msg.pendingOdometer.croppedPreviewUrl && (
                        <div className="bg-dark-950 p-2 rounded-xl border border-brand-500/30">
                          <span className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                            Wykryty wycinek wyświetlacza licznika:
                          </span>
                          <img
                            src={msg.pendingOdometer.croppedPreviewUrl}
                            alt="Powiększony wycinek licznika"
                            className="h-14 w-auto mx-auto rounded-lg border border-white/10"
                          />
                        </div>
                      )}

                      {msg.pendingOdometer.candidates &&
                        msg.pendingOdometer.candidates.length > 1 && (
                          <div>
                            <span className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                              Inne odczyty z obrazu (kliknij, aby wybrać):
                            </span>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.pendingOdometer.candidates.map((cand, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setConfirmMileageVal(String(cand.value))}
                                  className={`text-[11px] px-2.5 py-1 rounded-lg border font-bold transition-all ${
                                    confirmMileageVal === String(cand.value)
                                      ? "bg-brand-500 text-dark-950 border-brand-400"
                                      : "bg-dark-950 text-gray-300 border-white/15 hover:border-brand-500/40"
                                  }`}
                                >
                                  {cand.value.toLocaleString("pl-PL")} km
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      <div>
                        <label className="block text-[10px] font-bold uppercase text-brand-400 mb-1">
                          Wybierz pojazd z bazy:
                        </label>
                        <select
                          value={confirmVehicleVal}
                          onChange={(e) => setConfirmVehicleVal(e.target.value)}
                          className="w-full bg-dark-950 border border-white/15 rounded-xl px-2.5 py-2 text-xs text-white"
                        >
                          {vehicles.map((v) => (
                            <option key={v.id} value={v.id}>
                              {v.make} {v.model} ({v.plate}) – było {v.mileage.toLocaleString("pl-PL")} km
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-brand-400 mb-1">
                          Odczytany stan licznika (km):
                        </label>
                        <div className="flex gap-2">
                          <input
                            type="number"
                            value={confirmMileageVal}
                            onChange={(e) => setConfirmMileageVal(e.target.value)}
                            className="flex-1 bg-dark-950 border border-brand-500/50 rounded-xl px-3 py-2 text-sm font-black text-brand-400 outline-none"
                            placeholder="np. 264659"
                          />
                          <button
                            type="button"
                            onClick={() => handleConfirmOdometer(msg.id)}
                            className="bg-emerald-500 hover:bg-emerald-400 text-dark-950 font-black text-xs px-4 py-2 rounded-xl flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Zapisz</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <span className="text-[10px] text-gray-500 mt-1 px-1">
                  {msg.role === "assistant" ? "Asystent Warsztatowy" : userName} • {msg.timestamp}
                </span>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 bg-dark-800 border border-white/10 text-gray-300 rounded-2xl px-4 py-2.5 w-fit text-xs">
                <Sparkles className="w-4 h-4 text-brand-400 animate-spin" />
                <span>{loadingLabel}</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Commands Strip */}
          <div className="bg-dark-900 border-t border-white/5 px-3 py-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {QUICK_TECH_COMMANDS.map((cmd, idx) => (
                <button
                  key={idx}
                  onClick={() => sendTechMessage(cmd)}
                  className="shrink-0 text-[11px] bg-dark-800 hover:bg-brand-500/20 hover:text-brand-300 hover:border-brand-500/40 text-gray-300 border border-white/10 px-2.5 py-1.5 rounded-xl transition-all"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          {/* Attached Odometer Image Preview Bar */}
          {attachedImage && (
            <div className="bg-dark-800 border-t border-brand-500/30 px-3.5 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <img
                  src={attachedImage.dataUrl}
                  alt="Podgląd licznika"
                  className="w-10 h-10 rounded-lg object-cover border border-brand-500/40"
                />
                <div className="text-xs">
                  <span className="text-brand-400 font-bold block">📸 Zdjęcie licznika gotowe</span>
                  <span className="text-[11px] text-gray-400 truncate max-w-[240px] block">
                    {attachedImage.name}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setAttachedImage(null)}
                className="text-gray-400 hover:text-red-400 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Input Bar with Voice Microphone & Odometer Camera Upload */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendTechMessage();
            }}
            className="p-3 bg-dark-800 border-t border-white/10 flex items-center gap-2"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleImageSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 rounded-xl bg-dark-950 hover:bg-brand-500/20 border border-white/15 hover:border-brand-500/50 text-brand-400 transition-all"
              title="Zrób lub wgraj zdjęcie licznika, aby zaktualizować przebieg"
            >
              <Camera className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={startOrStopVoice}
              className={`p-2.5 rounded-xl border transition-all ${
                isListening
                  ? "bg-red-500 text-white border-red-400 animate-pulse"
                  : "bg-dark-950 hover:bg-brand-500/20 border-white/15 hover:border-brand-500/50 text-gray-300 hover:text-brand-400"
              }`}
              title={isListening ? "Zatrzymaj dyktowanie głosowe" : "Dyktuj polecenie głosowo (pl-PL)"}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isListening
                  ? "Słucham... dyktuj polecenie po polsku"
                  : "Wpisz/podyktuj polecenie lub wrzuć zdjęcie licznika..."
              }
              className="flex-1 bg-dark-950 border border-white/15 focus:border-brand-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 outline-none"
            />

        <button
          type="submit"
          disabled={(!input.trim() && !attachedImage) || loading}
          className="bg-brand-500 hover:bg-brand-400 disabled:opacity-40 text-dark-950 p-2.5 rounded-xl font-bold transition-all"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );

  if (embedded) {
    return chatPanel;
  }

  return (
    <>
      {/* Floating Tech Chat Launcher on Admin Panel */}
      <div className="fixed bottom-5 right-5 z-40 no-print flex items-center gap-3">
        {!isOpen && (
          <button
            onClick={() => onToggle(true)}
            className="hidden sm:flex items-center gap-2.5 bg-dark-900/95 hover:bg-dark-800 border border-brand-500/50 text-white px-4 py-2.5 rounded-2xl shadow-2xl backdrop-blur-md transition-all group"
          >
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-500"></span>
            </span>
            <span className="text-xs font-bold text-gray-200 group-hover:text-brand-400">
              Asystent Warsztatowy • Kalendarz, Karty & Skaner Licznika 📸
            </span>
          </button>
        )}

        <button
          onClick={() => onToggle(!isOpen)}
          aria-label="Otwórz Asystenta Warsztatowego"
          className="relative flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-dark-950 shadow-[0_0_30px_rgba(245,158,11,0.45)] hover:scale-105 active:scale-95 transition-all"
        >
          {isOpen ? (
            <X className="w-7 h-7 stroke-[2.5]" />
          ) : (
            <Terminal className="w-7 h-7 stroke-[2.3]" />
          )}
          {!isOpen && (
            <span className="absolute -top-1.5 -right-1.5 bg-emerald-500 text-dark-950 text-[9px] font-black px-1.5 py-0.5 rounded-full border-2 border-dark-950">
              TECH
            </span>
          )}
        </button>
      </div>

      {isOpen && chatPanel}
    </>
  );
}
