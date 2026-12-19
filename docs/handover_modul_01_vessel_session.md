# Handover Modul 01: Vessel & Session (`vessels/`)

## 1. Tujuan Modul
Mengelola data **Profil Kapal Mandiri** yang terhubung dengan akun pengguna terdaftar di database (termasuk dukungan akses akun demo berbasis kredensial *seeder* yang ditangani di sisi frontend) serta dukungan 2 *role* (`NELAYAN` & `PETUGAS_DERMAGA`) tanpa Admin Dashboard manual.

---

## 2. Ruang Lingkup (In-Scope & Out-of-Scope)

Pengerjaan Modul 01 dipisahkan secara tegas antara **Scope Backend** dan **Scope Frontend** agar dapat dikerjakan secara paralel menggunakan kontrak API pada Bagian 5.

### 2.1 In-Scope — Backend
* **Database Seeder:** Menyediakan *seeder* idempoten untuk master `roles` (`NELAYAN`, `PETUGAS_DERMAGA`), master `ports` (termasuk *Dermaga Pelabuhanratu*), akun demo nyata (*Pak Budi* di `auth_user`, `auth_account`, dan `users`), serta profil kapal default (*KM Bahari 02*).
* **API CRUD Profil Kapal:** Menyediakan endpoint `GET /api/vessels`, `POST /api/vessels`, `GET /api/vessels/:id`, `PUT /api/vessels/:id`, dan `DELETE /api/vessels/:id` lengkap dengan validasi Zod (`engineHp > 0`, `boxCapacityKg > 0`, `fuelConsumptionLPerKm > 0`), resolusi sesi Better Auth, dan otorisasi berbasis *role* (`NELAYAN` hanya data miliknya; `PETUGAS_DERMAGA` dapat melihat & membantu mengelola seluruh kapal).
* **API Master Dermaga:** Menyediakan endpoint `GET /api/ports` (beserta filter pencarian dan koordinat `latitude`/`longitude`) untuk referensi `home_port_id`.
* **API Pengalih Role:** Menyediakan endpoint `PATCH /api/session/role` untuk memperbarui `users.role_id` secara persisten antara `NELAYAN` dan `PETUGAS_DERMAGA`.
* **Arsitektur Modul & Kontrak Internal:** Membangun modul `src/server/modules/vessels/` (Modular Monolith + Constructor DI di `src/server/container.ts`) beserta `VesselModuleContract` untuk dikonsumsi Modul 04 (`trip-planner`) dan Modul 08 (`notifications`).
* **Dokumentasi API:** Memperbarui kontrak OpenAPI di `src/lib/openapi.ts` agar seluruh endpoint dapat diuji di `/api-docs`.

### 2.2 In-Scope — Frontend
* **Halaman Login & Panel Akun Demo:** Menampilkan form login standar (`POST /api/auth/sign-in/email`) beserta informasi kredensial akun demo dari *seeder* (*KM Bahari 02 – Pak Budi*, Dermaga Pelabuhanratu) dan tombol bantu *autofill* / login cepat tanpa *bypass* autentikasi backend.
* **Manajemen Sesi Client-Side:** Mengecek sesi aktif (`GET /api/auth/get-session`), menangani *logout* (`POST /api/auth/sign-out`), mengarahkan pengguna ke Workspace Utama setelah login, serta menangani state `401 Unauthorized`.
* **UI Manajemen Profil Kapal:**
  * Menampilkan daftar & detail profil kapal (`GET /api/vessels`, `GET /api/vessels/:id`), termasuk filter `homePortId` dan pencarian `search` saat aktif sebagai `PETUGAS_DERMAGA`.
  * Form Tambah & Ubah Profil Kapal (`POST /api/vessels`, `PUT /api/vessels/:id`) dengan dropdown pilihan dermaga dari `GET /api/ports` serta validasi input sisi klien (`> 0`).
  * Aksi Hapus Profil Kapal (`DELETE /api/vessels/:id`) beserta dialog konfirmasi dan pesan umpan balik jika terjadi `409 Conflict` (`VESSEL_IN_USE`).
* **Komponen Pengalih Role Ringan:** Menyediakan *toggle/switcher* `NELAYAN` vs `PETUGAS_DERMAGA` pada layar web yang sama (memanggil `PATCH /api/session/role`) dan memperbarui tampilan/daftar kapal secara reaktif setelah pergantian *role*.

### 2.3 Out-of-Scope
* Endpoint *bypass* autentikasi/sesi demo khusus di backend (semua akses akun demo wajib melewati alur login standar Better Auth terhadap akun hasil *seeder*).
* Sistem autentikasi kompleks (OAuth, verifikasi email/OTP) atau portal Admin terpisah.

---

## 3. Pemetaan Skema Database & Struktur Data Utama

Modul ini menggunakan tabel yang sudah didefinisikan di `src/server/db/jalanusa-schema.ts`:
* `auth_user` & `auth_session` (Better Auth): menyimpan sesi login aktif.
* `users`: profil pengguna aplikasi (`user_id`, `role_id`, `full_name`, `email`, `phone_number`, `is_demo_account`). Terhubung ke `auth_user` melalui `email`.
* `roles`: master *role* (`role_id`, `role_code`: `NELAYAN` | `PETUGAS_DERMAGA`, `role_name`).
* `ports`: master dermaga (`port_id`, `port_name`, `latitude`, `longitude`).
* `vessels`: data kapal (`vessel_id`, `owner_id` -> `users.user_id`, `home_port_id` -> `ports.port_id`, `vessel_name`, `engine_hp > 0`, `fuel_consumption_l_per_km > 0`, `box_capacity_kg > 0`, `updated_at`).

### Contoh Objek Response Profil Kapal (`VesselProfileDto`)
```json
{
  "vesselId": 1,
  "ownerId": 1,
  "vesselName": "KM Bahari 02",
  "captainName": "Pak Budi",
  "engineHp": 24,
  "boxCapacityKg": 150.0,
  "fuelConsumptionLPerKm": 0.45,
  "homePort": {
    "portId": 1,
    "portName": "Dermaga Pelabuhanratu",
    "latitude": -6.9896,
    "longitude": 106.5413
  },
  "updatedAt": "2026-12-14T08:00:00.000Z"
}
```

---

## 4. Alur Bisnis (Business Flow)

### A. Alur Autentikasi & Akun Demo (Frontend + Seeder)
1. **Persiapan Database (Seeder):**
   * *Seeder* mengisi master `roles` (`NELAYAN`, `PETUGAS_DERMAGA`) dan master `ports` (termasuk *Dermaga Pelabuhanratu*).
   * *Seeder* mendaftarkan akun demo di `auth_user` + `auth_account` (password ter-hash sesuai Better Auth) dan menyinkronkannya ke `users` (`full_name = "Pak Budi"`, `is_demo_account = true`, `role_id = NELAYAN`).
   * *Seeder* membuat data kapal default di `vessels` milik akun demo tersebut (*KM Bahari 02*, `engine_hp = 24`, `box_capacity_kg = 150`, `fuel_consumption_l_per_km = 0.45`, `home_port_id = Dermaga Pelabuhanratu`).
2. **Akses dari Frontend:**
   * Di halaman login / halaman depan, frontend menampilkan informasi kredensial akun demo (email & password dari *seeder*) beserta opsional tombol **"Isi Kredensial Demo"** / **"Masuk dengan Akun Demo"**.
   * Frontend menembak endpoint autentikasi standar `POST /api/auth/sign-in/email`.
   * Setelah sesi cookie terbentuk, frontend memanggil `GET /api/vessels` untuk memuat daftar kapal milik akun yang sedang login dan masuk ke Workspace Utama.

### B. Alur Resolve Identitas & Otorisasi pada Setiap Request API
1. Route Handler memanggil `getSession()` dari `src/server/auth.ts`.
2. Jika sesi tidak ada / kedaluwarsa, kembalikan `401 Unauthorized`.
3. Service memetakan `session.user.email` ke record tabel `users` (beserta `roles.role_code`). Jika belum ada profil di `users`, kembalikan `404 Not Found` / `403 Forbidden`.
4. **Aturan Akses berdasarkan Role:**
   * `NELAYAN`: hanya boleh melihat, membuat, mengubah, dan menghapus kapal dengan `vessels.owner_id === currentUser.userId`.
   * `PETUGAS_DERMAGA`: dapat melihat daftar seluruh kapal di dermaga serta membantu membuat/memperbarui profil kapal milik nakhoda.

### C. Alur Pembuatan & Perubahan Profil Kapal
1. Client mengirimkan payload JSON (`vesselName`, `homePortId`, `engineHp`, `fuelConsumptionLPerKm`, `boxCapacityKg`).
2. Layer validasi (Zod) memeriksa tipe data, panjang string, dan batas angka (`> 0`).
3. Service memverifikasi `homePortId` benar-benar ada di tabel `ports` (jika tidak ada -> `404 Not Found` / `400 Bad Request`).
4. Pada proses update (`PUT /api/vessels/:id`), service memverifikasi kapal ada dan pengguna memiliki hak akses (`owner_id` cocok atau *role* `PETUGAS_DERMAGA`).
5. Data disimpan ke `vessels` dan `updated_at` diperbarui. Nilai terbaru (`fuelConsumptionLPerKm`, `boxCapacityKg`, `homePort`) langsung digunakan oleh Modul 04 (`trip-planner`) dan Modul 08 (`notifications`).

### D. Alur Pengalihan Role Ringan
1. Pengguna yang sedang login dapat beralih *role* aktif antara `NELAYAN` dan `PETUGAS_DERMAGA` melalui `PATCH /api/session/role`.
2. Backend memvalidasi `roleCode` terhadap tabel `roles` (hanya mengizinkan `NELAYAN` atau `PETUGAS_DERMAGA`).
3. Backend memperbarui `users.role_id` milik akun aktif dan mengembalikan ringkasan profil + *role* terbaru agar UI langsung menyesuaikan tampilan/akses.

---

## 5. Rencana Detail API (Kontrak Endpoint)

> **Konvensi Response Error Standar:**
> Semua endpoint mengembalikan format error konsisten:
> ```json
> {
>   "error": {
>     "code": "VALIDATION_ERROR",
>     "message": "Input tidak valid",
>     "details": [
>       { "field": "fuelConsumptionLPerKm", "message": "Harus lebih besar dari 0" }
>     ]
>   }
> }
> ```

### 5.1 Autentikasi Standar (Better Auth — Sudah Tersedia)
Tidak perlu endpoint custom baru. Digunakan oleh user reguler maupun akun demo:
* `POST /api/auth/sign-in/email` — Login dengan `{ "email": "...", "password": "..." }`.
* `GET /api/auth/get-session` — Mengecek sesi aktif saat ini.
* `POST /api/auth/sign-out` — Mengakhiri sesi.

---

### 5.2 `GET /api/ports` — Daftar Master Dermaga
* **Auth:** Wajib login (atau publik untuk form onboarding; direkomendasikan wajib login setelah masuk).
* **Query Params:**
  * `search` (opsional, string): filter nama dermaga (*case-insensitive*).
* **Alur Logika:**
  1. Ambil daftar dari tabel `ports`, urutkan berdasarkan `port_name ASC`.
  2. Jika `search` diisi, filter `port_name ILIKE %search%`.
* **Response `200 OK`:**
```json
{
  "data": [
    {
      "portId": 1,
      "portName": "Dermaga Pelabuhanratu",
      "latitude": -6.9896,
      "longitude": 106.5413
    }
  ]
}
```
* **Error Responses:** `401 Unauthorized` (jika sesi tidak valid).

---

### 5.3 `GET /api/vessels` — Daftar Profil Kapal
* **Auth:** Wajib login.
* **Query Params:**
  * `homePortId` (opsional, integer positif): filter berdasarkan dermaga asal.
  * `search` (opsional, string): cari berdasarkan `vessel_name` atau nama nakhoda (`users.full_name`).
* **Alur Logika:**
  1. Cek sesi dan ambil `currentUser` + `roleCode`.
  2. Jika `roleCode === "NELAYAN"`, paksa filter `vessels.owner_id = currentUser.userId`.
  3. Jika `roleCode === "PETUGAS_DERMAGA"`, tampilkan seluruh kapal (dapat difilter dengan `homePortId` dan `search`).
  4. Join ke tabel `ports` dan `users` untuk membentuk `VesselProfileDto[]`, urutkan `updated_at DESC`.
* **Response `200 OK`:**
```json
{
  "data": [
    {
      "vesselId": 1,
      "ownerId": 1,
      "vesselName": "KM Bahari 02",
      "captainName": "Pak Budi",
      "engineHp": 24,
      "boxCapacityKg": 150.0,
      "fuelConsumptionLPerKm": 0.45,
      "homePort": {
        "portId": 1,
        "portName": "Dermaga Pelabuhanratu",
        "latitude": -6.9896,
        "longitude": 106.5413
      },
      "updatedAt": "2026-12-14T08:00:00.000Z"
    }
  ],
  "meta": {
    "total": 1,
    "activeRole": "NELAYAN"
  }
}
```
* **Error Responses:**
  * `400 Bad Request`: `homePortId` bukan integer positif.
  * `401 Unauthorized`: belum login.

---

### 5.4 `POST /api/vessels` — Tambah Profil Kapal Baru
* **Auth:** Wajib login.
* **Request Body (`application/json`):**
```json
{
  "vesselName": "KM Bahari 03",
  "homePortId": 1,
  "engineHp": 30,
  "boxCapacityKg": 200,
  "fuelConsumptionLPerKm": 0.55
}
```
* **Aturan Validasi Input (Zod):**
  * `vesselName`: string, `trim()`, min 2 karakter, max 100 karakter, wajib.
  * `homePortId`: integer positif (`> 0`), wajib.
  * `engineHp`: integer positif (`> 0`, max mis. `5000`), wajib.
  * `boxCapacityKg`: number positif (`> 0`, max `999999.99`), wajib.
  * `fuelConsumptionLPerKm`: number positif (`> 0`, max `9999.99`), wajib.
  * `captainName` (opsional, string 2–100 karakter): jika dikirim dan berbeda, dapat memperbarui `users.full_name` pemilik atau tetap menggunakan `currentUser.fullName`.
* **Alur Logika:**
  1. Validasi sesi & resolve `currentUser`.
  2. Validasi body dengan skema Zod.
  3. Cek apakah `homePortId` ada di tabel `ports`. Jika tidak ada, kembalikan `404 Not Found` (`PORT_NOT_FOUND`).
  4. Insert record baru ke `vessels` dengan `owner_id = currentUser.userId`.
  5. Kembalikan data kapal lengkap beserta detail `homePort` dan `captainName`.
* **Response `201 Created`:**
```json
{
  "data": {
    "vesselId": 2,
    "ownerId": 1,
    "vesselName": "KM Bahari 03",
    "captainName": "Pak Budi",
    "engineHp": 30,
    "boxCapacityKg": 200.0,
    "fuelConsumptionLPerKm": 0.55,
    "homePort": {
      "portId": 1,
      "portName": "Dermaga Pelabuhanratu",
      "latitude": -6.9896,
      "longitude": 106.5413
    },
    "updatedAt": "2026-12-14T08:15:00.000Z"
  }
}
```
* **Error Responses:**
  * `400 Bad Request`: validasi payload gagal (`VALIDATION_ERROR`).
  * `401 Unauthorized`: belum login.
  * `404 Not Found`: `homePortId` tidak ditemukan (`PORT_NOT_FOUND`).

---

### 5.5 `GET /api/vessels/:id` — Detail Profil Kapal
* **Auth:** Wajib login.
* **Path Params:**
  * `id`: integer positif (`vessel_id`).
* **Alur Logika:**
  1. Validasi `id` adalah integer positif; jika tidak -> `400 Bad Request`.
  2. Cari kapal berdasarkan `vessel_id` dengan join `ports` dan `users`. Jika tidak ditemukan -> `404 Not Found`.
  3. Otorisasi: jika `roleCode === "NELAYAN"` dan `vessel.ownerId !== currentUser.userId` -> `403 Forbidden`.
  4. Kembalikan `VesselProfileDto`.
* **Response `200 OK`:**
```json
{
  "data": {
    "vesselId": 1,
    "ownerId": 1,
    "vesselName": "KM Bahari 02",
    "captainName": "Pak Budi",
    "engineHp": 24,
    "boxCapacityKg": 150.0,
    "fuelConsumptionLPerKm": 0.45,
    "homePort": {
      "portId": 1,
      "portName": "Dermaga Pelabuhanratu",
      "latitude": -6.9896,
      "longitude": 106.5413
    },
    "updatedAt": "2026-12-14T08:00:00.000Z"
  }
}
```
* **Error Responses:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

---

### 5.6 `PUT /api/vessels/:id` — Perbarui Profil Kapal
* **Auth:** Wajib login.
* **Path Params:**
  * `id`: integer positif (`vessel_id`).
* **Request Body (`application/json`):**
```json
{
  "vesselName": "KM Bahari 02",
  "captainName": "Pak Budi Santoso",
  "homePortId": 1,
  "engineHp": 28,
  "boxCapacityKg": 180,
  "fuelConsumptionLPerKm": 0.5
}
```
* **Aturan Validasi Input (Zod):**
  * Sama seperti `POST /api/vessels` (`vesselName`, `homePortId`, `engineHp`, `boxCapacityKg`, `fuelConsumptionLPerKm` wajib valid dan `> 0`; `captainName` opsional 2–100 karakter).
* **Alur Logika:**
  1. Validasi `id` dan payload Zod.
  2. Ambil data kapal existing; jika tidak ada -> `404 Not Found`.
  3. Otorisasi: hanya `owner` kapal atau `PETUGAS_DERMAGA` yang boleh mengubah -> jika tidak berhak, `403 Forbidden`.
  4. Validasi `homePortId` ada di tabel `ports` -> jika tidak ada, `404 Not Found` (`PORT_NOT_FOUND`).
  5. Jalankan transaksi update pada tabel `vessels` (dan update `users.full_name` pemilik jika `captainName` dikirim), lalu set `updated_at = NOW()`.
  6. Kembalikan `VesselProfileDto` terbaru.
* **Response `200 OK`:**
```json
{
  "data": {
    "vesselId": 1,
    "ownerId": 1,
    "vesselName": "KM Bahari 02",
    "captainName": "Pak Budi Santoso",
    "engineHp": 28,
    "boxCapacityKg": 180.0,
    "fuelConsumptionLPerKm": 0.5,
    "homePort": {
      "portId": 1,
      "portName": "Dermaga Pelabuhanratu",
      "latitude": -6.9896,
      "longitude": 106.5413
    },
    "updatedAt": "2026-12-14T08:30:00.000Z"
  }
}
```
* **Error Responses:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

---

### 5.7 `DELETE /api/vessels/:id` — Hapus Profil Kapal
* **Auth:** Wajib login.
* **Path Params:**
  * `id`: integer positif (`vessel_id`).
* **Alur Logika:**
  1. Validasi `id` dan cek keberadaan kapal (`404 Not Found` jika tidak ada).
  2. Otorisasi: hanya `owner` kapal atau `PETUGAS_DERMAGA` (`403 Forbidden` jika tidak berhak).
  3. Hapus record dari `vessels`. Jika kapal masih direferensikan oleh riwayat trip / tabel lain (constraint `ON DELETE RESTRICT`), tangkap error foreign key dan kembalikan `409 Conflict` (`VESSEL_IN_USE`).
* **Response `200 OK`:**
```json
{
  "data": {
    "vesselId": 2,
    "deleted": true
  }
}
```
* **Error Responses:** `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `409 Conflict`.

---

### 5.8 `PATCH /api/session/role` — Pengalih Role Aktif (Nelayan vs Petugas Dermaga)
* **Auth:** Wajib login.
* **Request Body (`application/json`):**
```json
{
  "roleCode": "PETUGAS_DERMAGA"
}
```
* **Aturan Validasi Input (Zod):**
  * `roleCode`: enum `"NELAYAN" | "PETUGAS_DERMAGA"`, wajib.
* **Alur Logika:**
  1. Validasi sesi aktif dan payload Zod.
  2. Cari `role_id` di tabel `roles` berdasarkan `roleCode`. Jika tidak ditemukan -> `404 Not Found` (`ROLE_NOT_FOUND`).
  3. Update `users.role_id` milik `currentUser`.
  4. Kembalikan informasi user & *role* aktif terbaru.
* **Response `200 OK`:**
```json
{
  "data": {
    "userId": 1,
    "fullName": "Pak Budi",
    "email": "demo.nelayan@jalanusa.id",
    "isDemoAccount": true,
    "role": {
      "roleId": 2,
      "roleCode": "PETUGAS_DERMAGA",
      "roleName": "Petugas Dermaga"
    }
  }
}
```
* **Error Responses:** `400 Bad Request`, `401 Unauthorized`, `404 Not Found`.

---

## 6. Rencana Implementasi (Backend vs Frontend)

### 6.1 Scope & Arsitektur Backend
Sesuai arsitektur Modular Monolith di `AGENTS.md`:
* **Database Seeder:** Menyiapkan script *seeder* untuk `roles`, `ports`, akun demo di `auth_user` + `auth_account` + `users`, serta kapal default *KM Bahari 02* di `vessels`.
* **Lokasi Modul:** `src/server/modules/vessels/`
  * `contract.ts` — Export `VesselModuleContract` untuk dipakai modul lain via Constructor DI.
  * `dto/` — `vessel-profile-dto.ts`, `port-dto.ts`, `session-role-dto.ts`.
  * `validation/` — `create-vessel-validation.ts`, `update-vessel-validation.ts`, `switch-role-validation.ts`.
  * `model/` — `vessel-model.ts`, `port-model.ts`.
  * `repository.ts` — Query Drizzle ke tabel `vessels`, `ports`, `users`, dan `roles`.
  * `service.ts` — Business logic, validasi kepemilikan & *role*.
  * `index.ts` — Public export modul.
* **Route Handlers (`src/app/api/`):** Tipis (parsing/validasi Zod, cek sesi `getSession()`, panggil service dari `container`, kembalikan HTTP response) untuk:
  * `src/app/api/ports/route.ts` (`GET`)
  * `src/app/api/vessels/route.ts` (`GET`, `POST`)
  * `src/app/api/vessels/[id]/route.ts` (`GET`, `PUT`, `DELETE`)
  * `src/app/api/session/role/route.ts` (`PATCH`)
* **Wiring:** Didaftarkan di `src/server/container.ts`.
* **Contract untuk Modul Lain:**
  * `getVesselById(vesselId: number): Promise<VesselProfileDto | null>` — Dibutuhkan oleh **Modul 04 (`trip-planner`)** untuk menghitung radius jangkauan solar (`fuelConsumptionLPerKm`) & titik awal koordinat dermaga (`homePort`), serta **Modul 08 (`notifications`)** untuk identitas kapal & nakhoda di pesan Telegram.
  * `getPrimaryVesselByUserId(userId: number): Promise<VesselProfileDto | null>` — Untuk mengambil kapal utama milik akun aktif.
* **Dokumentasi OpenAPI:** Setiap endpoint baru (`GET /api/ports`, `GET/POST /api/vessels`, `GET/PUT/DELETE /api/vessels/:id`, `PATCH /api/session/role`) wajib ditambahkan ke `src/lib/openapi.ts` bersamaan dengan implementasinya.

### 6.2 Scope & Rencana Implementasi Frontend
* **Alur Login & Akun Demo:**
  * Form login email & password yang memanggil `POST /api/auth/sign-in/email`.
  * Kartu/banner informasi kredensial akun demo (*Pak Budi – KM Bahari 02*) dengan tombol *"Isi Kredensial Demo"* / *"Masuk sebagai Akun Demo"* yang tetap menembak endpoint login standar.
  * Proteksi halaman Workspace menggunakan pengecekan sesi (`GET /api/auth/get-session`) serta tombol keluar (`POST /api/auth/sign-out`).
* **Pengalih Role Ringan (`Role Switcher`):**
  * Komponen *toggle* / *dropdown* di header/workspace untuk beralih antara `NELAYAN` dan `PETUGAS_DERMAGA` melalui `PATCH /api/session/role`.
  * Memicu *refetch* daftar kapal (`GET /api/vessels`) dan menyesuaikan kontrol UI (mis. menampilkan filter pencarian & dermaga saat mode `PETUGAS_DERMAGA`).
* **Manajemen Profil Kapal (UI CRUD):**
  * Tampilan kartu/tabel daftar kapal & ringkasan kapal aktif (nama kapal, nakhoda, tenaga mesin HP, kapasitas boks kg, konsumsi BBM L/km, dan dermaga asal).
  * Form Tambah & Edit Profil Kapal (memuat opsi dermaga dari `GET /api/ports`, validasi angka `> 0`, serta menampilkan pesan error per *field* dari `error.details` backend).
  * Modal konfirmasi Hapus Kapal dengan penanganan khusus untuk status `409 Conflict` (`VESSEL_IN_USE`) agar pengguna mendapat pesan yang jelas.
* **Sinkronisasi State & Error Handling:**
  * Memastikan perubahan profil kapal (terutama `fuelConsumptionLPerKm`, `boxCapacityKg`, `homePort`) memperbarui *state* / *cache* global kapal aktif yang digunakan di halaman Perencana Melaut (Modul 04).
  * Menangani *loading state*, *empty state* (belum ada kapal), serta error standar (`400`, `401`, `403`, `404`, `409`).

---

## 7. Acceptance Criteria (Siap Code Freeze)

### Backend
- [ ] Akun demo (*KM Bahari 02 – Pak Budi*) beserta profil kapal dan master `ports` + `roles` sudah terdaftar di database melalui *seeder*.
- [ ] Endpoint `GET /api/ports` mengembalikan daftar master dermaga beserta koordinatnya.
- [ ] Endpoint CRUD Profil Kapal (`GET`, `POST`, `PUT`, `DELETE` pada `/api/vessels`) berjalan sesuai otorisasi *role* (`NELAYAN` hanya data miliknya, `PETUGAS_DERMAGA` dapat melihat & membantu mengelola seluruh kapal), validasi angka (`> 0`), dan mengembalikan `409 VESSEL_IN_USE` jika kapal sedang dipakai.
- [ ] Endpoint pengalih *role* (`PATCH /api/session/role`) dapat mengubah peran aktif antara `NELAYAN` dan `PETUGAS_DERMAGA` secara persisten di database.
- [ ] `VesselModuleContract` terpasang di `src/server/container.ts` dan siap dikonsumsi oleh Modul 04 & Modul 08.
- [ ] Seluruh endpoint baru terdokumentasi lengkap di `src/lib/openapi.ts` dan dapat diuji melalui `/api-docs`.

### Frontend
- [ ] Halaman login menampilkan kredensial akun demo dari *seeder* (serta tombol *autofill*/login cepat) dan dapat masuk ke Workspace Utama melalui `POST /api/auth/sign-in/email`.
- [ ] Pengalih *role* (`NELAYAN` vs `PETUGAS_DERMAGA`) berfungsi di layar web yang sama dan langsung memperbarui tampilan serta daftar kapal sesuai peran aktif.
- [ ] Pengguna dapat melihat, menambah, mengubah, dan menghapus Profil Kapal melalui UI dengan dropdown dermaga dari `GET /api/ports` serta penanganan error validasi dan `409 VESSEL_IN_USE`.
- [ ] Perubahan `fuelConsumptionLPerKm` pada UI Profil Kapal langsung tersinkronisasi dan memengaruhi hasil perhitungan jarak tempuh di Perencana Melaut (Modul 04).
- [ ] Seluruh data tampilan profil kapal menggunakan data sintetis yang bersih.

---

## 8. Take Action Terpisah (Berdasarkan Analisa Frontend Saat Ini)

> **Status Terkini:** Backend Modul 01 (`GET /api/ports`, `GET/POST /api/vessels`, `GET/PUT/DELETE /api/vessels/[id]`, `PATCH /api/session/role`) **sudah tersedia** di `src/app/api/` dan `src/server/modules/vessels/`. Sisi frontend sebagian besar masih memakai state lokal di `src/lib/jalanusa-store.ts`.

### 8.1 Take Action — Backend
- [ ] Pastikan *seeder* akun demo (*Pak Budi – KM Bahari 02*), `roles`, `ports`, dan kapal default berjalan idempoten di environment target/demo.
- [ ] *(Opsional jika diperlukan 1-klik tanpa ketik kredensial di UI)* Pastikan kredensial demo terdokumentasi aman dan pertimbangkan rate limit pada `/api/auth/sign-in/email`.
- [ ] Pastikan `VesselModuleContract` mengekspor method yang dibutuhkan Modul 04 (`getVesselById`, `getPrimaryVesselByUserId`) dan Modul 08 (nama kapal, nakhoda, dermaga asal).
- [ ] Sinkronkan `src/lib/openapi.ts` setiap kali ada perubahan skema response/validasi.

### 8.2 Take Action — Frontend
- [ ] Hubungkan [profile-switcher.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/profile-switcher.tsx) ke `PATCH /api/session/role` (ganti `setActiveRole` lokal) dan refetch data kapal/trip setelah berganti peran.
- [ ] Hubungkan form **Profil Kapal Mandiri** di [planner-workspace.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/client/planner-workspace.tsx) ke `GET /api/vessels`, `GET /api/ports`, dan `PUT /api/vessels/[id]`.
- [ ] Hubungkan halaman [profil-kapal/page.tsx](file:///home/briantorofalah/projects/lomba_tech_league/src/app/(workspace)/profil-kapal/page.tsx) agar menampilkan data nyata dari `GET /api/vessels` (bukan array statis `SHIPS` dari `src/lib/data.ts`), lengkap dengan aksi tambah/ubah/hapus kapal.
- [ ] Tambahkan tombol *autofill*/login cepat akun demo di halaman landing/login yang tetap menembak `POST /api/auth/sign-in/email`.

---

## 9. Improvisasi Teknis yang Direkomendasikan
* **Caching Master Dermaga (Redis / In-Memory TTL):** Data `GET /api/ports` jarang berubah; tambahkan *cache* Redis (TTL 24 jam) dengan *invalidation* saat ada perubahan master data agar beban DB turun.
* **Cache Profil Kapal Aktif:** Simpan `VesselProfileDto` per `vesselId` di Redis (TTL 10–15 menit) dan *invalidate* otomatis saat `PUT`/`DELETE /api/vessels/[id]` karena data ini sering dibaca ulang oleh Modul 04 (perencana) dan Modul 08 (notifikasi).
* **Optimistic Update & Error Feedback:** Pada *Profile Switcher* dan form edit kapal, tampilkan toast error per field dari `error.details` backend agar ramah pengguna di layar HP.
* **Single Source of Truth State:** Hapus duplikasi `vessel` di `src/lib/jalanusa-store.ts` setelah integrasi API selesai agar tidak terjadi ketidaksinkronan antara `/profil-kapal` dan `/perencana`.
