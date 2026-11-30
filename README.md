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

### 4. Panel Administracyjny Michała Cioska (`/zaplecze`)
Zabezpieczony logowaniem na kod PIN administratora (domyślnie: `1234`).
- **Terminarz i Przepływ Pracy**: Podział na 3 stanowiska (*Mechanika #1*, *Wulkanizacja #2*, *Geometria 3D #3*), paski obłożenia roboczogodzin, możliwość przypisywania wielu usług do jednego okienka czasowego z **indywidualnie edytowalnym czasem każdej usługi (w minutach)** oraz automatycznym wyliczaniem godziny zakończenia i dziennego obrotu.
- **Kartoteka Klientów, Pojazdów i Kosztorysów**: Wyszukiwarka po nazwisku, nr rejestracyjnym lub numerze VIN, podgląd książki serwisowej (olej/rozrząd), tworzenie szczegółowych kosztorysów z podziałem na **Części zamienne** i **Robociznę** oraz **generator Karty Naprawy / Kosztorysu do druku / PDF**.
- **Mailing & Przypomnienia Serwisowe**: Automatyczne filtrowanie aut wymagających wymiany oleju, kontroli rozrządu lub przeglądu okresowego oraz masowa wysyłka spersonalizowanych przypomnień e-mail (automatycznie podstawiających imię klienta, auto, VIN, datę i przebieg wymiany oleju/rozrządu).
- **Edytor Cennika Usług**: Edycja nazw, opisów, widełek cenowych (`Od – Do`) oraz domyślnych czasów trwania usług na żywo.

---

## 🛠️ Stos Technologiczny

- **Framework**: Next.js 14 (App Router, TypeScript)
- **Stylizacja**: Tailwind CSS + Lucide Icons
- **Baza Danych**: Wbudowany SQLite (`node:sqlite` w trybie WAL – plik `data/autociosek.sqlite`)
- **PWA**: Web App Manifest + Service Worker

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
| **Panel Administracyjny Michała** | `http://localhost:3000/zaplecze` | Kod PIN administratora: **`1234`** |
