# Handover Modul 02: Fish Market & Calibration (`market-sync/`)

## 1. Tujuan Modul
Menggantikan Admin Dashboard manual dengan menyediakan mekanisme **Sinkronisasi Pasar Otomatis (AI Auto-Sync)** untuk harga harian TPI & kalender musim ikan, serta menyimpan hasil kalibrasi mandiri (*self-updating*) dari profit aktual nelayan.

## 2. Ruang Lingkup
* Menarik data harga harian TPI dan kalender musim ikan secara otomatis dari *mock* API / dataset JSON sintetis.
* Menyediakan fungsi pembaruan bobot estimasi tangkapan/harga berdasarkan data profit aktual yang diinput nakhoda saat Check-In pulang.
* Menyediakan *timestamp* sinkronisasi terakhir agar tampil di UI dan *Live Agent Trace*.

## 3. Tool Calling & Struktur Data
* **AI Tool:** `sync_fish_market_data()` (Otomatis, tanpa kendali manusia).
* **Contoh Payload Output:**
```json
{
  "synced_at": "2026-12-14T04:00:00+07:00",
  "port": "TPI Pelabuhanratu",
  "season": "Musim Barat / Peralihan",
  "commodities": [
    {
      "fish_id": "tongkol",
      "name": "Ikan Tongkol",
      "tpi_price_per_kg": 28000,
      "seasonal_index": 0.85,
      "calibrated_avg_catch_kg": 42
    }
  ]
}
```

## 4. Mekanisme Self-Updating
* Ketika Modul 06 (`voyages`) memanggil `complete_trip_and_learn(trip_id, profit)`, modul ini menghitung rata-rata bergerak (*moving average*) atau faktor koreksi baru untuk zona & target ikan terkait, lalu menyimpannya ke database agar rekomendasi trip berikutnya lebih akurat.

## 5. Acceptance Criteria (Siap Code Freeze)
- [ ] `sync_fish_market_data()` berjalan otomatis setiap kali nakhoda memulai riset melaut.
- [ ] Data harga TPI & musim ikan bersumber dari dataset sintetis berbasis referensi PIPP KKP / Satu Data KKP.
- [ ] Setelah Check-In pulang dengan profit aktual, nilai kalibrasi zona di database terbukti berubah.