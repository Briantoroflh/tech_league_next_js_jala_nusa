# Handover Modul 08: Notification & Messaging (`notifications/`)

## 1. Tujuan Modul
Mengelola seluruh komunikasi eksternal JalaNusa secara gratis: pengiriman laporan ke **1 Grup Posko Telegram Dermaga** via Telegram Bot API, penyediaan log notifikasi untuk UI, serta generator teks salinan **WhatsApp Keluarga** (tanpa WhatsApp Business API berbayar).

## 2. Pemetaan Skema Database
Menggunakan tabel yang sudah tersedia di `src/server/db/jalanusa-schema.ts`:
* `telegram_notifications` (`notification_id`, `trip_id`, `notification_type`: `DEPARTURE | ARRIVAL | OVERDUE_ALERT`, `external_message_id`, `delivery_status`: `SENT | FAILED`, `sent_at`)

## 3. Tool Calling & Kontrak API
* **AI Tool:** `send_posko_telegram(trip_id, type)` (**WAJIB HITL** untuk `DEPARTURE` / `ARRIVAL`; dipicu Watchdog untuk `OVERDUE_ALERT`).
* **Out-of-Scope:** Tidak menggunakan WhatsApp Business API berbayar dan tidak mewajibkan keluarga nelayan menginstal Telegram.

### 3.1 `GET /api/telegram/logs`
Mengisi kartu **Log Grup Posko Telegram** di [voyage-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-workspace.tsx).
* **Query Params:** `tripId` (opsional), `limit` (opsional, default 12).
* **Response `200 OK`:** Daftar riwayat pengiriman (`notificationId`, `tripId`, `notificationType`, `deliveryStatus`, `externalMessageId`, `sentAt`, plus ringkasan teks terformat untuk ditampilkan di UI).

### 3.2 `GET /api/notifications`
Mengisi feed **Notifikasi Terbaru** di [notifications-panel.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/dashboard/notifications-panel.tsx) (gabungan ringkasan laporan Telegram, peringatan cuaca zona `WASPADA`/`BAHAYA`, dan update harga TPI).

### 3.3 Internal Contract (`NotificationModuleContract`)
* `sendPoskoTelegram(payload)`: Memformat pesan sesuai template wajib, mengirim via Telegram Bot API (`https://api.telegram.org/bot<TOKEN>/sendMessage`), menyimpan status `SENT`/`FAILED` ke `telegram_notifications`.
* `formatWhatsappSummary(trip)`: Menghasilkan string ringkasan siap salin untuk keluarga (satu sumber template agar konsisten di server & client).

## 4. Template Pesan Wajib (Sesuai Business Process v2.0)
1. **Laporan Keberangkatan (`DEPARTURE`):**
   `[LAPORAN KEBERANGKATAN - JALANUSA] {kapal} ({nakhoda}) menuju {zona} — Target: {ikan}. Cuaca: Ombak {ombak} m ({status}), Angin {angin} knot. Berangkat {jam_berangkat} WIB | Estimasi Pulang {estimasi_pulang} WIB.`
2. **Konfirmasi Pulang (`ARRIVAL`):**
   `[KAPAL KEMBALI SELAMAT - JALANUSA] {kapal} ({nakhoda}) telah bersandar dan Check-In pada {jam_checkin} WIB di {dermaga} (Diverifikasi: {verifikator}). Status Watchdog ditutup. Profit aktual {profit} memperbarui kalibrasi {zona}.`
3. **Peringatan Darurat (`OVERDUE_ALERT`):**
   Header `[PERINGATAN TERLAMBAT PULANG — JALANUSA]`, status keterlambatan, tujuan awal, koordinat *Last Known GPS* + link Google Maps (`https://maps.google.com/?q={lat},{lng}`), hasil cek cuaca terbaru AI, serta instruksi verifikasi HITL untuk Petugas Dermaga.
4. **Salin Info WA Keluarga (Frontend Clipboard):**
   Tombol 1-klik *"Salin Info untuk WhatsApp Keluarga"* di gerbang HITL & detail riwayat.

## 5. Take Action Terpisah (Backend vs Frontend)

### 5.1 Take Action — Backend
- [ ] Buat modul `src/server/modules/notifications/` mengikuti `AGENTS.md`:
  * `contract.ts`, `dto/`, `validation/`, `model/`, `repository.ts`, `service.ts`, `index.ts`
- [ ] Integrasikan Telegram Bot API menggunakan env `TELEGRAM_BOT_TOKEN` dan `TELEGRAM_POSKO_CHAT_ID` (tambahkan contohnya di `.env.example`).
- [ ] Implementasikan *safe fallback/dry-run mode* bila env Telegram belum diisi pada environment lokal/testing (tetap mencatat log terformat dengan metadata simulasi, tidak melempar crash 500).
- [ ] Buat Route Handler tipis: `GET /api/telegram/logs` dan `GET /api/notifications`.
- [ ] Daftarkan di `src/server/container.ts` dan perbarui `src/lib/openapi.ts`.

### 5.2 Take Action — Frontend
- [ ] Hubungkan panel **Log Grup Posko Telegram** di [voyage-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-workspace.tsx) ke `GET /api/telegram/logs` (ganti `state.telegramLogs` lokal).
- [ ] Hubungkan [notifications-panel.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/components/dashboard/notifications-panel.tsx) ke `GET /api/notifications` (ganti array hardcoded).
- [ ] Pastikan tombol **"Salin Info WA Keluarga"** di [planner-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/planner-workspace.tsx) dan [voyage-history-client.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/voyage-history-client.tsx) memakai teks `whatsappSummary` dari backend.

## 6. Improvisasi Teknis yang Direkomendasikan
* **Queue & Retry dengan Backoff (Redis / Jobs Table):** Jika Telegram Bot API lambat atau mengembalikan `429 Too Many Requests`, masukkan job `TELEGRAM_DISPATCH` (sudah tersedia di enum tabel `jobs`) dan lakukan retry eksponensial (maks 3×) agar tidak memblokir respons UI.
* **Timeout Ketat:** Pasang timeout `4 detik` saat memanggil Telegram Bot API sehingga tombol *Setujui* / *Check-In* tetap responsif meski Telegram sedang gangguan.
* **Single Template Formatter:** Satukan format pesan `DEPARTURE`, `ARRIVAL`, `OVERDUE_ALERT`, dan WA di satu helper murni agar pratinjau di Langkah 3 `/perencana` 100% identik dengan pesan yang masuk ke Grup Posko.

## 7. Acceptance Criteria (Siap Code Freeze)
### Backend
- [ ] Pesan Telegram (`DEPARTURE`, `ARRIVAL`, `OVERDUE_ALERT`) terkirim real-time ke Grup Posko dan tercatat di `telegram_notifications`.
- [ ] `GET /api/telegram/logs` dan `GET /api/notifications` mengembalikan data riil terbaru dan terdokumentasi di `src/lib/openapi.ts`.
- [ ] Kegagalan Telegram API tidak menyebabkan error 500 pada alur penyimpanan trip atau Check-In.

### Frontend
- [ ] Panel Log Telegram di `/pelayaran` dan Notifikasi di `/dashboard` selalu sinkron dengan database.
- [ ] Tombol Salin WA Keluarga berfungsi di browser mobile dan desktop dengan umpan balik *"Tersalin"*.
