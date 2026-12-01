# 🚗 Auto Ciosek – Michał Ciosek | Warsztat Samochodowy & System Zarządzania (PWA)

Nowoczesna aplikacja webowa oraz mobilna **PWA (Progressive Web App)** stworzona dla warsztatu samochodowego **Auto Ciosek (Michał Ciosek)**, specjalizującego się w:
- 🔧 **Mechanice Pojazdowej** (rozrządy, sprzęgła/dwumasy, układy hamulcowe, zawieszenie, serwisy olejowe),
- 🛞 **Wulkanizacji i Serwisie Opon** (przekładki do 22", RunFlat, wyważanie dynamiczne, TPMS, Hotel Opon),
- 📐 **Komputerowej Geometrii i Zbieżności Kół 3D** (regulacja przedniej i tylnej osi wielowahaczowej).

---

## ✨ Główne Funkcjonalności Systemu

### 1. Strona Klienta (`/`) + Aplikacja Mobilna PWA
- **Elegancka, jasna stylistyka** (*Pearl & Champagne Gold*) z sekcją Hero, interaktywnym cennikiem prezentującym orientacyjne ceny robocizny oraz formularzem rezerwacji terminów online.
- **Responsywne Menu**: Na ekranach desktopowych wszystkie pozycje mieszczą się w jednym oknie bez przewijania poziomego; na smartfonach działa przycisk **Hamburger** otwierający menu boczne (drawer) wysuwane z prawej strony ekranu.
- **Instalacja na Smartfonie (PWA)**: Obsługa `manifest.json`, ikon SVG oraz `Service Workera` (`public/sw.js`) pozwalająca na dodanie aplikacji *Auto Ciosek* bezpośrednio na ekran główny telefonu (Android / iOS).
- **RODO & Polityka Cookies**: Wbudowany baner zarządzania zgodami Cookies oraz pełny dokument Polityki Prywatności i Plików Cookies.

### 2. Wirtualny Doradca Serwisowy Przemek (Diagnoza & Wycena AI)
- Pływający widżet czatu z ludzkim wizerunkiem doradcy **Przemka**.
- **Analiza Usterki po Opisie**: Klient opisuje objawy (np. *„auto ściąga w prawo”*, *„stuka w zawieszeniu na dziurach”*, *„bije kierownica przy hamowaniu”*), a Przemek wskazuje najbardziej prawdopodobne przyczyny, określa pilność awarii i pobiera na żywo orientacyjną wycenę z cennika Michała.
- **Rezerwacja z Czatu**: Klient może jednym kliknięciem **„Umów u Michała”** zarezerwować termin bezpośrednio z okna rozmowy.
- **Silnik Hybrydowy**: Działa od razu na wbudowanej bazie wiedzy diagnostycznej połączonej z SQLite oraz umożliwia podpięcie klucza **Google Gemini API** (Gemini 2.5 Flash) w ustawieniach zaplecza.

### 3. Strefa Klienta i Elektroniczna Książka Serwisowa (`/konto`)
- **Logowanie i Rejestracja**: Logowanie numerem telefonu lub adresem e-mail i hasłem/PIN-em (oraz szybkie logowanie testowe 1 kliknięciem).
- **Moje Samochody (VIN, Olej, Rozrząd)**:
  - Dodawanie własnych aut wraz z **17-znakowym numerem VIN** i **aktualnym stanem licznika (km)**.
  - Zapis **daty ostatniej wymiany oleju** oraz **stanu licznika przy wymianie oleju** (automatyczne wyliczanie przebiegu kolejnej wymiany i alerty o zbliżającym się serwisie).
  - Zapis **daty wymiany rozrządu** oraz **stanu licznika przy wymianie rozrządu**.
  - Podgląd wszystkich swoich faktur/kosztorysów i historii napraw wykonanych w warsztacie.

### 4. Dwukolumnowy Panel Zaplecza Warsztatu (`/zaplecze`)
Zabezpieczony logowaniem na kod PIN administratora (domyślnie: `1234`) lub indywidualne kody PIN pracowników (np. `2222`, `3333`).
Menu w **układzie 2-kolumnowym** (lewe pogrupowane menu kategorii + prawa kolumna szczegółów, a na telefonach wysuwane menu z prawej strony):
- **Kalendarz**: Podział na 3 stanowiska (*Mechanika #1*, *Wulkanizacja #2*, *Geometria 3D #3*), wyznaczanie godzin i dni otwartych do umawiania wizyt online, **blokowanie wybranych godzin** dla całego warsztatu lub konkretnego stanowiska (synchronizowane na żywo ze stroną główną i Przemkiem), paski obłożenia oraz edycja czasów usług.
- **Naprawy**: Centralny rejestr kart napraw i kosztorysów dla wszystkich pojazdów z KPI, wyszukiwarką, wydrukiem PDF oraz pobieraniem części prosto z magazynu.
- **Magazyn części & Przeglądarka hurtowni (B2B)**:
  - Stany magazynowe z alertami niskiego stanu, szybkim ruchem `-1` / `+1` oraz historią faktur.
  - **Skaner zdjęć faktur zakupowych (OCR + Gemini Vision)** — automatyczne odczytywanie pozycji, SKU, ilości i cen ze zdjęcia faktury (lub wklejonego tekstu) oraz inteligentny import do bazy (doliczanie ilości do istniejących części).
  - **Przeglądarka części w hurtowniach (API)** — równoległe wyszukiwanie i porównywanie cen oraz czasu dowozu w hurtowniach (*Inter Cars IC API*, *Auto Partner*, *Hart*, *Gordon*, *Moto-Profil*), koszyk B2B i przyjmowanie dostawy na stan magazynu jednym kliknięciem.
- **Asystent warsztatowy (Tech Chat)**: Edycja kalendarza, blokowanie godzin, słowna/głosowa (PL) edycja kart napraw oraz **7-segmentowy skaner zdjęć liczników LCD** (lokalny OCR `tesseract.js` + detekcja okienka wyświetlacza) do aktualizacji przebiegów.
- **Klienci (Kartoteka + Mailing)**: Wyszukiwarka po nazwisku/rejestracji/VIN, elektroniczna książka serwisowa (olej/rozrząd), kosztorysy PDF oraz centrum masowego mailingu przypomnień.
- **Cennik usług**: Edycja nazw, opisów, widełek cenowych (`Od – Do`) oraz domyślnych czasów trwania usług na żywo.
- **Dodawanie pracowników & Profil admina**: Zarządzanie zespołem, rolami, stanowiskami, indywidualnymi kodami PIN, zmianą PIN-u administratora oraz **wgrywaniem zdjęć awatarów** (z automatycznym kadrowaniem do kwadratu) dla właściciela i pracowników.
- **Ustawienia**: Dane warsztatu, konfiguracja Doradcy Przemka (klucz Gemini API) oraz **konfiguracja wtyczek API popularnych hurtowni motoryzacyjnych** (z testowaniem połączenia i trybem *Sandbox / Produkcja*).

---

## 🛠️ Stos Technologiczny

- **Framework**: Next.js 14 (App Router, TypeScript)
- **Stylizacja**: Tailwind CSS + Lucide Icons + skalowalne logo wektorowe SVG (`AutoCiosekLogo`)
- **Baza Danych**: Wbudowany SQLite (`node:sqlite` w trybie WAL – plik `data/autociosek.sqlite`)
- **OCR / AI**: `tesseract.js` (lokalne modele w `public/tessdata/` – liczniki LCD i faktury) + opcjonalny Google Gemini 2.5 Flash API + Web Speech API (dyktowanie PL)
- **PWA**: Web App Manifest + Service Worker + ikony PNG

Szczegółowy opis architektury, tabel SQLite oraz endpointów API znajduje się w pliku **[DOKUMENTACJA_TECHNICZNA.md](./DOKUMENTACJA_TECHNICZNA.md)**.

---

## 🚀 Uruchomienie Projektu

### Wymagania
- **Node.js** `>= 22.5.0` (z obsługą natywnego modułu `node:sqlite`)
- **npm** `>= 10.x`

### Instalacja i start serwera deweloperskiego

```bash
# 1. Instalacja zależności
npm install

# 2. Uruchomienie serwera na http://localhost:3000
npm run dev
```

### Budowanie wersji produkcyjnej

```bash
npm run build
npm run start
```

---

## 🔐 Dane Dostępowe (Środowisko Demo)

| Moduł | Adres URL | Dane logowania |
| :--- | :--- | :--- |
| **Strona Główna Warsztatu** | `http://localhost:3000` | Ogólnodostępna |
| **Strefa Klienta (Moje Auto)** | `http://localhost:3000/konto` | Telefon: `604 231 890` (lub przycisk *Szybkie logowanie demo*), PIN: **`1234`** |
| **Panel Zaplecza (Administrator)** | `http://localhost:3000/zaplecze` | Kod PIN administratora: **`1234`** |
| **Panel Zaplecza (Pracownicy demo)** | `http://localhost:3000/zaplecze` | Przykładowe PIN-y pracowników: **`2222`** (Krzysztof Nowak), **`3333`** (Damian Kowalczyk) |
