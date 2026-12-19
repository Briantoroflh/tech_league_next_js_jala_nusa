# Handover Modul 09: Agent Trace & Demo Sandbox (`agent-trace/` & `demo-sandbox/`)

## 1. Tujuan Modul
Menjamin transparansi kerja AI Agent bagi pengguna dan juri melalui **Panel Live Agent Trace**, serta menyediakan **Panel Simulasi Demo** agar seluruh skenario kritis dapat didemonstrasikan mulus dalam live demo 1-take (90 detik – 3 menit) dan mudah di-reset kembali.

## 2. Pemetaan Skema Database
Menggunakan tabel yang sudah tersedia di `src/server/db/jalanusa-schema.ts`:
* `agent_trace_logs` (`trace_id`, `session_id`, `trip_id`, `step_order`, `tool_name`, `status`: `PROCESSING | COMPLETED | WAITING_HITL | ALARM_ACTIVE | FAILED`, `payload_metadata`, `created_at`) — index `idx_trace_session`
* `jobs` & `job_traces` (opsional untuk audit eksekusi asinkron)

## 3. Kontrak API

### 3.1 `GET /api/agent-traces`
Mengambil log eksekusi AI Agent secara berurutan untuk ditampilkan di [live-agent-trace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/live-agent-trace.tsx).
* **Query Params:** `sessionId` (UUID, opsional) atau `tripId` (integer, opsional).
* **Response `200 OK`:**
```json
{
  "data": [
    {
      "traceId": 1,
      "sessionId": "uuid-session",
      "tripId": null,
      "stepOrder": 1,
      "toolName": "sync_fish_market_data()",
      "status": "COMPLETED",
      "payloadMetadata": {
        "title": "Auto-Sync Harga TPI & Musim",
        "detail": "Sinkron harga Tongkol & Cakalang (Rp 28.750/kg)."
      },
      "createdAt": "2026-12-19T04:10:02.000Z"
    }
  ]
}
```

### 3.2 `POST /api/demo/reset`
Menggantikan `resetDemoTrip()` lokal di [voyage-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-workspace.tsx#L211) untuk mengembalikan kondisi **akun demo** (`is_demo_account = true`) ke keadaan awal penjurian secara cepat dan aman.
* **Auth & Guard:** Wajib login pada akun demo (atau env `ALLOW_DEMO_RESET=true`); tolak `403 Forbidden` untuk akun produksi non-demo.
* **Aksi:** Bersihkan alert watchdog / trip simulasi milik akun demo, kembalikan 1 trip aktif demo (*KM Bahari 02 – Zona B*), 2 riwayat selesai, dan 1 log keberangkatan Telegram awal.

### 3.3 Integrasi 2 Tombol Simulasi Demo Juri
1. **"Simulasi Badai di Zona C/D":** Memanggil `GET /api/zones/weather?simulateStorm=true` dan `POST /api/trips/plan` dengan `simulateStorm: true` (Modul 03 & 05).
2. **"Simulasi Kapal Terlambat Pulang":** Memanggil `POST /api/trips/[id]/watchdog/trigger` dengan `isSimulated: true` dan koordinat pesisir demo `-7.0512, 106.4680` (Modul 07).

## 4. Take Action Terpisah (Backend vs Frontend)

### 4.1 Take Action — Backend
- [ ] Buat modul `src/server/modules/agent-trace/` mengikuti `AGENTS.md`:
  * `contract.ts` (`AgentTraceModuleContract`: `appendTrace(...)`, `getTracesBySession(sessionId)`, `getTracesByTrip(tripId)`)
  * `dto/`, `validation/`, `model/`, `repository.ts`, `service.ts`, `index.ts`
- [ ] Buat Route Handler tipis: `GET /api/agent-traces` dan `POST /api/demo/reset` (lengkapi guard khusus akun demo).
- [ ] Daftarkan `agentTraceService` di `src/server/container.ts` dan perbarui `src/lib/openapi.ts`.

### 4.2 Take Action — Frontend
- [ ] Hubungkan komponen [live-agent-trace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/live-agent-trace.tsx) di `/perencana` dan `/pelayaran` ke `GET /api/agent-traces` (berdasarkan `sessionId` hasil planning atau `tripId` aktif).
- [ ] Hubungkan tombol **"Reset Simulasi Demo"** di [voyage-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-workspace.tsx) ke `POST /api/demo/reset` diikuti refetch state trip aktif, riwayat, dan log Telegram.
- [ ] Pastikan kedua tombol simulasi demo (Badai Zona C/D & Kapal Terlambat Pulang) menampilkan badge jelas saat mode simulasi aktif.

## 5. Improvisasi Teknis yang Direkomendasikan
* **Real-Time Streaming via SSE + Redis Pub/Sub (Opsional):** Agar langkah di *Live Agent Trace* muncul satu per satu secara *live* tanpa menunggu seluruh `POST /api/trips/plan` selesai, tambahkan endpoint SSE `GET /api/agent-traces/stream?sessionId=...` (publish event via Redis Pub/Sub) dengan fallback otomatis ke polling/array `traces` dari response HTTP bila koneksi SSE terputus.
* **Retention Policy Log Demo:** Tambahkan pembersihan otomatis log `agent_trace_logs` yang lebih tua dari 7 hari (khusus `trip_id IS NULL`) agar tabel log tetap ramping.
* **Env Guard `ALLOW_DEMO_RESET`:** Pastikan endpoint `POST /api/demo/reset` hanya boleh menghapus/mereset record milik `users.is_demo_account = true` sehingga data pengguna lain 100% aman.

## 6. Acceptance Criteria (Siap Code Freeze)
### Backend
- [ ] `AgentTraceModuleContract` menyimpan seluruh event tool calling dari Modul 05, 06, 07, dan 08 secara berurutan.
- [ ] `GET /api/agent-traces` mendukung query by `sessionId` dan `tripId` serta terdokumentasi di `src/lib/openapi.ts`.
- [ ] `POST /api/demo/reset` mengembalikan akun demo ke kondisi siap demo dengan guard keamanan akun non-demo.

### Frontend
- [ ] Panel *Live Agent Trace* ter-update otomatis tanpa *refresh* halaman.
- [ ] Kedua tombol simulasi demo dan tombol *Reset Simulasi Demo* berfungsi stabil di hadapan juri.
