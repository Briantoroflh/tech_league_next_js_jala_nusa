# Handover Modul 04: Trip Planner & Profit Engine (`trip-planner/`)

## 1. Tujuan Modul
Menyediakan antarmuka input modal melaut yang ramah nelayan (tombol `+/-` besar) serta mesin kalkulasi server-side yang transparan untuk menghitung radius jangkauan BBM, batas kapasitas boks, dan estimasi untung bersih tiap zona tangkap.

## 2. Ruang Lingkup Input Pengguna
* **Input Modal (*Mobile-First* di `/perencana`):**
  * Solar (liter) dengan tombol `+/-` besar (min 10 L, max 100 L).
  * Es Batu (kg) dengan tombol `+/-` besar (min 25 kg, max 150 kg).
  * Jam Berangkat (`03:30`, `04:30`, `05:30`, `16:00` WIB) & Durasi Melaut (`6`, `8`, `10`, `12` jam).
  * Pilihan Profil Kapal aktif (diambil dari Modul 01 `vessels`).
* **Output Layar:**
  * Estimasi radius jangkauan maksimal pergi-pulang berdasarkan `fuelConsumptionLPerKm` dari Modul 01.
  * Evaluasi 2–3 zona lengkap dengan target ikan, status ombak, biaya solar + es, pendapatan kotor, estimasi untung bersih, dan persentase kalibrasi profit aktual.

## 3. Rumus Kalkulasi & Tool Calling
* **AI Tool:** `calculate_trip_profit(fuel, ice, zone)` (Otomatis, kalkulasi).
* **Rumus Transparan (sinkron dengan [jalanusa-store.ts](file:///home/briantorofalah/projects/lomba_tech_league/src/lib/jalanusa-store.ts)):**
  * Radius tempuh PP:
    $$\text{maxRadiusKm} = \left\lfloor \frac{\text{fuelLiters}}{\max(0.25,\ \text{fuelConsumptionLPerKm}) \times 2} \right\rfloor$$
  * Estimasi tangkapan (dibatasi `boxCapacityKg` kapal & faktor kalibrasi Modul 02):
    $$\text{catchKg} = \min\Big(\text{boxCapacityKg},\ \text{round}(\text{baseCatchKg} \times \text{iceFactor} \times \text{calibrationFactor})\Big)$$
  * Estimasi untung bersih:
    $$\text{Estimasi Untung Bersih} = (\text{catchKg} \times \text{Harga TPI}) - (\text{Biaya Solar PP} + \text{Biaya Es Batu})$$
* **Filter Jangkauan & Keselamatan:** Zona dengan `distanceKm > maxRadiusKm` diberi flag `reachable: false` (beserta `requiredFuelLiters`), dan zona `MERAH_BAHAYA` (`> 1.8 m`) otomatis diberi flag `blockedByDanger: true`.

## 4. Kontrak API
Kalkulasi profit dipanggil **secara otomatis oleh Modul 05** di dalam `POST /api/trips/plan`, serta opsional diekspos untuk preview cepat saat pengguna menekan tombol `+/-`:
* **Internal Contract:** `TripPlannerModuleContract.evaluateZones(input)` (mengkonsumsi `VesselModuleContract`, `MarketSyncModuleContract`, dan `MarineWeatherModuleContract` via Constructor DI).
* **Opsional `POST /api/trips/calculate`:** Untuk preview hitung ulang cepat tanpa menulis log `agent_trace_logs` atau `jobs`.
* **Request Body:**
```json
{
  "vesselId": 1,
  "fuelLiters": 40,
  "iceKg": 50,
  "departureTime": "04:30",
  "durationHours": 8,
  "simulateStorm": false
}
```
* **Response `200 OK`:** Mengembalikan `maxRadiusKm`, `returnEta`, `recommendedZoneId`, dan array evaluasi tiap zona (`reachable`, `blockedByDanger`, `catchKg`, `grossIncome`, `fuelCost`, `iceCost`, `netProfit`, `calibrationPct`, `waveHeightM`, `windSpeedKnots`, `safetyStatus`).

## 5. Take Action Terpisah (Backend vs Frontend)

### 5.1 Take Action — Backend
- [ ] Buat service kalkulasi di `src/server/modules/trips/` (atau sub-modul `src/server/modules/trip-planner/`) mengikuti `AGENTS.md`:
  * Validasi Zod (`fuelLiters > 0`, `iceKg >= 0`, `durationHours` positif, `vesselId` valid).
  * Hitung jarak Haversine antara `homePort` (lat/lng) dan `fishing_zones` (`centerLat`/`centerLng`) agar jarak tidak hardcoded.
  * Konsumsi `VesselModuleContract`, `MarketSyncModuleContract`, dan `MarineWeatherModuleContract` lewat Constructor DI di `src/server/container.ts`.
- [ ] Sediakan endpoint `POST /api/trips/calculate` (atau gabungkan langsung di `POST /api/trips/plan` pada Modul 05) dan dokumentasikan di `src/lib/openapi.ts`.
- [ ] Pindahkan konstanta harga solar/es (`FUEL_PRICE_PER_LITER`, `ICE_PRICE_PER_KG`) ke config server/env agar mudah diubah tanpa edit UI.

### 5.2 Take Action — Frontend
- [ ] Ganti fungsi kalkulasi lokal `evaluateZoneWithVessel()` di [planner-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/planner-workspace.tsx) dengan hasil response API (`POST /api/trips/calculate` / `POST /api/trips/plan`).
- [ ] Pastikan saat user mengubah profil kapal (`fuelConsumptionLPerKm` atau `boxCapacityKg`), UI memicu hitung ulang otomatis ke backend.
- [ ] Pertahankan tombol `+/-` besar di layar mobile dan tampilkan pesan jelas jika solar kurang (berapa liter minimal yang dibutuhkan) atau zona diblokir ombak `> 1.8 m`.

## 6. Improvisasi Teknis yang Direkomendasikan
* **Debounce di Frontend + Cache Kalkulasi (Redis):** Saat user menekan tombol `+/-` solar/es berkali-kali secara cepat, gunakan *debounce* **250–300 ms** di UI dan cache hasil evaluasi identik di Redis (TTL 60–120 detik) dengan key `trip:calc:{vesselId}:{fuel}:{ice}:{storm}`.
* **Perhitungan Jarak Nyata (Haversine):** Ganti `distanceKm` statis dari `demo-data.ts` dengan perhitungan jarak Haversine antara koordinat `ports` dan `fishing_zones` sehingga akurat untuk dermaga mana pun.
* **Rekomendasi Harga Solar/Es Terpusat:** Simpan konfigurasi harga solar subsidi/non-subsidi dan es batu per kg di environment/config backend agar satu sumber kebenaran dengan `trips.fuel_price_per_liter` & `trips.ice_price_per_kg`.

## 7. Acceptance Criteria (Siap Code Freeze)
### Backend
- [ ] Kalkulasi radius BBM, biaya operasional, batas boks, kalibrasi profit, dan filter bahaya berjalan 100% di server-side.
- [ ] Jarak dermaga ke zona tangkap konsisten dan menggunakan data `ports` + `fishing_zones`.
- [ ] Kontrak API terdokumentasi di `src/lib/openapi.ts`.

### Frontend
- [ ] UI input modal nyaman ditekan di layar HP tanpa formulir rumit.
- [ ] Mengubah solar, es batu, atau profil kapal langsung memperbarui estimasi jangkauan & untung bersih dari backend.
- [ ] Rincian biaya operasional, pendapatan kotor, dan estimasi untung bersih tampil transparan sebelum gerbang HITL.
