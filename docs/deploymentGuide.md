# AuraVision - Przewodnik wdrożenia (Deployment Guide)

Instrukcja uruchomienia serwera AI w środowisku Docker oraz kompilacji aplikacji mobilnej.

---

## 1. Wymagania wstępne

- Karta graficzna NVIDIA z min. 8 GB VRAM (np. RTX 3070, RTX 4060 lub nowsza).
- Linux (Ubuntu 22.04/24.04) lub Windows 10/11 z WSL2.
- Zainstalowany Docker, Docker Compose v2 oraz NVIDIA Container Toolkit (`nvidia-ctk`).
- Node.js 20 LTS, EAS CLI (`npm install -g eas-cli`) i Android SDK Platform-Tools (`adb`).

---

## 2. Uruchomienie serwera AI (Docker)

```bash
cp .env.example .env
docker compose -f apps/backend/docker-compose.prod.yml up -d --build
```

Weryfikacja działania:
```bash
curl http://localhost:8000/health
docker compose -f apps/backend/docker-compose.prod.yml ps
```

---

## 3. Kompilacja i instalacja aplikacji mobilnej (EAS Build)

1. Ustawienie adresu IP stacji roboczej w `apps/mobile/.env`:
   ```env
   EXPO_PUBLIC_API_URL=http://192.168.1.150:8000
   ```
2. Zbudowanie instalatora APK:
   ```bash
   cd apps/mobile
   eas login
   eas build -p android --profile preview
   ```
3. Instalacja paczki na telefonie przez ADB:
   ```bash
   adb install -r AuraVision-preview.apk
   ```

---

## 4. Przydatne komendy

- Logi bramki API: `docker compose -f apps/backend/docker-compose.prod.yml logs -f auravision-api`
- Logi silnika vLLM: `docker compose -f apps/backend/docker-compose.prod.yml logs -f auravision-vllm`
- Monitor VRAM GPU: `nvidia-smi`
- Zatrzymanie kontenerów: `docker compose -f apps/backend/docker-compose.prod.yml down`
