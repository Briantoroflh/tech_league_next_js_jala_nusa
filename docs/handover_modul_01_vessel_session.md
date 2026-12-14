# Handover Modul 01: Vessel & Session (`vessels/`)

## 1. Tujuan Modul
Mengelola data **Profil Kapal Mandiri** dan sesi instan untuk 2 *role* (Nelayan & Petugas Dermaga) tanpa sistem registrasi/login yang rumit dan tanpa Admin Dashboard manual.

## 2. Ruang Lingkup (In-Scope & Out-of-Scope)
* **In-Scope:**
  * CRUD mandiri Profil Kapal: `nama_kapal`, `nama_nakhoda`, `mesin_pk`, `kapasitas_boks_kg`, `konsumsi_solar_per_km`, `dermaga_asal`.
  * Tombol **Akun Demo 1-Klik** di Halaman Depan (langsung masuk sebagai *KM Bahari 02 – Pak Budi*, Dermaga Pelabuhanratu).
  * Pengalih *role* ringan (Nelayan vs Petugas Dermaga) pada layar web yang sama agar petugas bisa membantu nakhoda.
* **Out-of-Scope:**
  * Sistem autentikasi kompleks (OAuth, verifikasi email/OTP) atau portal Admin terpisah.

## 3. Struktur Data Utama
```json
{
  "vessel_id": "vsl_001",
  "vessel_name": "KM Bahari 02",
  "captain_name": "Pak Budi",
  "engine_pk": 24,
  "box_capacity_kg": 150,
  "fuel_consumption_l_per_km": 0.45,
  "home_port": "Dermaga Pelabuhanratu",
  "home_port_coords": { "lat": -6.9896, "lng": 106.5413 }
}
```

## 4. Kontrak Endpoint / Integrasi
* `GET /api/vessels/demo` — Mengembalikan profil akun demo 1-klik (*KM Bahari 02*).
* `GET /api/vessels/:id` & `PUT /api/vessels/:id` — Membaca dan memperbarui profil kapal secara mandiri.
* **Dependensi:** Dibutuhkan oleh Modul 04 (`trip-planner`) untuk menghitung radius jangkauan solar dan Modul 08 (`notifications`) untuk identitas kapal di pesan Telegram.

## 5. Acceptance Criteria (Siap Code Freeze)
- [ ] Juri dapat klik 1 tombol demo di halaman depan dan langsung masuk ke Workspace Utama tanpa login.
- [ ] Perubahan `konsumsi_solar_per_km` di Profil Kapal langsung memengaruhi hasil perhitungan jarak tempuh di Perencana Melaut.
- [ ] Data profil kapal menggunakan data sintetis yang bersih.