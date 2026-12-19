# Handover Modul 06: Active Voyage & Checklist (`voyages/`)

## 1. Tujuan Modul
Mengelola siklus hidup pelayaran setelah disetujui (HITL): penyimpanan jadwal, pembuatan ceklis bekal & alat tangkap interaktif, proses **Check-In Selesai Melaut** (+ input profit aktual), ringkasan Dashboard, serta arsip riwayat pelayaran dengan filter & paginasi.

## 2. Pemetaan Skema Database
Menggunakan tabel yang sudah tersedia di `src/server/db/jalanusa-schema.ts`:
* `trips` (`trip_id`, `vessel_id`, `captain_id`, `departure_port_id`, `target_zone_id`, `fuel_liters`, `ice_kg`, `planned_departure_at`, `estimated_return_at`, `overdue_tolerance_minutes`, `estimated_gross_revenue`, `status`: `DRAFT | APPROVED | IN_PROGRESS | COMPLETED | OVERDUE | CANCELLED`)
* `trip_target_fishes` (`trip_id`, `fish_id`)
* `checklist_items`, `fish_checklist_mappings`, `trip_checklists` (`trip_id`, `item_id`, `is_checked`, `checked_at`)
* `trip_checkins` (`trip_id`, `checked_in_by`, `actual_return_at`, `actual_profit`)

## 3. Tool Calling & Kontrak API
* **AI Tool 1:** `save_trip_and_checklist(plan)` (**WAJIB HITL** – dipanggil Modul 05).
* **AI Tool 2:** `complete_trip_and_learn(trip_id, profit)` (Nakhoda via *slider* Check-In atau *override* Petugas Dermaga).

### 3.1 `GET /api/trips/active`
Mengambil trip aktif (`APPROVED`, `IN_PROGRESS`, atau `OVERDUE`) untuk halaman `/pelayaran`, `/supplies-checklist`, dan preview di `/dashboard`.
* **Query Params:** `vesselId` (opsional).
* **Response `200 OK`:** Mengembalikan objek trip aktif (atau `null` bila semua kapal bersandar), termasuk `checklist[]`, `lastKnownGps`, `overdueAlert` (jika ada), `telegramLogs[]`, dan `progressPct`.

### 3.2 `PATCH /api/trips/[id]/checklist`
Memperbarui status centang satu item ceklis atau aksi massal **"Tandai semua siap"** (dibutuhkan [supplies-checklist-client.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/supplies-checklist-client.tsx)).
* **Request Body (single atau bulk):**
```json
{ "itemId": 1, "isChecked": true }
```
atau:
```json
{ "markAllReady": true }
```

### 3.3 `POST /api/trips/[id]/checkin`
Menutup pelayaran menjadi `COMPLETED`, menutup `watchdog_alerts` aktif (bila ada) ke `VERIFIED_ARRIVED`, mencatat `trip_checkins` (`checked_in_by`, `actual_profit`), memicu kalibrasi Modul 02, dan mengirim kabar selamat ke Telegram Posko (Modul 08).
* **Request Body:** `{ "actualProfit": 740000 }`

### 3.4 `GET /api/trips` & `GET /api/trips/[id]`
Mendukung filter lengkap pada [voyage-history-client.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-history-client.tsx):
* `GET /api/trips?range=30|90|all&vesselId=&status=&q=&page=1&pageSize=5`
* `GET /api/trips/[id]` — Detail pelayaran (rute GPS, durasi, konsumsi solar, profit aktual vs estimasi, checklist yang digunakan, log laporan Telegram).

### 3.5 `GET /api/dashboard/summary`
Mengisi kartu statistik di [dashboard-stats.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/dashboard/dashboard-stats.tsx) dan [active-voyage-preview.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/dashboard/active-voyage-preview.tsx) (total trip, tingkat keberhasilan, estimasi profit bulan ini, okupansi kapal, ringkasan trip aktif).

## 4. Take Action Terpisah (Backend vs Frontend)

### 4.1 Take Action — Backend
- [ ] Buat modul `src/server/modules/trips/` (atau `voyages/`) mengikuti `AGENTS.md`:
  * `contract.ts` (`TripModuleContract`: `createApprovedTrip`, `getActiveTrip`, `updateChecklist`, `completeTripAndLearn`, `listTrips`, `getTripById`, `getDashboardSummary`)
  * `dto/`, `validation/`, `model/`, `repository.ts`, `service.ts`, `index.ts`
- [ ] Generate `trip_checklists` otomatis dari relasi `fish_checklist_mappings` + item wajib `BEKAL`/`KESELAMATAN` dalam 1 transaksi DB bersama insert `trips`.
- [ ] Implementasikan `GET /api/trips/active`, `PATCH /api/trips/[id]/checklist`, `POST /api/trips/[id]/checkin`, `GET /api/trips`, `GET /api/trips/[id]`, dan `GET /api/dashboard/summary`.
- [ ] Pastikan `PETUGAS_DERMAGA` dapat melakukan *override* Check-In kapal milik nakhoda (`checked_in_by` tercatat sebagai Petugas Dermaga).
- [ ] Perbarui `src/server/container.ts` dan `src/lib/openapi.ts`.

### 4.2 Take Action — Frontend
- [ ] **Satukan inkonsistensi checklist:** Saat ini `/pelayaran` ([jalanusa-store.ts](file:///home/briantorofalah/projects/lomba_tech_league/src/lib/jalanusa-store.ts)) memakai 7 item dinamis (`BEKAL`, `ALAT_TANGKAP`, `KESELAMATAN`), sedangkan `/supplies-checklist` ([supplies-checklist-client.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/supplies-checklist-client.tsx) + [checklist.ts](file:///home/briantorofalah/projects/lomba_tech_league/src/lib/checklist.ts)) memakai 10 item statis. Hubungkan **keduanya** ke `GET /api/trips/active` dan `PATCH /api/trips/[id]/checklist`.
- [ ] Hubungkan *slider* Check-In, input Profit Aktual, dan tombol override Petugas Dermaga di [voyage-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-workspace.tsx) ke `POST /api/trips/[id]/checkin`.
- [ ] Hubungkan filter, pencarian, paginasi, dan panel detail di [voyage-history-client.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-history-client.tsx) ke `GET /api/trips` dan `GET /api/trips/[id]`.
- [ ] Hubungkan [dashboard-stats.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/dashboard/dashboard-stats.tsx) dan [active-voyage-preview.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/dashboard/active-voyage-preview.tsx) ke `GET /api/dashboard/summary`.

## 5. Improvisasi Teknis yang Direkomendasikan
* **Optimistic UI + Rollback pada Ceklis:** Saat nakhoda mencentang item di HP dengan sinyal lemah, update state UI seketika lalu panggil `PATCH /api/trips/[id]/checklist`; bila gagal, kembalikan status sebelumnya + tampilkan toast retry.
* **Cache Ringkasan Dashboard (Redis):** Cache `GET /api/dashboard/summary` per user/role (`dashboard:summary:{scope}`, TTL 60 detik) dan *invalidate* otomatis saat trip baru disetujui atau Check-In selesai.
* **Validasi Lunak (*Soft Warning*) Profit Aktual:** Jika user menginput `actualProfit` jauh di luar kewajaran (mis. > 3× estimasi atau 0), tampilkan konfirmasi ringan sebelum slider Check-In menutup perjalanan.
* **Pagination Cursor/Offset Terindeks:** Pastikan filter `GET /api/trips` memanfaatkan index `idx_trips_active_return` agar tetap cepat saat data riwayat bertambah.

## 6. Acceptance Criteria (Siap Code Freeze)
### Backend
- [ ] `save_trip_and_checklist()` membuat record `trips`, `trip_target_fishes`, dan `trip_checklists` dalam 1 transaksi atomik.
- [ ] `POST /api/trips/[id]/checkin` menutup trip ke `COMPLETED`, mematikan alert Watchdog terbuka, memicu kalibrasi Modul 02, dan mengirim notifikasi Telegram pulang.
- [ ] `GET /api/trips` mendukung filter rentang waktu, kapal, status, pencarian teks, dan paginasi.
- [ ] Seluruh endpoint terdokumentasi di `src/lib/openapi.ts`.

### Frontend
- [ ] Ceklis di `/pelayaran` dan `/supplies-checklist` selalu sinkron dari sumber database yang sama.
- [ ] Halaman `/riwayat` dan `/dashboard` menampilkan data riil dari API (bukan array statis `voyages` / `stats`).
- [ ] Slider Check-In dan tombol override Petugas Dermaga langsung memperbarui status pelayaran & riwayat.
