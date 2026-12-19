# Handover Modul 02: Fish Market & Calibration (`market-sync/`)

## 1. Tujuan Modul
Menggantikan Admin Dashboard manual dengan menyediakan mekanisme **Sinkronisasi Pasar Otomatis (AI Auto-Sync)** untuk harga harian TPI & kalender musim ikan, serta menyimpan hasil kalibrasi mandiri (*self-updating*) dari profit aktual nelayan.

## 2. Ruang Lingkup (In-Scope & Out-of-Scope)
* **In-Scope:**
  * Menarik data harga harian TPI dan kalender musim ikan secara otomatis dari *mock* API / dataset JSON sintetis.
  * Menyediakan fungsi pembaruan/pembacaan bobot kalibrasi estimasi tangkapan per zona dari data profit aktual saat Check-In pulang.
  * Menyediakan *timestamp* sinkronisasi terakhir agar tampil di UI Perencana, Dashboard, dan *Live Agent Trace*.
* **Out-of-Scope:**
  * Admin Dashboard manual / CRUD input harga TPI satu per satu.
  * Fitur lelang ikan atau transaksi jual-beli.

## 3. Pemetaan Skema Database
Menggunakan tabel yang sudah tersedia di `src/server/db/jalanusa-schema.ts`:
* `fish_species` (`fish_id`, `common_name`)
* `fish_market_prices` (`price_id`, `fish_id`, `port_id`, `price_per_kg`, `effective_date`, `data_source`, `synced_at`)
* `zone_fish_seasons` (`zone_id`, `fish_id`, `month_number`, `baseline_catch_kg`)
* View `v_zone_profit_calibration` (`zone_id`, `completed_trips_count`, `avg_actual_profit`, `avg_estimated_net_profit`)

## 4. Kontrak API & Tool Calling
* **AI Tool:** `sync_fish_market_data()` (Otomatis, tanpa kendali manusia).

### 4.1 `POST /api/market/sync`
Menjalankan sinkronisasi otomatis harga harian TPI & musim ikan (idempoten per tanggal efektif & dermaga).
* **Auth:** Wajib login (atau dipanggil internal oleh Modul 05 `agent-orchestrator`).
* **Request Body (opsional):** `{ "portId": 1, "force": false }`
* **Response `200 OK`:**
```json
{
  "data": {
    "syncedAt": "2026-12-14T04:00:00+07:00",
    "portId": 1,
    "portName": "TPI Pelabuhanratu",
    "source": "dataset-sintetis-pipp-kkp",
    "updatedCount": 6,
    "season": "Musim Barat / Peralihan",
    "commodities": [
      {
        "fishId": 1,
        "commonName": "Tongkol",
        "pricePerKg": 28750,
        "baselineCatchKg": 40,
        "effectiveDate": "2026-12-14"
      }
    ]
  }
}
```

### 4.2 `GET /api/market/prices`
Mengambil daftar harga TPI terbaru beserta faktor kalibrasi zona aktif untuk UI Perencana & Dashboard.
* **Query Params:** `portId` (opsional), `zoneId` (opsional), `month` (opsional `1-12`).
* **Response `200 OK`:** Mengembalikan daftar komoditas, harga per kg, `baselineCatchKg`, `calibrationFactor` per zona (dihitung dari `v_zone_profit_calibration`), dan `lastSyncedAt`.

## 5. Mekanisme Self-Updating
* Ketika Modul 06 (`voyages`) menyelesaikan `complete_trip_and_learn(trip_id, profit)`, data `trip_checkins.actual_profit` otomatis memperbarui agregat view `v_zone_profit_calibration`.
* `MarketSyncService` menghitung faktor koreksi terkendali (mis. clamped `0.70` – `1.35` dengan bobot *moving average* `0.65 * prev + 0.35 * ratio` seperti logika di frontend `jalanusa-store.ts`) untuk dikonsumsi Modul 04 (`trip-planner`).

## 6. Take Action Terpisah (Backend vs Frontend)

### 6.1 Take Action — Backend
- [ ] Lengkapi modul `src/server/modules/market-sync/` (saat ini folder sudah ada) mengikuti arsitektur Modular Monolith `AGENTS.md`:
  * `contract.ts` (`MarketSyncModuleContract`: `syncMarketData(portId?, force?)`, `getLatestPrices(portId?)`, `getZoneCalibrationFactors()`)
  * `dto/`, `validation/`, `model/`, `repository.ts`, `service.ts`, `index.ts`
- [ ] Siapkan dataset JSON sintetis berbasis referensi PIPP KKP / Satu Data KKP dan upsert idempoten ke `fish_market_prices` & `zone_fish_seasons`.
- [ ] Buat Route Handler tipis: `src/app/api/market/sync/route.ts` (`POST`) dan `src/app/api/market/prices/route.ts` (`GET`).
- [ ] Daftarkan `marketSyncService` di `src/server/container.ts`.
- [ ] Perbarui dokumentasi OpenAPI di `src/lib/openapi.ts`.

### 6.2 Take Action — Frontend
- [ ] Ganti konstanta harga statis `tpiPricePerKg` & `baseCatchKg` di `src/lib/demo-data.ts` yang dipakai [planner-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/planner-workspace.tsx) dengan data dari `GET /api/market/prices`.
- [ ] Hapus ketergantungan pada `zoneCalibration` di `localStorage` ([jalanusa-store.ts](file:///home/briantorofalah/projects/lomba_tech_league/src/lib/jalanusa-store.ts)); tampilkan badge persentase kalibrasi profit aktual langsung dari API.
- [ ] Hubungkan badge status *"AI Auto-Sync Harga TPI"* di [system-status.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/landing/system-status.tsx) agar menampilkan `lastSyncedAt` terbaru (tidak lagi hardcoded `online`).

## 7. Improvisasi Teknis yang Direkomendasikan
* **Caching Harga & Kalibrasi dengan Redis:** Cache hasil `GET /api/market/prices` dan `syncMarketData` per `portId` + tanggal (`market:prices:{portId}:{yyyy-mm-dd}`, TTL 1–6 jam) agar setiap klik *"Tanya AI"* tidak melakukan query/upsert berulang ke database.
* **Lock Anti-Stampede (Redis / In-Memory):** Saat `POST /api/market/sync` dipanggil bersamaan oleh banyak request, gunakan lock singkat (mis. 30 detik) agar sinkronisasi eksternal hanya berjalan sekali.
* **Invalidation Otomatis Pasca Check-In:** Saat Modul 06 selesai Check-In pulang (`complete_trip_and_learn`), *invalidate* key cache kalibrasi zona terkait agar rekomendasi trip berikutnya langsung memakai faktor kalibrasi baru.
* **Scheduled Job Sinkronisasi Harian:** Manfaatkan tabel `jobs` (`job_type = 'AUTO_SYNC_MARKET'`) untuk cron harian (mis. 03:30 WIB sebelum jam berangkat nelayan).
* **Fallback Dataset Lokal:** Jika sumber eksternal gagal/timeout, otomatis gunakan harga terakhir di `fish_market_prices` atau seed JSON lokal sambil menandai `source: "fallback-cache"`.

## 8. Acceptance Criteria (Siap Code Freeze)
### Backend
- [ ] `sync_fish_market_data()` berjalan otomatis & idempoten tanpa duplikasi data harian.
- [ ] `GET /api/market/prices` mengembalikan harga TPI, musim ikan, dan faktor kalibrasi zona dari database.
- [ ] Setelah Check-In pulang dengan profit aktual, nilai `v_zone_profit_calibration` / faktor kalibrasi zona terbukti berubah.
- [ ] Seluruh endpoint baru terdokumentasi di `src/lib/openapi.ts`.

### Frontend
- [ ] Harga ikan & persentase kalibrasi di `/perencana` tampil dari data API backend (bukan hardcoded `demo-data.ts`).
- [ ] Timestamp sinkronisasi terakhir tampil di UI *Live Agent Trace* dan panel status sistem.
