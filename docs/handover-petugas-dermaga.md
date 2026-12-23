# Handover Fitur: Role Petugas Dermaga (`PETUGAS_DERMAGA`)

> **Status:** Siap dikerjakan (Handover Spesifikasi & Panduan Implementasi)  
> **Scope Utama:** Sidebar role-based, penamaan ulang halaman *Profil Kapal* → *Pengelolaan Kapal*, dan perombakan Dashboard Petugas Dermaga dengan layout **piramid terbalik** (informasi general di atas → informasi paling detail di bawah).

---

## 1. Ringkasan Kebutuhan Produk

1. **Sidebar Khusus Petugas Dermaga**
   - Saat role aktif adalah `PETUGAS_DERMAGA` (`"petugas"` di store lokal), sidebar **hanya** menampilkan **2 menu**:
     1. **Dashboard** (`/dashboard`)
     2. **Pengelolaan Kapal** (`/profil-kapal`) — menggantikan label `"Profil Kapal"` saat role aktif adalah Petugas Dermaga.
   - Menu lain (*Perencana Melaut*, *Pelayaran Aktif*, *Checklist Bekal*, *Riwayat Pelayaran*) disembunyikan dari sidebar dan `MobileBottomNav` khusus untuk Petugas Dermaga.
   - Untuk role `NELAYAN` (`"nakhoda"`), menu tetap seperti kondisi saat ini (label tetap `"Profil Kapal"`).

2. **Dashboard Petugas Dermaga Lebih Informatif (Piramid Terbalik)**
   - **Paling atas (General / Eksekutif):** Status keselamatan armada secara keseluruhan dan KPI agregat.
   - **Tengah-atas (Prioritas Operasional):** Daftar sinyal alert untuk setiap nelayan/kapal yang berlayar melebihi estimasi waktu pulang (ETA) + peta zona cuaca & kondisi muara.
   - **Tengah-bawah (Monitoring Aktif):** Daftar lengkap nelayan & kapal yang sedang aktif berlayar beserta progress ETA, posisi GPS terakhir, dan aksi cepat.
   - **Paling bawah (Paling Detail / Audit):** Log laporan Telegram Posko, riwayat alert/verifikasi terbaru, dan ringkasan detail armada.

---

## 2. Kondisi Codebase Saat Ini (Temuan Audit)

| Area | File | Kondisi Saat Ini | Gap / Yang Perlu Diubah |
| --- | --- | --- | --- |
| Sidebar & Mobile Nav | [sidebar.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/components/sidebar.tsx) | `getVisibleNav("petugas")` menampilkan semua 6 menu; `MobileBottomNav` hanya mendukung `grid-cols-4` atau `grid-cols-6`. | Ubah `getVisibleNav` untuk `petugas` agar hanya return `/dashboard` dan `/profil-kapal` (dengan label `"Pengelolaan Kapal"` / `shortLabel: "Kelola Kapal"` atau `"Kapal"`). Tambahkan `grid-cols-2` pada `MobileBottomNav`. |
| Halaman Profil / Pengelolaan Kapal | [page.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/app/(workspace)/profil-kapal/page.tsx) & [vessel-management-client.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/vessel-management-client.tsx) | Judul header statis `"Profil Kapal & Posko"`. Fitur CRUD kapal sudah aktif untuk `PETUGAS_DERMAGA`. | Buat header/judul dinamis sesuai role (`"Pengelolaan Kapal"` untuk `PETUGAS_DERMAGA`, `"Profil Kapal & Posko"` untuk `NELAYAN`). |
| Entry Dashboard | [dashboard-client.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/dashboard-client.tsx) | Memanggil `fetchDashboardSummary()` tetapi **belum** mem-pass `dashboardSummary` ke `<AdminPoskoDashboard />`. | Kirim data API (atau fetch di dalam dashboard petugas) dan sambungkan dialog pasang surut muara jika dibutuhkan. |
| Komponen Dashboard Petugas | [admin-posko-dashboard.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/components/dashboard/admin-posko-dashboard.tsx) | Masih memakai **data demo/hardcoded** (`fleetRows` berisi 1 kapal store + 2 kapal statis), log Telegram dari client store lokal, belum ada list alert overdue terpisah, dan belum berurutan piramid terbalik. | Refactor menjadi komponen modular yang mengonsumsi API backend nyata dan mengikuti struktur 4-tier piramid terbalik. |
| Role Switcher & Session | [vessel-session-provider.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/vessel-session-provider.tsx) & [profile-switcher.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/profile-switcher.tsx) | Menyinkronkan `activeRole` (`"NELAYAN"` / `"PETUGAS_DERMAGA"`) ke store `jalanusa-store.ts` (`"nakhoda"` / `"petugas"`). | Sudah baik; pastikan saat switch role dari halaman yang disembunyikan, UX tetap mulus (opsional redirect ke `/dashboard`). |

---

## 3. Rancangan Sidebar & Navigasi

Perubahan di [sidebar.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/components/sidebar.tsx):

- **Role `petugas` (`PETUGAS_DERMAGA`)**
  - Menu yang tampil:
    - `{ href: "/dashboard", label: "Dashboard", shortLabel: "Beranda", Icon: IconDashboard }`
    - `{ href: "/profil-kapal", label: "Pengelolaan Kapal", shortLabel: "Kapal", Icon: IconWheel }`
  - `MobileBottomNav`: ubah logika kolom grid menjadi:
    - `navItems.length <= 2` → `grid-cols-2`
    - `navItems.length <= 4` → `grid-cols-4`
    - selainnya → `grid-cols-6`
- **Role `nakhoda` (`NELAYAN`)**
  - Tetap menampilkan menu yang saat ini terlihat untuk nelayan (tidak berubah), dengan label `"Profil Kapal"`.

> **Catatan Route Akses Langsung:** Tentukan apakah Petugas Dermaga tetap boleh membuka `/pelayaran` dan `/riwayat` lewat tombol deep-link dari dashboard (mis. *"Lihat Detail Pelayaran"*), atau semua detail dibuka melalui modal/drawer di `/dashboard`.

---

## 4. Arsitektur Layout Dashboard — Piramid Terbalik

Alur scroll dari atas ke bawah (**General → Operasional → Detail**):

```mermaid
flowchart TD
    T1["Tier 1 — Ringkasan General (Above the Fold)<br/>Banner Status Posko + 6 Kartu KPI Armada & Keamanan"]
    T2["Tier 2 — Prioritas Alert & Situasi Laut<br/>List Sinyal Alert Overdue (ETA Terlampaui) + Peta Zona & Cuaca/Pasang Surut"]
    T3["Tier 3 — Monitoring Nelayan Aktif Berlayar<br/>Search & Filter + Tabel/List Progres ETA, GPS Terakhir & Aksi Sandar"]
    T4["Tier 4 — Informasi Paling Detail (Bawah Scroll)<br/>Log Telegram Posko + Audit Alert/Resolusi + Ringkasan Data Armada"]

    T1 --> T2 --> T3 --> T4
```

### Detail Tiap Tier & Komponen yang Disarankan

Semua file baru wajib menggunakan **`kebab-case`** (misalnya di `src/client/components/dashboard/officer/`):

#### Tier 1 — General / Ringkasan Eksekutif
- **`officer-status-banner.tsx`**
  - Status posko global: `Aman & Terkendali`, `Perhatian (N Kapal Mendekati ETA)`, atau `Darurat (N Kapal Melebihi Estimasi)`.
  - Informasi `lastUpdated`, nama pelabuhan pantauan, dan tombol aksi cepat:
    - **Scan Watchdog Sekarang** (`POST /api/watchdog/scan`)
    - **Refresh Data**
    - **Pengelolaan Kapal** (`Link` ke `/profil-kapal`)
- **`officer-kpi-grid.tsx`** (dari `GET /api/dashboard/summary` + data agregat)
  - Total Kapal Terdaftar (`totalVessels`)
  - Sedang Aktif Berlayar (`vesselsAtSea` / `activeTrips` + % okupansi `vesselOccupancyPct`)
  - Alert Melebihi Estimasi (`overdueTrips` — highlight merah jika `> 0`)
  - Sandar Aman / Selesai (`completedTrips` & `successRatePct`)
  - Estimasi Untung Bulan Ini (`estimatedProfitThisMonth`)
  - Realisasi Untung Bulan Ini (`actualProfitThisMonth`)

#### Tier 2 — Sinyal Alert Overdue & Situasi Laut
- **`officer-overdue-alerts-panel.tsx`** *(inti permintaan user)*
  - Menampilkan daftar **semua** nelayan/kapal yang berlayar melebihi estimasi pelayaran (`OVERDUE` / alert `OPEN` & `ESCALATED_SAR`).
  - Urutkan dari yang **paling lama terlambat**.
  - Informasi per item alert:
    - Nama nelayan/nakhoda & nama kapal + kode trip (`#JN-YYYY-XXX`)
    - Zona tujuan & pelabuhan keberangkatan
    - Estimasi pulang (ETA) vs durasi keterlambatan (`+X jam Y menit`)
    - Status alert (`OPEN` / `ESCALATED_SAR`) + badge `Simulasi` bila `isSimulated === true`
    - Cuaca saat alert dipicu (`waveHeightM`, `windSpeedKnots`, `safetyStatus`)
    - Koordinat GPS terakhir + waktu tercatat (tautan ke Google Maps / fokus di peta)
  - Aksi cepat per item:
    - **Verifikasi Sudah Sandar** (`PATCH /api/watchdog/alerts/[id]/resolve` dengan `VERIFIED_ARRIVED` atau `POST /api/trips/[id]/checkin`)
    - **Eskalasi SAR** (`PATCH /api/watchdog/alerts/[id]/resolve` dengan `ESCALATED_SAR`)
    - **Lihat Detail** (buka drawer/modal detail trip)
  - Empty state informatif jika tidak ada alert overdue: *"Semua nelayan berada dalam estimasi jadwal pelayaran."*
- **Split Grid Peta & Kondisi Laut**
  - Kiri: **`WeatherMapCard`** yang sudah ada ([weather-map-card.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/components/dashboard/weather-map-card.tsx)) menampilkan status zona & cuaca.
  - Kanan: Kartu ringkas **Kondisi Cuaca & Pasang Surut Muara** (gunakan data `tideAnalysis` + tombol buka dialog grafik 24 jam yang sudah ada di [dashboard-client.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/dashboard-client.tsx)).

#### Tier 3 — Daftar Nelayan & Kapal Aktif Berlayar
- **`officer-active-voyages-list.tsx`**
  - Menampilkan seluruh trip berstatus `IN_PROGRESS` dan `OVERDUE` lintas armada.
  - Kontrol filter di atas list/tabel:
    - Pencarian (nama nakhoda, nama kapal, kode trip)
    - Filter status: `Semua`, `Berlayar Normal`, `Mendekati ETA` (≤ 60 menit), `Melebihi ETA`
    - Filter pelabuhan asal (jika multi-pelabuhan)
  - Kolom / informasi per baris:
    - Nakhoda & Kapal + kode trip
    - Zona & target ikan
    - Jadwal (`plannedDepartureAt` → `estimatedReturnAt`) + **progress bar waktu**
    - Status sinyal GPS terakhir (waktu update terakhir; tandai jika sudah lama tidak update)
    - Perkiraan untung bersih & bekal (checklist ready/total jika tersedia)
    - Aksi: `Konfirmasi Sudah Sandar`, `Trigger Watchdog` (untuk simulasi/demo jika diperlukan), `Lihat Detail`

#### Tier 4 — Informasi Paling Detail (Bawah Scroll)
- **`officer-detail-logs-panel.tsx`**
  - **Log Notifikasi Telegram Posko**: daftar pesan `DEPARTURE`, `ARRIVAL`, `OVERDUE_ALERT` lengkap dengan status pengiriman (`SENT` / `FAILED`), timestamp, nama kapal, dan isi ringkas. Filter tab per tipe pesan.
  - **Riwayat Resolusi Alert & Audit Trip Terbaru**: catatan verifikasi kepulangan oleh petugas (`checkedInByName`, `isOfficerOverride`, `verificationNotes`, delta untung estimasi vs aktual).
  - **Ringkasan Kesiapan Armada**: tabel ringkas/tautan cepat menuju **Pengelolaan Kapal** (`/profil-kapal`).

---

## 5. Integrasi Backend & API

### Endpoint yang Sudah Ada (Siap Dipakai)
- `GET /api/dashboard/summary` — KPI agregat armada & trip.
- `GET /api/trips?status=...&vesselId=...&q=...&page=...&pageSize=...` — daftar trip lintas armada untuk `PETUGAS_DERMAGA`.
- `GET /api/trips/[id]` — detail lengkap trip (termasuk checklist, GPS, alert, log Telegram).
- `POST /api/trips/[id]/checkin` — konfirmasi sandar/kepulangan (officer override).
- `POST /api/trips/[id]/watchdog/trigger` — pemicu simulasi alert overdue.
- `POST /api/watchdog/scan` — pemindaian manual/cron untuk mendeteksi trip overdue (sudah mengizinkan `PETUGAS_DERMAGA`).
- `PATCH /api/watchdog/alerts/[id]/resolve` — verifikasi `VERIFIED_ARRIVED` atau `ESCALATED_SAR` (khusus `PETUGAS_DERMAGA`).
- `GET /api/zones/weather` — data cuaca zona laut.
- `GET /api/vessels`, `POST /api/vessels`, `PATCH/DELETE /api/vessels/[id]` — CRUD pengelolaan kapal.

### Gap Backend yang Perlu Ditambahkan
Saat ini `GET /api/trips` ([trip-list-dto.ts](file:///home/briantorofalah/projects/lomba_tech_league/src/server/modules/trips/dto/trip-list-dto.ts)) **belum** menyertakan koordinat GPS terakhir, detail `watchdogAlerts` (`alertId`, `resolutionStatus`, `waveHeightM`, `windSpeedKnots`, `safetyStatus`, `verificationNotes`, `isSimulated`), maupun daftar log Telegram terbaru lintas armada.

**Rekomendasi Endpoint Baru (Pilih salah satu pendekatan):**
- **Opsi A (Direkomendasikan — 1 fetch ringkas & cepat untuk dashboard):**
  - Tambahkan endpoint khusus `GET /api/dashboard/officer-overview` (khusus `PETUGAS_DERMAGA`, return `403` jika role lain).
  - Mengembalikan:
    - `summary`: `DashboardSummaryDto`
    - `overdueAlerts`: array alert overdue lengkap dengan info trip, kapal, nakhoda, durasi keterlambatan, cuaca, dan GPS terakhir
    - `activeVoyages`: array seluruh trip `IN_PROGRESS` & `OVERDUE` dengan GPS terakhir, progress ETA, dan `alertId` aktif (jika ada)
    - `recentTelegramLogs`: array notifikasi Telegram terbaru lintas armada
    - `recentResolvedAlerts`: array alert yang baru diverifikasi/dieskalasi (untuk Tier 4 audit)
- **Opsi B (Granular):**
  - Tambah `GET /api/watchdog/alerts?status=OPEN&page=1&pageSize=20` dan `GET /api/notifications/telegram?type=...` secara terpisah.

### Wajib Ikuti Aturan Arsitektur `AGENTS.md`
1. **Penamaan file wajib `kebab-case`** di seluruh direktori project.
2. **Modular Monolith di `src/server/modules/<nama-modul>/`**:
   - Pisahkan file ke subfolder `model/`, `validation/`, dan `dto/` sesuai tanggung jawab. Jangan menumpuk semua dalam satu file.
   - Komunikasi antar modul **hanya lewat `contract.ts`** (`import type`) dan **constructor dependency injection** di [container.ts](file:///home/briantorofalah/projects/lomba_tech_league/src/server/container.ts).
   - Route Handler di `src/app/api/**` tetap tipis (auth, validasi Zod, panggil `container.*`, kembalikan HTTP response).
3. **Dokumentasi Swagger / OpenAPI wajib diperbarui**:
   - Setiap kali menambah atau mengubah endpoint backend, perbarui [openapi.ts](file:///home/briantorofalah/projects/lomba_tech_league/src/lib/openapi.ts) dalam perubahan yang sama agar `/api/openapi` dan `/api-docs` tetap akurat.

---

## 6. Urutan Pengerjaan yang Disarankan

1. **Sidebar & Penamaan Halaman**
   - Update `src/client/components/sidebar.tsx` (filter menu + label `"Pengelolaan Kapal"` + `grid-cols-2` di mobile).
   - Update judul header `/profil-kapal` agar dinamis berdasarkan `activeRole`.
2. **Kontrak & Backend Dashboard Petugas**
   - Tambah DTO, method contract/service/repository sesuai `AGENTS.md`.
   - Wire dependency di `src/server/container.ts`.
   - Buat Route Handler tipis (mis. `src/app/api/dashboard/officer-overview/route.ts`).
   - Perbarui `src/lib/openapi.ts`.
3. **Client API Layer**
   - Tambah helper fetch & tipe di `src/client/lib/` (mis. `officer-dashboard-api.ts`).
4. **Komponen Dashboard Piramid Terbalik**
   - Bangun komponen Tier 1 → Tier 4 secara bertahap.
   - Ganti isi hardcoded di `admin-posko-dashboard.tsx` dengan data real API + loading skeleton + error/empty state + refresh manual/polling opsional.
5. **Verifikasi & Uji**
   - Uji switch role `NELAYAN` ↔ `PETUGAS_DERMAGA` di desktop & mobile.
   - Uji kondisi: 0 alert overdue, ≥ 1 alert overdue (normal & simulasi), aksi `Verifikasi Sudah Sandar`, `Eskalasi SAR`, dan `Scan Watchdog`.
   - Cek `/api-docs` untuk memastikan endpoint baru terdokumentasi dengan benar.
   - Jalankan `npm run lint` dan `npm run build` (atau typecheck).

---

## 7. Pertanyaan / Keputusan Terbuka untuk Dikonfirmasi

- [ ] **Akses URL langsung:** Jika Petugas Dermaga membuka `/perencana`, `/pelayaran`, `/supplies-checklist`, atau `/riwayat` langsung lewat URL, apakah tetap diizinkan (misalnya sebagai halaman detail dari dashboard) atau di-redirect ke `/dashboard`?
- [ ] **Realtime / Polling:** Apakah dashboard petugas cukup refresh manual + auto-fetch saat dibuka, atau perlu polling berkala (misalnya setiap 30–60 detik)?
- [ ] **Aksi Simulasi di Dashboard:** Apakah tombol *"Coba Simulasi Telat"* tetap ditampilkan di dashboard petugas (untuk keperluan demo/lomba) atau dipindah ke area khusus demo?
