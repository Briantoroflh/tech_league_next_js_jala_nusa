# Handover Modul 04: Trip Planner & Profit Engine (`trip-planner/`)

## 1. Tujuan Modul
Menyediakan antarmuka input modal melaut yang ramah nelayan (tombol +/- besar) serta mesin kalkulasi transparan untuk menghitung radius jangkauan BBM dan estimasi untung bersih tiap zona.

## 2. Ruang Lingkup Input Pengguna
* **Input Modal (Mobile-First):**
  * Solar (liter) dengan tombol `+/-` besar.
  * Es Batu (kg) dengan tombol `+/-` besar.
  * Jam Berangkat & Durasi Melaut (jam).
* **Output Layar:**
  * Estimasi jarak tempuh maksimal pulang-pergi berdasarkan `konsumsi_solar_per_km` dari Modul 01.
  * 2–3 pilihan zona aman terbaik lengkap dengan target ikan dan rincian simulasi profit.

## 3. Rumus Kalkulasi & Tool Calling
* **AI Tool:** `calculate_trip_profit(fuel, ice, zone)` (Otomatis, kalkulasi).
* **Rumus Transparan:**
  $$\text{Estimasi Untung Bersih} = (\text{Perkiraan Tangkapan (kg)} \times \text{Harga TPI}) - (\text{Biaya Solar PP} + \text{Biaya Es Batu})$$
* **Filter Jangkauan:** Zona yang jarak pulang-perginya melebihi kapasitas solar input otomatis disaring atau diberi peringatan kekurangan BBM.

## 4. Acceptance Criteria (Siap Code Freeze)
- [ ] UI input modal nyaman ditekan di layar HP tanpa formulir rumit.
- [ ] Mengubah jumlah solar atau es batu dapat langsung memicu hitung ulang rekomendasi zona.
- [ ] Rincian biaya operasional, pendapatan kotor, dan estimasi untung bersih tampil jelas bagi nakhoda.