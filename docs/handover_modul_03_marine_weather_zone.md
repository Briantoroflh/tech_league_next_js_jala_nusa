# Handover Modul 03: Marine Weather & Zone (`marine-weather/`)

## 1. Tujuan Modul
Mengambil data cuaca laut *real-time* untuk setiap koordinat zona tangkap dari server backend (bukan langsung dari browser), mengklasifikasikan tingkat keselamatan zona, menyimpan *snapshot* ke database, dan menyajikannya ke peta interaktif di Frontend.

## 2. Sumber Data & Klasifikasi Keselamatan
* **Sumber API (Gratis, tanpa API Key):**
  * Open-Meteo Marine Weather API (`wave_height`).
  * Open-Meteo Weather Forecast API (`wind_speed_10m`, `precipitation`).
* **Aturan Status Zona (konsisten dengan view `v_zone_weather_status`):**
  * **HIJAU_AMAN:** Tinggi ombak `< 1.2 m`.
  * **KUNING_WASPADA:** Tinggi ombak `1.2 m – 1.8 m`.
  * **MERAH_BAHAYA:** Tinggi ombak `> 1.8 m` (wajib otomatis dihindari AI).

## 3. Pemetaan Skema Database
Menggunakan tabel/view yang sudah tersedia di `src/server/db/jalanusa-schema.ts`:
* `fishing_zones` (`zone_id`, `zone_code`, `zone_name`, `center_lat`, `center_lng`)
* `weather_snapshots` (`weather_id`, `zone_id`, `wave_height_m`, `wind_speed_knots`, `precipitation_mm`, `is_simulated`, `recorded_at`)
* View `v_zone_weather_status` (menghitung `safety_status` otomatis di database)

## 4. Kontrak API & Tool Calling
* **AI Tool:** `get_marine_weather(zones)` (Otomatis, baca API dengan fallback).

### 4.1 `GET /api/zones/weather`
Mengembalikan daftar zona tangkap lengkap dengan snapshot cuaca terbaru & klasifikasi keselamatan.
* **Query Params:**
  * `simulateStorm` (opsional, `true` / `false`): hook Demo Sandbox untuk memaksa Zona C/D memiliki `waveHeightM > 1.8` (`MERAH_BAHAYA`, `isSimulated: true`).
  * `refresh` (opsional, `true` / `false`): paksa ambil ulang dari Open-Meteo melewati cache.
* **Response `200 OK`:**
```json
{
  "data": {
    "source": "open-meteo",
    "fetchedAt": "2026-12-19T13:00:00.000Z",
    "isFallback": false,
    "simulateStorm": false,
    "zones": [
      {
        "zoneId": 2,
        "zoneCode": "Zona B",
        "zoneName": "Perairan Teluk Timur",
        "centerLat": -7.105,
        "centerLng": 106.352,
        "waveHeightM": 0.7,
        "windSpeedKnots": 8.0,
        "precipitationMm": 0.0,
        "safetyStatus": "HIJAU_AMAN",
        "isSimulated": false,
        "weatherId": 42
      }
    ]
  }
}
```

### 4.2 `GET /api/system/status`
Endpoint ringan untuk halaman landing ([system-status.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/landing/system-status.tsx)) guna memeriksa kesehatan integrasi **Open-Meteo Marine API**, **Telegram Posko**, dan **AI Auto-Sync Harga TPI**.

## 5. Take Action Terpisah (Backend vs Frontend)

### 5.1 Take Action — Backend
- [ ] Buat modul `src/server/modules/marine-weather/` mengikuti `AGENTS.md`:
  * `contract.ts` (`MarineWeatherModuleContract`: `getZonesWithWeather(options?)`, `getLatestWeatherByZoneId(zoneId, simulateStorm?)`)
  * `dto/`, `validation/`, `model/`, `repository.ts`, `service.ts`, `index.ts`
- [ ] Implementasikan pemanggilan paralel Open-Meteo Marine + Forecast API dengan `AbortController` timeout **3.5–5 detik**.
- [ ] Simpan hasil terbaru ke `weather_snapshots` dan baca status via `v_zone_weather_status`.
- [ ] Implementasikan *fallback* otomatis (snapshot DB terakhir → dataset sintetis aman) ketika Open-Meteo error/timeout.
- [ ] Implementasikan hook `simulateStorm` (override Zona C/D ke `> 1.8 m` dengan `is_simulated = true`).
- [ ] Buat Route Handler tipis: `src/app/api/zones/weather/route.ts` (`GET`) dan `src/app/api/system/status/route.ts` (`GET`).
- [ ] Daftarkan `marineWeatherService` di `src/server/container.ts` dan perbarui `src/lib/openapi.ts`.

### 5.2 Take Action — Frontend
- [ ] **Hapus fetch langsung ke Open-Meteo dari browser** di [planner-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/planner-workspace.tsx#L149) dan [system-status.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/landing/system-status.tsx#L23); ganti ke `GET /api/zones/weather` dan `GET /api/system/status`.
- [ ] Hubungkan peta cuaca di [weather-map-card.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/dashboard/weather-map-card.tsx) dan [planner-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/planner-workspace.tsx) agar membaca koordinat, ombak, angin, hujan, dan status dari API.
- [ ] Hubungkan toggle **"Demo Juri: Simulasi Badai Zona C/D"** agar mengirim query `?simulateStorm=true` ke backend (bukan hanya mengubah angka lokal).
- [ ] Tampilkan indikator kecil *"Data Fallback / Simulasi"* bila `isFallback: true` atau `isSimulated: true`.

## 6. Improvisasi Teknis yang Direkomendasikan
* **Caching Cuaca dengan Redis:** Simpan respons Open-Meteo di Redis (`weather:zones:latest`, TTL **10–15 menit**) untuk menghindari *rate limit* Open-Meteo dan mempercepat waktu muat peta serta halaman landing.
* **Stale-While-Revalidate + Circuit Breaker:** Jika Open-Meteo gagal 2× berturut-turut, aktifkan circuit breaker singkat (mis. 60 detik) dan langsung layani data *stale* dari Redis/`weather_snapshots` agar *Live Demo* Final (batas perbaikan error 2 menit) tetap instan dan tidak *hang*.
* **Pengurangan Insert DB Berlebihan:** Hanya insert baris baru ke `weather_snapshots` jika snapshot terakhir zona tersebut lebih tua dari 15 menit (atau saat `isSimulated: true` / trigger Watchdog darurat).
* **Konversi Satuan Konsisten:** Konversi `wind_speed_10m` dari km/jam ke **knot** (`kmh / 1.852`) di layer service backend agar seragam di seluruh API, Telegram, dan UI.

## 7. Acceptance Criteria (Siap Code Freeze)
### Backend
- [ ] Pemanggilan Open-Meteo berjalan paralel di server-side dengan timeout 3.5–5 detik dan fallback teruji.
- [ ] Zona berstatus `MERAH_BAHAYA` (`> 1.8 m`) otomatis terklasifikasi akurat via `v_zone_weather_status`.
- [ ] Mode `simulateStorm=true` sukses memaksa Zona C/D berstatus `MERAH_BAHAYA` tanpa merusak data cuaca real.
- [ ] Endpoint `GET /api/zones/weather` dan `GET /api/system/status` terdokumentasi di `src/lib/openapi.ts`.

### Frontend
- [ ] Tidak ada lagi `fetch("https://marine-api.open-meteo.com/...")` langsung dari kode client.
- [ ] Peta Dashboard (`/dashboard`) dan Perencana (`/perencana`) menampilkan status zona & tooltip ombak/angin/hujan dari API backend.
