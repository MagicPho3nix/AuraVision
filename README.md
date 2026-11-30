# AuraVision

**Asystent widzenia i orientacji przestrzennej dla osób z dysfunkcją wzroku**

AuraVision to aplikacja mobilna wspierająca osoby niewidome i słabowidzące w codziennym poruszaniu się. Po dotknięciu ekranu telefon analizuje obraz z kamery za pomocą lokalnego modelu wizyjnego i odczytuje na głos zwięzły opis otoczenia, przeszkód na drodze lub wskazanego tekstu.

---

## Zasada działania w 3 krokach

1. **Pojedyncze dotknięcie ekranu**:
   Cały ekran telefonu stanowi jednolitą strefę dotykową (Single-Surface Hitbox). Osoba niewidoma nie musi lokalizować drobnych przycisków na wyświetlaczu. Wystarczy dotknięcie w dowolnym miejscu.
2. **Analiza kadru w pamięci RAM (Zero-Disk Footprint)**:
   Klatka z kamery trafia wyłącznie do bufora pamięci operacyjnej i jest przesyłana do lokalnego modelu wizyjnego Qwen2.5-VL-7B-Instruct. Docelowy czas odpowiedzi wynosi poniżej 2 sekund w trybie orientacji przestrzennej. Żadne zdjęcie nie jest zapisywane na dysku telefonu ani serwera.
3. **Odczyt audiodeskrypcji przez syntezator TTS**:
   Wbudowany silnik mowy odczytuje bezpośredni komunikat o przeszkodach na podłożu (stopnie w dół, krawężniki), wolnej przestrzeni do marszu lub treści odczytanego dokumentu.

---

## Główne cechy systemu

- **Dostępność cyfrowa (WCAG 2.2 AAA)**:
  Interfejs zaprojektowany pod kątem obsługi z czytnikami ekranu (TalkBack na Androidzie, VoiceOver na iOS). Kontrasty kolorystyczne przekraczają 7:1, a minimalne wymiary celów dotykowych wynoszą 48x48 dp.
- **Dwa tryby pracy**:
  - *Bezpieczeństwo przestrzenne*: priorytetowe ostrzeganie przed przeszkodami naziemnymi i na wysokości tułowia oraz informowanie o wolnej drodze.
  - *Inspekcja tekstu*: bezpośredni odczyt pism, etykiet produktów i tabliczek informacyjnych bez zbędnych komentarzy wstępnych.
- **Ochrona prywatności**:
  Brak zapisu obrazu na pamięci trwałej eliminuje ryzyko wycieku prywatnych danych z otoczenia użytkownika.
- **Odporność na błędy sieciowe i sprzętowe**:
  W przypadku braku łączności z serwerem, fluktuacji pakietów lub zasłonięcia obiektywu palcem aplikacja informuje o tym głosem po polsku zamiast zawieszać działanie.

---

## Architektura techniczna

- **Aplikacja mobilna (`apps/mobile`)**:
  React Native 0.76 (Expo SDK 52) z włączoną Nową Architekturą (New Architecture), TypeScript oraz NativeWind v4 (Tailwind CSS).
- **Bramka API i silnik AI (`apps/backend`)**:
  Asynchroniczna bramka FastAPI (Python 3.12), silnik inferencji vLLM z modelem Qwen2.5-VL oraz raportowanie błędów w standardzie RFC 7807 Problem Details.
- **Środowisko uruchomieniowe**:
  Kontenery Docker Compose zoptymalizowane pod kątem stacji roboczych z kartą graficzną NVIDIA (8 GB VRAM).

---

## Szybki start (Uruchomienie projektu)

### 1. Wymagania wstępne
- Komputer z systemem Linux lub Windows 10/11 (WSL2), kartą graficzną NVIDIA (min. 8 GB VRAM) i środowiskiem Docker.
- Smartfon z systemem Android lub iOS (z zainstalowaną aplikacją Expo Go) bądź emulator.
- Środowisko Node.js (wersja 20 LTS).

### 2. Uruchomienie serwera AI (Backend)
```bash
# Sklonowanie repozytorium
git clone https://github.com/MagicPho3nix/AuraVision.git
cd AuraVision

# Konfiguracja środowiska i start kontenerów
cp .env.example .env
docker compose -f apps/backend/docker-compose.prod.yml up -d
```
Po uruchomieniu kontenerów działanie serwera można sprawdzić pod adresem: `http://localhost:8000/health`.

### 3. Uruchomienie aplikacji mobilnej (Frontend)
```bash
cd apps/mobile

# Instalacja zależności
npm install

# Uruchomienie serwera deweloperskiego Metro
npx expo start
```
Zeskanuj kod QR za pomocą aplikacji **Expo Go** na telefonie lub uruchom aplikację na emulatorze, naciskając klawisz `a`.

Instrukcja kompilacji samodzielnych paczek instalacyjnych APK (EAS Build) oraz konfiguracja zaawansowana znajduje się w pliku [docs/deploymentGuide.md](docs/deploymentGuide.md).

---

## Struktura katalogów

```
AuraVision/
├── apps/
│   ├── mobile/          # Aplikacja mobilna React Native / Expo
│   └── backend/         # Bramka API FastAPI i konfiguracja vLLM
├── docs/                # Techniczna dokumentacja wdrożeniowa
├── docker-compose.yml   # Konfiguracja kontenerów Docker (środowisko deweloperskie)
└── README.md            # Główny opis projektu
```

---

## Autor i licencja

- **Autor**: Filip Tankiewicz (GitHub: `@MagicPho3nix`)
- **Licencja**: MIT License
