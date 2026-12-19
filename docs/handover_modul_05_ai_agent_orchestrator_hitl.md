# Handover Modul 05: AI Agent Orchestrator & HITL (`agent-orchestrator/`)

## 1. Tujuan Modul
Mengatur eksekusi AI Agent secara otonom (*Task Decomposition* & *Tool Calling*) dari satu klik tombol **"Tanya AI: Cari Lokasi & Ikan"**, lalu **berhenti secara ketat di gerbang Human-in-the-Loop (HITL)** sebelum jadwal disimpan atau notifikasi Telegram dikirim.

## 2. Alur Task Decomposition (4 Subtugas Berurutan)
1. Hitung radius jangkauan BBM dari Profil Kapal (Modul 01) & input modal.
2. Panggil `sync_fish_market_data()` (Modul 02) untuk harga TPI & musim ikan terbaru.
3. Panggil `get_marine_weather(zones)` (Modul 03) untuk menyaring zona aman/waspada/bahaya.
4. Panggil `calculate_trip_profit(fuel, ice, zone)` (Modul 04) dan susun peringkat 2–3 opsi terbaik → **BERHENTI (`WAITING_HITL`)**.

## 3. Gerbang Persetujuan Manusia (HITL)
* Agen **wajib berhenti** dan menampilkan ringkasan rencana pilihan (zona, ombak, target ikan, estimasi untung, serta pratinjau pesan Telegram Posko).
* Opsi Nakhoda / Petugas Dermaga:
  * **"Setujui Rencana Melaut"** → Memanggil `POST /api/trips/approve` (atau `POST /api/trips`) yang menjalankan `save_trip_and_checklist(plan)` (Modul 06) dan `send_posko_telegram(trip_id, "DEPARTURE")` (Modul 08).
  * **"Ubah Modal"** → Kembali ke input modal untuk hitung ulang.
  * **"Batalkan"** → Menghentikan alur tanpa menulis ke tabel `trips` atau mengirim Telegram.

## 4. Kontrak API
### 4.1 `POST /api/trips/plan`
Menjalankan 4 subtugas AI secara berurutan, mencatat log `agent_trace_logs` (dan `jobs`/`job_traces`), lalu berhenti pada status `WAITING_HITL`.
* **Auth:** Wajib login.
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
* **Response `200 OK`:**
```json
{
  "data": {
    "sessionId": "uuid-session-trace",
    "status": "WAITING_HITL",
    "recommendedZoneId": 2,
    "returnEta": "12:30",
    "maxRadiusKm": 44,
    "zones": [],
    "telegramPreview": "[LAPORAN KEBERANGKATAN - JALANUSA] ...",
    "traces": []
  }
}
```

### 4.2 `POST /api/trips` *(atau `POST /api/trips/approve`)*
Gerbang HITL untuk menyetujui rencana pilihan. Wajib menerima `sessionId` hasil `POST /api/trips/plan` dan `selectedZoneId` (serta opsional header `Idempotency-Key`).
* **Auth:** Wajib login.
* **Alur Transaksi:** Validasi `selectedZoneId` aman (`!= MERAH_BAHAYA`) & `reachable` → panggil Modul 06 simpan trip + generate checklist → panggil Modul 08 kirim laporan `DEPARTURE` ke Telegram Posko → catat trace `COMPLETED` → kembalikan detail trip aktif + teks ringkasan siap salin **WA Keluarga**.

## 5. Take Action Terpisah (Backend vs Frontend)

### 5.1 Take Action — Backend
- [ ] Buat modul orkestrator `src/server/modules/agent-orchestrator/` mengikuti `AGENTS.md`:
  * Inject `VesselModuleContract`, `MarketSyncModuleContract`, `MarineWeatherModuleContract`, `TripModuleContract`, `NotificationModuleContract`, dan `AgentTraceModuleContract` melalui Constructor DI.
- [ ] Implementasikan `runPlanningWorkflow()` (`POST /api/trips/plan`) yang mencatat setiap langkah (`PROCESSING` → `COMPLETED` → `WAITING_HITL` / `FAILED`) ke `agent_trace_logs`.
- [ ] Implementasikan `approvePlannedTrip()` (`POST /api/trips` / `/api/trips/approve`) yang menjaga aturan HITL (tidak pernah menyimpan sebelum endpoint approve dipanggil).
- [ ] Buat Route Handler tipis dan perbarui `src/lib/openapi.ts`.

### 5.2 Take Action — Frontend
- [ ] Ganti simulasi `setTimeout` berurutan (`agentPhase 1..3`) di [planner-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/planner-workspace.tsx#L121) dengan pemanggilan nyata `POST /api/trips/plan`.
- [ ] Hubungkan tombol **"Setujui Rencana Melaut"** ke `POST /api/trips` (ganti `approveAndStartTrip` lokal di `jalanusa-store.ts`).
- [ ] Render daftar `traces` dan `telegramPreview` dari response backend ke panel **Live Agent Trace** dan kartu pratinjau Telegram.
- [ ] Disable tombol *"Setujui Rencana Melaut"* selama request berlangsung (cegah double submit) dan tampilkan tombol *"Lihat Pelayaran Aktif"* begitu sukses.

## 6. Improvisasi Teknis yang Direkomendasikan
* **Idempotency-Key + Redis Lock:** Cegah *double-click* tombol *"Setujui Rencana Melaut"* membuat 2 trip duplikat atau mengirim 2 pesan Telegram. Simpan key `approve:lock:{sessionId}` di Redis (TTL 5 menit) / unik constraint DB.
* **Penyimpanan Draft Plan Sementara (Redis):** Simpan snapshot hasil `POST /api/trips/plan` di Redis (`trip:plan:{sessionId}`, TTL 30 menit) sehingga saat nakhoda menekan *"Setujui"*, backend langsung memverifikasi draft resmi tanpa percaya angka profit yang dikirim ulang dari browser (anti-tampering).
* **Observabilitas via Tabel `jobs` & `job_traces`:** Setiap eksekusi `POST /api/trips/plan` dicatat sebagai job `TRIP_PLANNING` sehingga mudah diaudit saat debugging/penjurian.
* **Handling Partial Failure:** Jika API Telegram gagal sesaat setelah trip tersimpan di DB, trip tetap `APPROVED`/`IN_PROGRESS`, status notifikasi tercatat `FAILED`, dan response tetap memberi tahu UI agar proses tidak gagal total.

## 7. Acceptance Criteria (Siap Code Freeze)
### Backend
- [ ] AI tidak pernah menyimpan jadwal atau mengirim pesan Telegram sebelum `POST /api/trips` (HITL approve) dipanggil.
- [ ] Seluruh 4 subtugas tereksekusi berurutan dan log-nya tersimpan di `agent_trace_logs`.
- [ ] Draft plan tidak dapat disetujui dua kali (idempoten).
- [ ] Kontrak API terdokumentasi di `src/lib/openapi.ts`.

### Frontend
- [ ] Klik **"Tanya AI: Cari Lokasi & Ikan"** memicu alur real ke backend dan mengisi *Live Agent Trace* tanpa `setTimeout` tiruan.
- [ ] Klik **"Ubah Modal"** atau **"Batalkan"** tidak membuat record baru di database maupun mengirim Telegram.
