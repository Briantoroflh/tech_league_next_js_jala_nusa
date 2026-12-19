# Handover Modul 07: Safety Tracking & Watchdog (`safety-watchdog/`)

## 1. Tujuan Modul
Menutup siklus keselamatan melaut secara realistis tanpa klaim satelit: merekam **Last Known GPS** selama sinyal HP pesisir masih masuk (radius 5–15 km), dan menjalankan **Overdue Watchdog** dengan verifikasi HITL Petugas Dermaga apabila kapal terlambat pulang melewati toleransi 90 menit.

## 2. Pemetaan Skema Database
Menggunakan tabel yang sudah tersedia di `src/server/db/jalanusa-schema.ts`:
* `trip_gps_logs` (`gps_log_id`, `trip_id`, `latitude`, `longitude`, `recorded_at`) — index `idx_gps_trip_time`
* `watchdog_alerts` (`alert_id`, `trip_id`, `weather_id`, `last_gps_log_id`, `triggered_at`, `is_simulated`, `resolution_status`: `OPEN | VERIFIED_ARRIVED | ESCALATED_SAR`, `verified_by`, `verified_at`, `verification_notes`)

## 3. Tool Calling & Kontrak API
* **AI Tool 1:** `record_last_known_gps(trip_id, lat, lng)` (Otomatis via HTML5 Geolocation browser).
* **AI Tool 2:** `trigger_overdue_watchdog(trip_id)` (Otomatis lewat cron/job **atau** tombol demo juri; verifikasi HITL oleh Petugas Dermaga).

### 3.1 `POST /api/trips/[id]/gps`
Menyimpan koordinat GPS terakhir saat sinyal pesisir masih tersedia.
* **Request Body:**
```json
{
  "latitude": -7.0512,
  "longitude": 106.4680
}
```
* **Aturan:** Validasi rentang koordinat (`lat` `-90..90`, `lng` `-180..180`), pastikan trip aktif (`APPROVED`, `IN_PROGRESS`, `OVERDUE`), simpan ke `trip_gps_logs`, dan catat log trace.

### 3.2 `POST /api/trips/[id]/watchdog/trigger`
Memicu pengecekan darurat Overdue Watchdog (bisa dipanggil cron/scheduler atau tombol **"Demo Juri: Simulasi Kapal Terlambat Pulang"** dengan `isSimulated: true`).
* **Request Body (opsional):** `{ "isSimulated": true, "overrideLat": -7.0512, "overrideLng": 106.4680 }`
* **Alur Logika:**
  1. Jika `isSimulated` dan koordinat override dikirim, simpan terlebih dahulu ke `trip_gps_logs`.
  2. Panggil ulang `MarineWeatherModuleContract.getLatestWeatherByZoneId()` (Modul 03) untuk cek lonjakan ombak terbaru.
  3. Ubah status trip menjadi `OVERDUE` dan buat record `watchdog_alerts` (`resolution_status = 'OPEN'`).
  4. Panggil `NotificationModuleContract.sendPoskoTelegram(tripId, 'OVERDUE_ALERT')` lengkap dengan link Google Maps (`https://maps.google.com/?q={lat},{lng}`).
  5. Catat event `ALARM_ACTIVE` ke Modul 09 (`agent-trace`).

### 3.3 `PATCH /api/watchdog/alerts/[id]/resolve`
Aksi **HITL Petugas Dermaga** untuk memverifikasi peringatan darurat sebelum eskalasi SAR.
* **Auth:** Wajib login (hanya `PETUGAS_DERMAGA`).
* **Request Body:**
```json
{
  "resolutionStatus": "VERIFIED_ARRIVED",
  "verificationNotes": "Kapal sudah sandar, baterai HP nakhoda habis."
}
```
  * Nilai `resolutionStatus`: `"VERIFIED_ARRIVED"` (menutup alarm & trip) atau `"ESCALATED_SAR"` (menandai siap koordinasi/eskalasi ke tim SAR).

## 4. Take Action Terpisah (Backend vs Frontend)

### 4.1 Take Action — Backend
- [ ] Buat modul `src/server/modules/watchdog/` (atau `safety-watchdog/`) mengikuti `AGENTS.md`:
  * Inject `MarineWeatherModuleContract`, `NotificationModuleContract`, `AgentTraceModuleContract`, dan `TripModuleContract` (hindari circular dependency — pisahkan port/contract kecil jika perlu).
- [ ] Buat Route Handler tipis: `POST /api/trips/[id]/gps`, `POST /api/trips/[id]/watchdog/trigger`, dan `PATCH /api/watchdog/alerts/[id]/resolve`.
- [ ] Tambahkan method `scanOverdueTrips()` untuk dijalankan berkala oleh scheduler/cron (`jobs` tipe `OVERDUE_WATCHDOG`).
- [ ] Daftarkan di `src/server/container.ts` dan perbarui `src/lib/openapi.ts`.

### 4.2 Take Action — Frontend
- [ ] Hubungkan tombol **"Rekam GPS HP"** (dan opsional auto-ping periodik selama trip aktif) di [voyage-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-workspace.tsx) ke `POST /api/trips/[id]/gps`.
- [ ] Hubungkan tombol **"Demo Juri: Simulasi Kapal Terlambat Pulang"** ke `POST /api/trips/[id]/watchdog/trigger` (`isSimulated: true`).
- [ ] Hubungkan tombol **"Verifikasi Petugas: Kapal Sudah Bersandar"** dan **"Tandai Perlu Koordinasi / Eskalasi SAR"** di banner alarm [voyage-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-workspace.tsx#L317) ke `PATCH /api/watchdog/alerts/[id]/resolve`.

## 5. Improvisasi Teknis yang Direkomendasikan
* **Cooldown & Deduplication Alert (Redis):** Cegah cron/double-click mengirim puluhan pesan Telegram darurat untuk trip yang sama. Simpan lock `watchdog:alerted:{tripId}` di Redis (TTL 30–60 menit) kecuali dipaksa ulang oleh tombol demo.
* **Throttling / Offline Queue GPS di Browser:** Jangan kirim GPS setiap detik ke server; batasi pengiriman minimal tiap **5 menit** atau perpindahan **> 200 m**. Saat masuk *blank spot*, simpan koordinat sementara di `localStorage` dan kirim ulang saat sinyal pesisir kembali (*retry on `online` event*).
* **Cron Otomatis + Trigger Manual:** Jalankan `scanOverdueTrips()` lewat endpoint cron internal / scheduler setiap 5–10 menit (untuk produksi), sembari tetap mempertahankan trigger manual untuk demonstrasi penjurian.

## 6. Acceptance Criteria (Siap Code Freeze)
### Backend
- [ ] `POST /api/trips/[id]/gps` menyimpan koordinat valid dan memperbarui `lastKnownGps` pada trip aktif.
- [ ] `POST /api/trips/[id]/watchdog/trigger` mengecek ulang cuaca terbaru, mengubah status ke `OVERDUE`, membuat `watchdog_alerts`, dan mengirim peringatan + link Google Maps ke Telegram.
- [ ] `PATCH /api/watchdog/alerts/[id]/resolve` membatasi akses hanya `PETUGAS_DERMAGA` dan mencatat `verified_by` + `verified_at`.
- [ ] Seluruh endpoint terdokumentasi di `src/lib/openapi.ts`.

### Frontend
- [ ] Browser dapat merekam GPS HP ke server dan menampilkan link Google Maps akurat di Kartu Pelayaran Aktif.
- [ ] Banner alarm menampilkan tombol verifikasi Petugas Dermaga & eskalasi SAR yang tersimpan persisten di database.
