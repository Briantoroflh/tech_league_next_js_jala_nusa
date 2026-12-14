# Handover Modul 03: Marine Weather & Zone (`marine-weather/`)

## 1. Tujuan Modul
Mengambil data cuaca laut *real-time* untuk setiap koordinat zona tangkap, mengklasifikasikan tingkat keselamatan zona, dan menyajikannya ke peta interaktif Leaflet.

## 2. Sumber Data & Klasifikasi Keselamatan
* **Sumber API (Gratis, tanpa API Key):**
  * Open-Meteo Marine Weather API (`wave_height`).
  * Open-Meteo Weather Forecast API (`wind_speed_10m`, `precipitation`).
* **Aturan Status Zona:**
  * **HIJAU (Aman):** Tinggi ombak `< 1.2 m`.
  * **KUNING (Waspada):** Tinggi ombak `1.2 m – 1.8 m`.
  * **MERAH (Bahaya):** Tinggi ombak `> 1.8 m` (wajib otomatis dihindari AI).

## 3. Tool Calling & Fallback
* **AI Tool:** `get_marine_weather(zones)` (Otomatis, baca API).
* **Wajib Fallback:** Siapkan *timeout* (misal 3–5 detik) dan data *cache/fallback* JSON statis jika API Open-Meteo melambat saat *Live Demo* Final (batas perbaikan error hanya 2 menit).
* **Hook Demo Sandbox:** Harus menerima *override* dari Modul 09 (`demo-sandbox`) jika tombol **"Simulasi Badai di Zona C/D"** diaktifkan (memaksa `wave_height > 1.8 m`).

## 4. Integrasi Frontend (Leaflet)
* Menampilkan *basemap* OpenStreetMap + *overlay* zona tangkap (marker/poligon berwarna Hijau/Kuning/Merah).
* Tooltip menampilkan tinggi ombak (m), kecepatan angin (knot), dan curah hujan.

## 5. Acceptance Criteria (Siap Code Freeze)
- [ ] Pemanggilan Open-Meteo berjalan paralel untuk seluruh zona tangkap dan merespons cepat.
- [ ] Zona berstatus MERAH otomatis ditandai bahaya di peta dan tidak direkomendasikan.
- [ ] Mekanisme *fallback* sudah diuji saat koneksi ke Open-Meteo disimulasikan lambat/putus.