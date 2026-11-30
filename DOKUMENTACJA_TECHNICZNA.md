# Dokumentacja Techniczna Projektu: Auto Ciosek – Michał Ciosek

Kompleksowy system webowy oraz aplikacja mobilna PWA dla warsztatu samochodowego **Auto Ciosek (Michał Ciosek)** specjalizującego się w **Mechanice Pojazdowej**, **Wulkanizacji** oraz **Geometrii Kół 3D**.

---

## 1. Architektura i Stos Technologiczny (Tech Stack)

| Warstwa | Technologia | Opis |
| :--- | :--- | :--- |
| **Framework Full-Stack** | **Next.js 14 (App Router)** | Renderowanie hybrydowe (SSR/CSR) oraz wbudowane punkty końcowe REST API (`src/app/api/*`). |
| **Język programowania** | **TypeScript 5.6** | Statyczne typowanie struktur danych (pojazdy, kosztorysy, wizyty, książka serwisowa). |
| **Warstwa UI & Stylizacja** | **React 18 + Tailwind CSS 3.4** | Responsywny interfejs w jasnej estetyce (*Pearl & Champagne Gold* na froncie, ciemny motyw warsztatowy na zapleczu) z wysuwanym z prawej strony menu mobilnym (drawer) i ikonami `lucide-react`. |
| **Baza Danych** | **SQLite (`node:sqlite` – WAL Mode)** | Wbudowany natywny silnik SQLite w Node.js (tryb `WAL` oraz `foreign_keys = ON`). Plik bazy znajduje się w `data/autociosek.sqlite`. |
| **Aplikacja Mobilna (PWA)** | **Web App Manifest + Service Worker** | Pełna obsługa instalacji na ekranie głównym smartfona (Android / iOS) oraz pamięci podręcznej offline (`public/manifest.json`, `public/sw.js`). |
| **Wirtualny Doradca AI** | **Silnik Hybrydowy (Regułowy + Gemini 2.5 Flash)** | Działa natychmiastowo w oparciu o bazę wiedzy diagnostycznej i żywy cennik SQLite, z opcją podpięcia klucza **Google Gemini API** w ustawieniach zaplecza. |

---

## 2. Struktura Katalogów i Plików Projektu

```text
autociosek/
├── data/
│   └── autociosek.sqlite             # Plik bazy danych SQLite (tworzony i seedowany automatycznie)
├── public/
│   ├── hero-mechanic-model.jpg       # Zdjęcie specjalistki serwisu w sekcji Hero
│   ├── marcin-avatar.jpg             # Realistyczny awatar wirtualnego doradcy Przemka
│   ├── icon-192.svg / icon-512.svg   # Ikony aplikacji mobilnej PWA
│   ├── manifest.json                 # Konfiguracja PWA (standalone, theme_color)
│   └── sw.js                         # Service Worker obsługujący cache PWA
├── src/
│   ├── lib/
│   │   └── db.ts                     # Połączenie SQLite, migracje schematu i dane początkowe (seed)
│   ├── components/
│   │   ├── MarcinAssistant.tsx       # Pływający widżet czatu Wirtualnego Doradcy Przemka + szybka rezerwacja
│   │   └── PrivacyAndCookies.tsx     # Baner zgód Cookies oraz modal Polityki Prywatności (RODO) i Cookies
│   └── app/
│       ├── globals.css               # Style globalne, konfiguracja druku (@media print) dla kart napraw
│       ├── layout.tsx                # Główny układ aplikacji, metadane SEO i tagi PWA
│       ├── page.tsx                  # Strona główna dla klientów (Hero, Specjalizacje, Cennik, Rezerwacja)
│       ├── konto/
│       │   └── page.tsx              # Strefa Klienta (Logowanie, Rejestracja, Garaż, VIN, Olej, Rozrząd)
│       ├── zaplecze/
│       │   └── page.tsx              # Panel Administracyjny Michała (PIN, Terminarz, Klienci, Mailing, Cennik)
│       └── api/
│           ├── auth/route.ts         # Autoryzacja klientów (telefon/e-mail + hasło) oraz PIN administratora
│           ├── chat/route.ts         # Endpoint diagnostyczny i wyceniający Wirtualnego Doradcy Przemka
│           ├── services/route.ts     # CRUD edytowalnego cennika usług i czasów trwania
│           ├── appointments/route.ts # CRUD terminarza wizyt i kalkulatora przepływu pracy na stanowiskach
│           ├── clients/route.ts      # CRUD klientów oraz pojazdów (z książką serwisową: VIN, olej, rozrząd)
│           ├── repairs/route.ts      # CRUD historii napraw i szczegółowych kosztorysów (części + robocizna)
│           ├── mailing/route.ts      # Wysyłka i logowanie kampanii przypomnień serwisowych e-mail
│           └── settings/route.ts     # Odczyt i zapis ustawień warsztatu, PIN-u oraz klucza Gemini API
├── DOKUMENTACJA_TECHNICZNA.md        # Pełna dokumentacja techniczna systemu
├── next.config.mjs                   # Konfiguracja Next.js z obsługą natywnego modułu node:sqlite
├── tailwind.config.js                # Konfiguracja palety kolorów i typografii Tailwind CSS
└── package.json                      # Skrypty uruchomieniowe i zależności projektu
```

---

## 3. Schemat Bazy Danych SQLite (`src/lib/db.ts`)

Baza danych inicjalizuje się automatycznie przy pierwszym uruchomieniu i wykonuje bezpieczne migracje kolumn (`ensureColumn`).

### 3.1. Tabela `services` (Edytowalny Cennik Usług)
Przechowuje ofertę warsztatu w podziale na 3 działy (*Mechanika Pojazdowa*, *Wulkanizacja*, *Geometria Kół*).
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `category` (`TEXT`) – nazwa kategorii
- `name` (`TEXT`) – nazwa usługi
- `description` (`TEXT`) – szczegółowy opis zakresu prac
- `priceFrom`, `priceTo` (`INTEGER`) – orientacyjne widełki cenowe robocizny (w PLN) widoczne dla klienta
- `durationMinutes` (`INTEGER`) – domyślny czas trwania usługi w minutach (widoczny wyłącznie na zapleczu Michała do planowania przepływu pracy)
- `popular` (`INTEGER`) – flaga wyróżnienia (`0` lub `1`)

### 3.2. Tabela `clients` (Kartoteka i Konta Klientów)
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `name` (`TEXT`) – imię i nazwisko lub nazwa firmy
- `phone` (`TEXT`) – telefon kontaktowy (służy również jako login do Strefy Klienta)
- `email` (`TEXT`) – adres e-mail (służy jako login oraz adres docelowy dla modułu Mailingu)
- `password` (`TEXT`) – hasło / kod PIN klienta (domyślnie `1234` dla kont demonstracyjnych)
- `notes` (`TEXT`) – notatki warsztatowe Michała
- `createdAt` (`TEXT`) – znacznik czasu ISO

### 3.3. Tabela `vehicles` (Samochody i Elektroniczna Książka Serwisowa)
Powiązana kluczem obcym `clientId` z tabelą `clients` (`ON DELETE CASCADE`).
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `clientId` (`INTEGER`) – właściciel pojazdu
- `make`, `model` (`TEXT`) – marka i model samochodu
- `year` (`INTEGER`) – rok produkcji
- `plate` (`TEXT`) – numer rejestracyjny
- `vin` (`TEXT`) – 17-znakowy numer nadwozia VIN
- `engine` (`TEXT`) – oznaczenie silnika i mocy
- `mileage` (`INTEGER`) – aktualny stan licznika (w km)
- `oilChangeDate` (`TEXT`) – data ostatniej wymiany oleju (`YYYY-MM-DD`)
- `oilChangeMileage` (`INTEGER`) – stan licznika przy ostatniej wymianie oleju (w km)
- `oilIntervalKm` (`INTEGER`) – interwał wymiany oleju (domyślnie `12000` km)
- `timingBeltDate` (`TEXT`) – data ostatniej wymiany rozrządu (`YYYY-MM-DD`)
- `timingBeltMileage` (`INTEGER`) – stan licznika przy wymianie rozrządu (w km)
- `timingIntervalKm` (`INTEGER`) – interwał wymiany rozrządu (domyślnie `100000` km)
- `inspectionDate` (`TEXT`) – data kolejnego badania technicznego / przeglądu

### 3.4. Tabela `appointments` (Terminarz i Przepływ Pracy)
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `clientId`, `vehicleId` (`INTEGER NULL`) – opcjonalne powiązanie z kartoteką
- `clientName`, `clientPhone`, `vehicleInfo` (`TEXT`) – dane kontaktowe i opis auta
- `date` (`TEXT`) – dzień wizyty (`YYYY-MM-DD`)
- `startTime` (`TEXT`) – godzina rozpoczęcia okienka (np. `08:30`)
- `durationMinutes` (`INTEGER`) – całkowity zarezerwowany czas pracy stanowiska (w minutach)
- `bay` (`INTEGER`) – numer stanowiska (`1`: Mechanika, `2`: Wulkanizacja, `3`: Geometria 3D)
- `status` (`TEXT`) – `confirmed`, `in_progress`, `completed`, `cancelled`
- `servicesJson` (`TEXT`) – tablica JSON wybranych usług wraz z indywidualnie edytowalnymi czasami cząstkowymi (`[{ name, durationMinutes, price }]`)
- `estimatedCost` (`INTEGER`) – szacowany koszt wizyty
- `notes` (`TEXT`) – uwagi klienta lub opis diagnozy z czatu Przemka
- `source` (`TEXT`) – źródło rezerwacji (`panel`, `website`, `przemek_ai`)

### 3.5. Tabela `repairs` (Historia Napraw i Kosztorysy)
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `clientId`, `vehicleId` (`INTEGER`) – klucze obce
- `date` (`TEXT`) – data wykonania naprawy
- `mileage` (`INTEGER`) – przebieg pojazdu w dniu naprawy (automatycznie aktualizuje przebieg w tabeli `vehicles`, jeśli jest wyższy)
- `title` (`TEXT`) – główny tytuł zlecenia
- `diagnosis` (`TEXT`) – opis diagnozy warsztatowej
- `recommendations` (`TEXT`) – zalecenia Michała po naprawie
- `itemsJson` (`TEXT`) – pozycje kosztorysu JSON z podziałem na części (`type: "part"`) oraz robociznę (`type: "labor"`), ilość (`qty`) i cenę jednostkową (`unitPrice`)
- `partsTotal`, `laborTotal`, `totalCost` (`REAL`) – automatycznie wyliczone sumy części, robocizny i kwoty całkowitej

### 3.6. Tabela `mail_logs` (Historia Wysłanych Przypomnień Mailingowych)
- `id` (`INTEGER PRIMARY KEY AUTOINCREMENT`)
- `clientId`, `vehicleId` (`INTEGER`)
- `recipientName`, `recipientEmail`, `recipientPhone`, `vehicleInfo` (`TEXT`)
- `reminderType` (`TEXT`) – typ kampanii (`oil_service`, `timing_belt`, `inspection`, `tires_alignment`)
- `subject`, `body` (`TEXT`) – spersonalizowany temat i treść wysłanej wiadomości
- `status`, `sentAt` (`TEXT`)

---

## 4. Opis Głównych Modułów i Funkcjonalności

### 4.1. Strona Główna (`/` – `src/app/page.tsx`)
- **Kompaktowa Nawigacja**: Górny pasek informacyjny z adresem, telefonem, instalacją PWA i szybkim przejściem do Panelu Michała. Główny pasek nawigacji mieści wszystkie pozycje w jednym oknie na ekranach desktopowych, a na urządzeniach mobilnych otwiera **wysuwany z prawej strony panel boczny (drawer)** po kliknięciu ikony Hamburgera.
- **Cennik Orientacyjny dla Klienta**: Wyświetla usługi z podziałem na kategorie i prezentuje wyłącznie **orientacyjną cenę robocizny** (bez ujawniania wewnętrznych czasów warsztatowych).
- **Rezerwacja Online**: Pozwala zaznaczyć jedną lub wiele usług, podlicza orientacyjny kosztorys i zapisuje zlecenie bezpośrednio w terminarzu Michała (przypisując odpowiednie stanowisko na podstawie kategorii usługi).

### 4.2. Wirtualny Doradca Serwisowy Przemek (`src/components/MarcinAssistant.tsx` & `src/app/api/chat/route.ts`)
- Posiada ludzki wizerunek (portret doradcy) widoczny w pływającym przycisku, nagłówku czatu oraz przy każdej odpowiedzi.
- **Analiza Awarii po Opisie Klienta**: Rozpoznaje objawy (np. *ściąganie auta*, *stuki w zawieszeniu*, *bicie przy hamowaniu*, *drgania kierownicy*, *wymiana rozrządu*, *sprzęgło/dwumasa*, *błędy Check Engine*), określa priorytet pilności, wypunktowuje prawdopodobne przyczyny i pobiera aktualne ceny z bazy SQLite.
- **Rezerwacja z Czatu**: Pod każdą dopasowaną usługą wyświetla przycisk **„Umów u Michała”**, pozwalający klientowi zarezerwować termin bez opuszczania okna rozmowy.

### 4.3. Strefa Klienta (`/konto` – `src/app/konto/page.tsx`)
- **Logowanie i Rejestracja**: Logowanie numerem telefonu lub e-mailem oraz hasłem/PIN-em (dostępne również przyciski 1-klikowego logowania demonstracyjnego, np. *Tomasz Kowalski*, PIN `1234`).
- **Elektroniczna Książka Serwisowa**:
  - Dodawanie i edycja własnych samochodów wraz z **numerem VIN** i **aktualnym stanem licznika**.
  - Zapis **daty ostatniej wymiany oleju** oraz **stanu licznika przy wymianie oleju** – system automatycznie wylicza przebieg kolejnej wymiany i ostrzega, gdy do serwisu pozostało mniej niż 1500 km.
  - Zapis **daty wymiany rozrządu** oraz **stanu licznika przy wymianie rozrządu** – z automatycznym wyliczeniem kolejnego interwału.
  - Podgląd pełnej historii napraw i kosztorysów wykonanych w warsztacie.

### 4.4. Panel Administracyjny Michała (`/zaplecze` – `src/app/zaplecze/page.tsx`)
Zabezpieczony bramką logowania PIN (domyślny PIN: **`1234`**, edytowalny w zakładce *Ustawienia*).
1. **Terminarz & Przepływ Pracy**:
   - Widok 3 stanowisk (*Mechanika #1*, *Wulkanizacja #2*, *Geometria 3D #3*) z paskami procentowego obłożenia dnia (w odniesieniu do 10h pracy stanowiska) oraz podsumowaniem roboczogodzin i szacowanego obrotu.
   - W każdym okienku czasowym Michał może dodawać wiele usług i **ręcznie edytować czas trwania każdej usługi w minutach**, a system automatycznie wylicza godzinę zakończenia pracy.
   - Przycisk **„+ Do historii”** jednym kliknięciem przekształca wizytę z terminarza w gotowy kosztorys naprawy w kartotece klienta.
2. **Klienci, Samochody (VIN/Olej/Rozrząd) i Kosztorysy**:
   - Wyszukiwarka klientów po nazwisku, telefonie, marce, numerze rejestracyjnym lub numerze VIN.
   - Podgląd i edycja danych serwisowych każdego auta (VIN, data i przebieg wymiany oleju oraz rozrządu).
   - Kreator szczegółowych kosztorysów napraw z podziałem na **Części** i **Robociznę** oraz **generator Karty Naprawy / Kosztorysu do druku lub zapisu PDF**.
3. **Mailing & Przypomnienia Serwisowe**:
   - Automatyczne filtry wykrywające klientów, którym zbliża się wymiana oleju (`<= 2500 km` do interwału), kontrola rozrządu lub przegląd okresowy.
   - Gotowe szablony wiadomości ze znacznikami (`{{IMIE}}`, `{{POJAZD}}`, `{{VIN}}`, `{{PRZEBIEG}}`, `{{DATA_OLEJ}}`, `{{PRZEBIEG_OLEJ}}`, `{{NASTEPNY_OLEJ}}`, `{{DATA_ROZRZAD}}`, `{{PRZEBIEG_ROZRZAD}}`), które automatycznie personalizują wiadomość dla każdego zaznaczonego klienta i zapisują historię wysyłki w bazie.
4. **Edytor Cennika i Czasów Usług**:
   - Dodawanie, edycja i usuwanie usług, widełek cenowych (`Od – Do`) oraz domyślnych czasów realizacji.

---

## 5. Instrukcja Uruchomienia i Wdrożenia

### Wymagania wstępne
- **Node.js**: wersja `>= 22.5.0` (wymagana ze względu na wbudowany natywny moduł `node:sqlite`).
- **npm**: wersja `>= 10.x`.

### Uruchomienie lokalne (tryb deweloperski)
```bash
# 1. Instalacja zależności
npm install

# 2. Uruchomienie serwera deweloperskiego na http://localhost:3000
npm run dev
```

### Budowanie wersji produkcyjnej
```bash
# 1. Kompilacja produkcyjna Next.js
npm run build

# 2. Start serwera produkcyjnego
npm run start
```

### Dane dostępowe (środowisko demonstracyjne)
- **Strona główna**: `http://localhost:3000`
- **Strefa Klienta**: `http://localhost:3000/konto`
  - Przykładowy login klienta: `604 231 890` (lub `t.kowalski@example.pl`), hasło/PIN: **`1234`**
- **Panel Administracyjny Michała**: `http://localhost:3000/zaplecze`
  - Domyślny kod PIN administratora: **`1234`**
