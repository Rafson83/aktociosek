import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface DiagnosticRule {
  keywords: string[];
  title: string;
  severity: "low" | "medium" | "high";
  probableCauses: string[];
  advice: string;
  serviceCategoryMatch: string[];
  serviceNameKeywords: string[];
}

const DIAGNOSTIC_KNOWLEDGE_BASE: DiagnosticRule[] = [
  {
    keywords: ["ściąga", "sciaga", "kierownic", "krzywo", "zbieżność", "zbieznosc", "geometri", "drze opony", "ścina opony", "scina opony", "myszkuje", "po krawężniku", "kraweznik"],
    title: "Podejrzenie rozregulowanej geometrii zawieszenia / zbieżności kół 3D",
    severity: "medium",
    probableCauses: [
      "Rozregulowana zbieżność kół przedniej lub tylnej osi (np. po wjechaniu w dziurę lub po wymianie elementów zawieszenia)",
      "Nierówne ciśnienie w oponach lub nierównomierne zużycie bieżnika",
      "Luz na tulei wahacza lub końcówce drążka kierowniczego",
    ],
    advice:
      "Michał zaleca zacząć od kontroli luzów zawieszenia na podnośniku oraz komputerowego pomiaru geometrii 3D. Dalsza jazda ze złą zbieżnością może w kilka tygodni zniszczyć komplet opon.",
    serviceCategoryMatch: ["Geometria Kół"],
    serviceNameKeywords: ["geometri", "zbieżności"],
  },
  {
    keywords: ["hamulc", "hamowan", "klock", "tarcz", "piszczy", "piszczą", "szura", "trze", "bicie przy hamowaniu", "pedał hamulca", "abs"],
    title: "Układ hamulcowy – zużycie klocków / tarcz lub bicie układu",
    severity: "high",
    probableCauses: [
      "Zużyte klocki hamulcowe (akustyczny czujnik zużycia lub tarcie metal o metal)",
      "Zwichrowane lub zużyte tarcze hamulcowe powodujące drgania kierownicy przy hamowaniu",
      "Zapieczone prowadnice zacisku hamulcowego lub stary płyn hamulcowy",
    ],
    advice:
      "Układ hamulcowy ma kluczowy wpływ na bezpieczeństwo. W Auto Ciosek Michał mierzy bicie piasty czujnikiem zegarowym przed montażem nowych tarcz, aby problem nie powrócił.",
    serviceCategoryMatch: ["Mechanika Pojazdowa"],
    serviceNameKeywords: ["klocków", "tarcz", "hamulc"],
  },
  {
    keywords: ["opon", "wulkanizacj", "koła", "kola", "felg", "wyważ", "wywaz", "drży", "wibracje", "bije kierownica", "przebit", "gwoźdź", "gwóźdź", "schodzi powietrze", "kapec", "kapeć", "tpms", "czujnik ciśnienia", "zimow", "letni"],
    title: "Serwis ogumienia / Wulkanizacja / Wyważanie kół",
    severity: "low",
    probableCauses: [
      "Niewyważone koła (wibracje szczególnie odczuwalne w przedziale 90–130 km/h)",
      "Przebicie bieżnika (gwóźdź/wkręt) lub nieszczelność zaworu / rantu felgi",
      "Błąd lub rozładowana bateria czujnika ciśnienia TPMS",
    ],
    advice:
      "Dysponujemy nowoczesną montażownicą oraz wyważarką dynamiczną (obsługujemy także alufelgi do 22 cali oraz opony RunFlat). Mamy również Hotel Opon na miejscu.",
    serviceCategoryMatch: ["Wulkanizacja"],
    serviceNameKeywords: ["opon", "kół", "TPMS", "przebiciu"],
  },
  {
    keywords: ["stuka", "puka", "dziur", "nierównośc", "zawieszeni", "wahacz", "amortyzator", "łącznik", "lacznik", "sworzeń", "sworzen", "sprężyn", "sprezyn", "skrzypi", "buja"],
    title: "Luz w układzie zawieszenia / układzie kierowniczym",
    severity: "medium",
    probableCauses: [
      "Wybity łącznik stabilizatora lub sworzeń wahacza (głuche stukanie na drobnych nierównościach)",
      "Zużyte tuleje metalowo-gumowe wahacza lub górne mocowanie amortyzatora",
      "Wyciek lub utrata tłumienia amortyzatora",
    ],
    advice:
      "Po wymianie elementów zawieszenia (szczególnie wahaczy lub drążków) Michał od razu wykonuje na miejscu ustawienie geometrii kół 3D, dzięki czemu robisz wszystko podczas jednej wizyty.",
    serviceCategoryMatch: ["Mechanika Pojazdowa", "Geometria Kół"],
    serviceNameKeywords: ["zawieszenia", "zbieżności"],
  },
  {
    keywords: ["rozrząd", "rozrzad", "pasek", "pompa wody", "łańcuch", "lancuch"],
    title: "Wymiana napędu rozrządu i układu chłodzenia",
    severity: "high",
    probableCauses: [
      "Upływ interwału kilometrowego lub czasowego (zwykle co 90–150 tys. km lub 5 lat)",
      "Hałas z okolic osłony rozrządu lub wyciek z pompy cieczy chłodzącej",
    ],
    advice:
      "Zerwanie paska rozrządu prowadzi do kosztownej kolizji zaworów z tłokami. Michał montuje wyłącznie kompletne zestawy klasy OE (INA, Continental, Gates) z nową pompą wody i płynem.",
    serviceCategoryMatch: ["Mechanika Pojazdowa"],
    serviceNameKeywords: ["rozrządu"],
  },
  {
    keywords: ["sprzęgł", "sprzegl", "dwumas", "bieg", "ślizga", "slizga", "szarpie przy ruszaniu", "pedał sprzęgła"],
    title: "Układ przeniesienia napędu – sprzęgło / koło dwumasowe",
    severity: "high",
    probableCauses: [
      "Zużyta tarcza sprzęgła (obroty rosną, a auto słabo przyspiesza na wyższych biegach)",
      "Uszkodzone koło dwumasowe (metaliczne stuki na biegu jałowym, drgania budy i szarpanie przy gaszeniu silnika)",
      "Zużyty wysprzęglik hydrauliczny / łożysko oporowe",
    ],
    advice:
      "Wymiana sprzęgła wymaga demontażu skrzyni biegów oraz często przednich sanek – po takim zabiegu w Auto Ciosek zawsze weryfikujemy też zbieżność przedniej osi.",
    serviceCategoryMatch: ["Mechanika Pojazdowa"],
    serviceNameKeywords: ["sprzęgła", "dwumasowego"],
  },
  {
    keywords: ["olej", "filtr", "serwis", "przegląd", "przeglad", "inspekcj"],
    title: "Serwis olejowo-filtrowy i przegląd okresowy",
    severity: "low",
    probableCauses: [
      "Interwał serwisowy (zalecana wymiana co 10 000 – 15 000 km lub raz w roku)",
      "Zapalona kontrolka inspekcji olejowej",
    ],
    advice:
      "Podczas każdego serwisu olejowego Michał bezpłatnie kontroluje stan klocków, zawieszenia oraz szczelność podwozia.",
    serviceCategoryMatch: ["Mechanika Pojazdowa"],
    serviceNameKeywords: ["oleju", "Przegląd"],
  },
  {
    keywords: ["check engine", "kontrolk", "błąd", "blad", "komputer", "diagnostyk", "gaśnie", "gasnie", "brak mocy", "tryb awaryjny", "dpf", "egr", "szarpie silnik", "nierówno pracuje"],
    title: "Diagnostyka komputerowa silnika i elektroniki",
    severity: "medium",
    probableCauses: [
      "Błąd w sterowniku silnika ECU (np. układ doładowania, czujnik ciśnienia, zawór EGR, sonda lambda, układ zapłonowy)",
      "Usterka czujnika ABS / ESP lub elektroniki pokładowej",
    ],
    advice:
      "Zamiast wymieniać części 'w ciemno', zapraszamy na pełną diagnostykę komputerową z analizą parametrów rzeczywistych (Live Data) podczas pracy silnika.",
    serviceCategoryMatch: ["Mechanika Pojazdowa"],
    serviceNameKeywords: ["Diagnostyka"],
  },
];

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { message, history } = body;
    const userText = String(message || "").trim();
    const lower = userText.toLowerCase();

    const db = getDb();
    const services = db.prepare("SELECT * FROM services ORDER BY category, id ASC").all() as any[];
    const settingsRows = db.prepare("SELECT key, value FROM settings").all() as { key: string; value: string }[];
    const settings: Record<string, string> = {};
    for (const r of settingsRows) {
      settings[r.key] = r.value;
    }

    // Matching diagnostic rules
    const matchedRules = DIAGNOSTIC_KNOWLEDGE_BASE.filter((rule) =>
      rule.keywords.some((kw) => lower.includes(kw))
    );

    // Find matching services from live editable pricelist
    let recommendedServices: any[] = [];
    if (matchedRules.length > 0) {
      const nameKws = matchedRules.flatMap((r) => r.serviceNameKeywords.map((k) => k.toLowerCase()));
      recommendedServices = services.filter((s) =>
        nameKws.some((kw) => s.name.toLowerCase().includes(kw) || s.description.toLowerCase().includes(kw))
      );
    }

    // Also direct keyword match against service names
    if (recommendedServices.length === 0) {
      const words = lower.split(/\s+/).filter((w) => w.length >= 4);
      recommendedServices = services.filter((s) =>
        words.some(
          (w) =>
            s.name.toLowerCase().includes(w) ||
            s.category.toLowerCase().includes(w) ||
            s.description.toLowerCase().includes(w)
        )
      );
    }

    // Check if Gemini API Key is configured in backend settings or environment
    const apiKey = settings.geminiApiKey || process.env.GEMINI_API_KEY || "";
    if (apiKey && apiKey.trim().length > 15) {
      try {
        const pricelistContext = services
          .map(
            (s) =>
              `- [${s.category}] ${s.name}: orientacyjna cena ${s.priceFrom}-${s.priceTo} zł`
          )
          .join("\n");

        const systemInstruction = `Jesteś Przemkiem – wirtualnym doradcą serwisowym i diagnostą w warsztacie samochodowym "Auto Ciosek" prowadzonym przez Michała Cioska.
Specjalizacje Michała: Mechanika Pojazdowa, Wulkanizacja, Geometria Kół 3D.
Dane warsztatu:
Adres: ${settings.address}
Telefon: ${settings.phone}
Godziny otwarcia: ${settings.hoursWeekdays}, ${settings.hoursSaturday}

Aktualny cennik usług (zawsze opieraj wyceny robocizny na tych stawkach!):
${pricelistContext}

Twoje zadania:
1. Odpowiadaj po polsku, konkretnie, uprzejmie i profesjonalnie jak doświadczony doradca serwisowy.
2. Gdy klient opisuje objawy usterki, wykonaj krótką analizę przyczyn (wypunktuj 2-3 prawdopodobne przyczyny), oceń pilność (czy można jechać, czy pilne) i podaj orientacyjną cenę robocizny na podstawie cennika Michała. NIE podawaj czasu trwania naprawy w minutach ani godzinach.
3. Zachęć do kliknięcia przycisku "Umów u Michała" poniżej wiadomości, aby zarezerwować termin w terminarzu.`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey.trim()}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              system_instruction: { parts: [{ text: systemInstruction }] },
              contents: [
                ...(Array.isArray(history)
                  ? history.slice(-6).map((h: any) => ({
                      role: h.role === "assistant" ? "model" : "user",
                      parts: [{ text: String(h.content || "") }],
                    }))
                  : []),
                { role: "user", parts: [{ text: userText }] },
              ],
            }),
          }
        );

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (aiText) {
            return NextResponse.json({
              reply: aiText,
              diagnosis: matchedRules[0] || null,
              recommendedServices: recommendedServices.slice(0, 3),
              mode: "gemini_ai",
            });
          }
        }
      } catch {
        // Fallback to local diagnostic engine smoothly
      }
    }

    // Intelligent Local Diagnostic & Pricing Engine (connected live to SQLite pricelist)
    let reply = "";

    // Check if asking about contact / hours / address
    if (
      lower.includes("gdzie") ||
      lower.includes("adres") ||
      lower.includes("dojazd") ||
      lower.includes("godzin") ||
      lower.includes("otwart") ||
      lower.includes("telefon") ||
      lower.includes("kontakt")
    ) {
      reply = `Warsztat **Auto Ciosek (Michał Ciosek)** znajduje się pod adresem:\n📍 **${settings.address}**\n📞 Telefon bezpośredni do Michała: **${settings.phone}**\n🕒 Godziny pracy: **${settings.hoursWeekdays}** oraz **${settings.hoursSaturday}**.\n\nMożesz zadzwonić lub od razu zarezerwować okienko czasowe tutaj na czacie!`;
    } else if (
      lower.includes("cennik") ||
      lower.includes("ile kosztuje") ||
      lower.includes("cena") ||
      lower.includes("ceny") ||
      lower.includes("wycen")
    ) {
      if (recommendedServices.length > 0) {
        const listStr = recommendedServices
          .slice(0, 4)
          .map(
            (s) =>
              `• **${s.name}** — orientacyjna cena: **${s.priceFrom}–${s.priceTo} zł**`
          )
          .join("\n");

        reply = `Sprawdziłem w aktualnym cenniku Michała. Oto orientacyjna wycena dla Twojego zapytania:\n\n${listStr}\n\n${
          matchedRules.length > 0
            ? `💡 **Analiza techniczna (${matchedRules[0].title}):**\n${matchedRules[0].advice}`
            : "Dokładny koszt części dobieramy po numerze VIN przed rozpoczęciem pracy."
        }\n\nKliknij wybraną usługę poniżej, aby od razu zaklepać termin w kalendarzu Michała!`;
      } else {
        const topMech = services.filter((s) => s.category === "Mechanika Pojazdowa").slice(0, 2);
        const topWulk = services.filter((s) => s.category === "Wulkanizacja").slice(0, 2);
        const topGeo = services.filter((s) => s.category === "Geometria Kół").slice(0, 2);
        const sample = [...topMech, ...topWulk, ...topGeo];
        recommendedServices = sample;

        reply = `W **Auto Ciosek** Michał specjalizuje się w 3 głównych działach. Oto najpopularniejsze pozycje z aktualnego cennika (orientacyjna cena robocizny):\n\n${sample
          .map((s) => `• **[${s.category}] ${s.name}**: **${s.priceFrom}–${s.priceTo} zł**`)
          .join("\n")}\n\nNapisz mi dokładnie, co trzeba zrobić lub jakie objawy ma Twoje auto, a przygotuję dokładniejszy kosztorys!`;
      }
    } else if (matchedRules.length > 0) {
      const rule = matchedRules[0];
      const severityBadge =
        rule.severity === "high"
          ? "🔴 **Pilność: WYSOKA (bezpieczeństwo / ryzyko poważnej awarii)**"
          : rule.severity === "medium"
          ? "🟠 **Pilność: ŚREDNIA (warto sprawdzić w najbliższych dniach)**"
          : "🟢 **Pilność: STANDARDOWA (serwis eksploatacyjny)**";

      const causesList = rule.probableCauses.map((c) => `• ${c}`).join("\n");
      const servicesStr =
        recommendedServices.length > 0
          ? recommendedServices
              .slice(0, 3)
              .map(
                (s) =>
                  `• **${s.name}**: orientacyjnie **${s.priceFrom}–${s.priceTo} zł**`
              )
              .join("\n")
          : "• Weryfikacja na stanowisku serwisowym: orientacyjnie **100–150 zł**";

      reply = `🔍 **Wstępna diagnoza Przemka: ${rule.title}**\n${severityBadge}\n\n**Najbardziej prawdopodobne przyczyny po Twoim opisie:**\n${causesList}\n\n👨‍🔧 **Rekomendacja Michała Cioska:**\n${rule.advice}\n\n💰 **Orientacyjna wycena robocizny:**\n${servicesStr}\n\nMożesz kliknąć przycisk poniżej, aby od razu zapisać się do terminarza Michała na wybraną usługę!`;
    } else {
      recommendedServices = services.filter((s) => s.popular === 1).slice(0, 3);
      reply = `Dziękuję za wiadomość! Jako wirtualny asystent **Przemek** w warsztacie **Auto Ciosek** mogę pomóc Ci w:\n\n1. **Diagnozie usterki po objawach** – napisz np. *"auto ściąga w prawo"*, *"stuka z przodu na dziurach"*, *"piszczy przy hamowaniu"* lub *"drży kierownica przy 120 km/h"*.\n2. **Wstępnej wycenie usługi** – np. *"ile kosztuje wymiana opon 17 cali"*, *"cena geometrii 3D"*, *"wymiana rozrządu"*.\n3. **Szybkiej rezerwacji terminu** – wybierz usługę poniżej, a od razu wpiszę Cię w terminarz Michała!`;
    }

    return NextResponse.json({
      reply,
      diagnosis: matchedRules[0] || null,
      recommendedServices: recommendedServices.slice(0, 3),
      mode: "smart_engine",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
