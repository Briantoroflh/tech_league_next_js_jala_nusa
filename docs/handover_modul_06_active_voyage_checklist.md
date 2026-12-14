# Handover Modul 06: Active Voyage & Checklist (`voyages/`)

## 1. Tujuan Modul
Mengelola siklus hidup pelayaran setelah disetujui: penyimpanan jadwal, pembuatan ceklis bekal & alat tangkap interaktif, proses **Check-In Selesai Melaut** (+ input profit aktual), serta arsip riwayat pelayaran.

## 2. Tool Calling & Fitur Utama
* **AI Tool 1:** `save_trip_and_checklist(plan)` (**WAJIB HITL** – hanya jalan setelah disetujui).
  * Menyimpan data pelayaran ke database dengan status `ACTIVE`.
  * Membuat ceklis persiapan bekal, keselamatan, dan alat tangkap sesuai target ikan terpilih.
* **AI Tool 2:** `complete_trip_and_learn(trip_id, profit)` (Aksi Nakhoda via *slider* Check-In).
  * Menutup status pelayaran menjadi `COMPLETED` dan menghentikan *Watchdog*.
  * Mengirim profit aktual ke Modul 02 (`market-sync`) untuk kalibrasi *self-updating*.
  * Memicu Modul 08 (`notifications`) mengirim laporan "Kapal Kembali Selamat" ke Telegram Posko.
* **Override Petugas Dermaga:** Menyediakan tombol/aksi bagi Petugas Dermaga untuk menandai kapal "Sudah Kembali" apabila nakhoda lupa Check-In atau HP mati.

## 3. Komponen Halaman Web (Halaman 3)
* Kartu Pelayaran Aktif (info zona, status GPS, *slider* "Check-In Selesai Melaut", form input Profit Aktual).
* Ceklis Bekal & Alat Tangkap interaktif (bisa dicentang).
* Arsip Riwayat Pelayaran (menampilkan estimasi vs profit aktual).

## 4. Acceptance Criteria (Siap Code Freeze)
- [ ] Ceklis bekal/alat tangkap otomatis menyesuaikan target ikan yang dipilih.
- [ ] Menggeser *slider* Check-In + mengisi profit aktual langsung menutup status pelayaran, memperbarui riwayat, dan mengirim notifikasi pulang ke Telegram.