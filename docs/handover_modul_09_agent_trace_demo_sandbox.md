# Handover Modul 09: Agent Trace & Demo Sandbox (`agent-trace/` & `demo-sandbox/`)

## 1. Tujuan Modul
Menjamin transparansi kerja AI Agent bagi pengguna dan juri melalui **Panel Live Agent Trace**, serta menyediakan **Panel Simulasi Demo** agar seluruh skenario kritis dapat didemonstrasikan mulus dalam video/live demo 1-take (90 detik – 3 menit).

## 2. Fitur 1: Panel Live Agent Trace
* Menampilkan log eksekusi *real-time* dari awal hingga akhir:
  `Auto-Sync Pasar` → `Panggil Open-Meteo Marine API` → `Hitung Untung Bersih` → `BERHENTI: Menunggu Persetujuan Nakhoda (HITL)` → `Simpan DB, Ceklis & Kirim Posko Telegram` → `Rekam GPS Terakhir / Status Watchdog`.
* Setiap langkah wajib menampilkan:
  * Nama *tool* / aktivitas.
  * *Badge* status (`Diproses`, `Selesai`, `Menunggu Izin Manusia`, `Alarm Aktif`).
  * *Timestamp* eksekusi.

## 3. Fitur 2: Panel Simulasi Demo (Khusus Penjurian Live)
Menyediakan 2 tombol simulasi opsional/tersembunyi di *header* demo:
1. **"Simulasi Badai di Zona C/D":** Meng-override data ombak Zona C/D menjadi `> 1.8 m` (MERAH) untuk membuktikan AI otomatis menghindari zona bahaya meski cuaca asli hari-H sedang cerah.
2. **"Simulasi Kapal Terlambat Pulang":** Menyuntikkan koordinat *Last Known GPS* demo (misal `-7.0512, 106.4680`) dan langsung memicu `trigger_overdue_watchdog(trip_id)` agar juri melihat pesan darurat + link Google Maps masuk ke Telegram secara langsung.

## 4. Acceptance Criteria (Siap Code Freeze)
- [ ] Panel *Live Agent Trace* ter-update otomatis tanpa *refresh* halaman.
- [ ] Kedua tombol simulasi demo berfungsi stabil dan mudah di-reset kembali ke kondisi normal setelah demonstrasi selesai.
- [ ] URL web aktif 1-klik tanpa login hingga minimal 19 Januari 2027.