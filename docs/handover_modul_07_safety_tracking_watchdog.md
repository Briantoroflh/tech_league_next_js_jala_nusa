# Handover Modul 07: Safety Tracking & Watchdog (`safety-watchdog/`)

## 1. Tujuan Modul
Menutup siklus keselamatan melaut secara realistis tanpa klaim satelit: merekam **Last Known GPS** selama sinyal HP pesisir masih masuk, dan menjalankan **Overdue Watchdog** jika kapal terlambat pulang melewati batas toleransi.

## 2. Tool Calling & Mekanisme Kerja
* **AI Tool 1:** `record_last_known_gps(trip_id, lat, lng)` (Otomatis, via izin lokasi browser).
  * Menggunakan **HTML5 Geolocation API** bawaan browser (gratis, tanpa perangkat tambahan).
  * Menyimpan `latitude`, `longitude`, dan `last_seen_at` ke database setiap kali sinyal pesisir (radius 5–15 km) masih tersedia. Saat masuk *blank spot*, koordinat terakhir tetap tersimpan aman.
* **AI Tool 2:** `trigger_overdue_watchdog(trip_id)` (Verifikasi HITL oleh Petugas Dermaga).
  * Aktif otomatis jika `waktu_sekarang > estimasi_pulang + toleransi (90 menit)` dan status pelayaran masih `ACTIVE`.
  * Memanggil ulang `get_marine_weather(zones)` untuk mengecek lonjakan ombak terbaru di zona tujuan.
  * Memanggil `send_posko_telegram(trip_id, "OVERDUE_ALERT")` lengkap dengan link Google Maps (`https://maps.google.com/?q={lat},{lng}`).
  * **Catatan HITL:** Sistem tidak langsung melapor ke SAR; peringatan ditujukan ke Petugas Dermaga untuk verifikasi lapangan lebih dulu.

## 3. Acceptance Criteria (Siap Code Freeze)
- [ ] Browser berhasil merekam koordinat GPS terakhir dan menampilkannya di Kartu Pelayaran Aktif.
- [ ] Pemicuan *Watchdog* (baik otomatis maupun via tombol simulasi demo) berhasil mengecek ombak terbaru dan mengirim peringatan darurat + link Google Maps ke Telegram.