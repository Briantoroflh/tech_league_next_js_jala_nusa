# Handover Modul 08: Notification & Messaging (`notifications/`)

## 1. Tujuan Modul
Mengelola seluruh komunikasi eksternal JalaNusa secara gratis: pengiriman laporan ke **1 Grup Posko Telegram Dermaga** via Telegram Bot API dan generator teks salinan untuk **WhatsApp Keluarga**.

## 2. Tool Calling & Kanal Pesan
* **AI Tool:** `send_posko_telegram(trip_id, type)` (**WAJIB HITL** untuk `DEPARTURE` / `COMPLETED`; dipicu Watchdog untuk `OVERDUE_ALERT`).
* **Out-of-Scope:** Tidak menggunakan WhatsApp Business API berbayar dan tidak mewajibkan keluarga nelayan menginstal Telegram.

## 3. Template Pesan Wajib (Sesuai PDF)
1. **Laporan Keberangkatan (`DEPARTURE`):**
   `[LAPORAN KEBERANGKATAN - JALANUSA] {kapal} ({nakhoda}) menuju {zona} - Target: {ikan}. Cuaca: {cuaca}, Ombak {ombak} m ({status}). Berangkat {jam_berangkat} WIB | Estimasi Pulang {estimasi_pulang} WIB.`
2. **Konfirmasi Pulang (`COMPLETED`):**
   `[KAPAL KEMBALI SELAMAT - JALANUSA] {kapal} ({nakhoda}) telah bersandar dan Check-In pada {jam_checkin} WIB di {dermaga}. Status Watchdog ditutup. Data hasil aktual telah memperbarui kalibrasi pasar.`
3. **Peringatan Darurat (`OVERDUE_ALERT`):**
   Header `[PERINGATAN TERLAMBAT PULANG - JALANUSA]`, status keterlambatan, tujuan awal, koordinat *Last Known GPS* + link Google Maps siap klik, hasil cek cuaca terbaru AI, serta instruksi verifikasi HITL untuk Petugas Dermaga.
4. **Salin Info WA Keluarga (Frontend Clipboard):**
   Tombol 1-klik *"Salin Info untuk WhatsApp Keluarga"* di bawah gerbang persetujuan HITL yang menyalin ringkasan rute, estimasi pulang, dan kondisi cuaca ke *clipboard* HP.

## 4. Acceptance Criteria (Siap Code Freeze)
- [ ] Pesan Telegram masuk secara *real-time* ke Grup Posko begitu tombol Setujui, Check-In, atau Simulasi Darurat ditekan.
- [ ] Tombol Salin WA Keluarga berfungsi di browser mobile dan desktop dengan notifikasi "Tersalin".