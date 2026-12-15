# Lomba Tech League

Aplikasi web fullstack berbasis **Next.js (App Router)**, **Drizzle ORM**, **Better Auth**, dan **PostgreSQL 17**, lengkap dengan konfigurasi **Docker** dan **Docker Compose**.

---

## Tech Stack

| Layer | Teknologi |
| --- | --- |
| **Framework** | Next.js 16.5 (App Router, Turbopack, Standalone Output) |
| **UI & Styling** | React 19, Tailwind CSS v4, Lucide React |
| **Bahasa** | TypeScript 5 |
| **Database** | PostgreSQL 17 (`postgres:17-alpine`) |
| **ORM & Migrasi** | Drizzle ORM + Drizzle Kit (`pg`) |
| **Autentikasi** | Better Auth (Email & Password, Drizzle Adapter, Next.js Cookies) |
| **Validasi** | Zod v4 |
| **Containerization** | Docker (Multi-stage Build) & Docker Compose |

---

## Prasyarat

Pilih sesuai cara menjalankan aplikasi:

- **Menggunakan Docker (Direkomendasikan):**
  - [Git](https://git-scm.com/)
  - [Docker](https://docs.docker.com/get-docker/) & Docker Compose v2+
- **Mode Development Lokal (tanpa container untuk Next.js):**
  - [Git](https://git-scm.com/)
  - [Node.js](https://nodejs.org/) v22+ & npm
  - PostgreSQL 17 (bisa dijalankan via Docker hanya untuk service `db`)

---

## Panduan Instalasi & Menjalankan Project

### 1. Clone Repository

```bash
git clone <url-repository-anda>
cd lomba_tech_league
```

### 2. Konfigurasi Environment Variable

Salin file template `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Generate secret acak untuk Better Auth:

```bash
openssl rand -base64 32
```

Lalu buka `.env` dan sesuaikan nilainya:

```env
# PostgreSQL Database
POSTGRES_USER="postgres"
POSTGRES_PASSWORD="postgres"
POSTGRES_DB="lomba_tech_league"
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lomba_tech_league"

# Better Auth (ganti dengan hasil openssl rand -base64 32)
BETTER_AUTH_SECRET="ganti-dengan-secret-acak-minimal-32-karakter"
BETTER_AUTH_URL="http://localhost:3000"

# Public App URL (digunakan oleh auth client di browser)
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

> **Catatan:** Saat menjalankan dengan Docker Compose, service `app` otomatis membentuk `DATABASE_URL` menggunakan hostname internal `db:5432` dari nilai `POSTGRES_USER`, `POSTGRES_PASSWORD`, dan `POSTGRES_DB`. Nilai `DATABASE_URL` dengan `localhost:5432` di `.env` digunakan untuk perintah CLI lokal seperti `drizzle-kit`.

### Neon PostgreSQL & Object Storage

Aplikasi menggunakan `DATABASE_URL` yang pooled untuk query runtime dan
`DATABASE_URL_UNPOOLED` untuk operasi skema Drizzle. Neon CLI mengisi kedua
variabel tersebut beserta kredensial object storage `AWS_*` ke `.env` di root
project. Bucket privat `uploads` hanya diakses dari kode server melalui
`src/server/storage.ts`; jangan pernah mengekspos kredensial storage ke browser.
`GET /api/health` memeriksa kedua layanan Neon dan mengembalikan HTTP `200` jika
keduanya dapat diakses.

### Dokumentasi API (Swagger)

Swagger UI dapat dibuka di **[http://localhost:3000/api-docs](http://localhost:3000/api-docs)**. Spesifikasi OpenAPI tersedia di
**[http://localhost:3000/api/openapi](http://localhost:3000/api/openapi)** dan
didefinisikan di `src/lib/openapi.ts`. Setiap penambahan atau perubahan endpoint
backend harus disertai pembaruan spesifikasi tersebut.

---

### 3. Menjalankan Project

#### Opsi A — Menjalankan Fullstack dengan Docker (Direkomendasikan)

1. Build dan jalankan seluruh service (`app` + `db` PostgreSQL 17):

   ```bash
   docker compose up -d --build
   ```

2. Pastikan kedua container berjalan dengan sehat (`healthy` / `Up`):

   ```bash
   docker compose ps
   ```

3. Push skema database Drizzle ke PostgreSQL 17:

   ```bash
   npx drizzle-kit push
   ```

   *(Jika tidak menginstal `node_modules` di host, jalankan `npm ci` terlebih dahulu atau gunakan `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lomba_tech_league" npx drizzle-kit push`.)*

4. Buka aplikasi di browser: **[http://localhost:3000](http://localhost:3000)**

5. Melihat log atau menghentikan container:

   ```bash
   # Lihat log aplikasi & database
   docker compose logs -f

   # Hentikan container (data database tetap tersimpan di volume)
   docker compose down

   # Hentikan container sekaligus hapus volume database
   docker compose down -v
   ```

#### Opsi B — Menjalankan Secara Lokal (Development dengan Hot Reload)

1. Jalankan hanya PostgreSQL 17 melalui Docker (atau gunakan instalasi PostgreSQL 17 lokal):

   ```bash
   docker compose up -d db
   ```

2. Install dependencies:

   ```bash
   npm install
   ```

3. Push skema database ke PostgreSQL 17:

   ```bash
   npx drizzle-kit push
   ```

4. Jalankan server development Next.js:

   ```bash
   npm run dev
   ```

5. Buka aplikasi di browser: **[http://localhost:3000](http://localhost:3000)**

---

## Perintah Penting

| Perintah | Deskripsi |
| --- | --- |
| `npm run dev` | Menjalankan Next.js dalam mode development |
| `npm run build` | Membangun aplikasi untuk production (`.next/standalone`) |
| `npm run start` | Menjalankan hasil build production |
| `npm run lint` | Menjalankan ESLint |
| `npx drizzle-kit push` | Sinkronisasi skema Drizzle langsung ke PostgreSQL |
| `npx drizzle-kit generate` | Membuat file migrasi SQL di folder `./drizzle` |
| `npx drizzle-kit studio` | Membuka UI Drizzle Studio untuk inspeksi database |
| `docker compose up -d --build` | Build & jalankan stack fullstack di Docker |

---

## Arsitektur Project

### Diagram Alur Sistem

```mermaid
flowchart TD
    Browser["Browser / Client"]

    subgraph NextApp["Next.js 16 Fullstack App (Container: app :3000)"]
        ClientLayer["src/client (client-only)\nComponents, Hooks, auth-client"]
        AppRouter["src/app (App Router)\nPages, Layouts, API Routes (/api/auth/*)"]
        SharedLayer["src/shared\nZod Schemas, Types, Utils"]
        ServerLayer["src/server (server-only)\nActions, Services, Better Auth, Drizzle DB"]
    end

    subgraph Database["PostgreSQL 17 (Container: db :5432)"]
        PG[("lomba_tech_league\nTables: user, session, account, verification")]
        Vol[("Named Volume:\npostgres_data")]
    end

    Browser <-->|"HTTP / Cookies"| AppRouter
    Browser <-->|"React / Auth Client"| ClientLayer
    ClientLayer -->|"Calls /api/auth/* & Actions"| AppRouter
    AppRouter --> ServerLayer
    ClientLayer -.-> SharedLayer
    ServerLayer -.-> SharedLayer
    ServerLayer <-->|"pg Pool + Drizzle ORM"| PG
    PG --- Vol
```

### Struktur Direktori

```text
lomba_tech_league/
├── src/
│   ├── app/                        # Next.js App Router (entry point UI & HTTP API)
│   │   ├── api/
│   │   │   └── auth/[...all]/
│   │   │       └── route.ts        # Catch-all handler Better Auth (GET & POST)
│   │   ├── globals.css             # Konfigurasi global Tailwind CSS v4
│   │   ├── layout.tsx              # Root layout
│   │   └── page.tsx                # Halaman utama
│   ├── client/                     # Kode khusus browser (dilindungi `client-only`)
│   │   ├── auth-client.ts          # Better Auth React client (signIn, signUp, signOut, useSession)
│   │   ├── components/             # Komponen UI interaktif (Client Components)
│   │   └── hooks/                  # Custom React hooks
│   ├── server/                     # Kode khusus server (dilindungi `server-only`)
│   │   ├── actions/                # Next.js Server Actions
│   │   ├── services/               # Business logic & domain services
│   │   ├── auth.ts                 # Konfigurasi Better Auth & helper getSession()
│   │   └── db/
│   │       ├── index.ts            # Koneksi pg Pool & instance Drizzle ORM
│   │       ├── schema.ts           # Barrel export seluruh skema tabel
│   │       └── auth-schema.ts      # Skema tabel autentikasi (user, session, account, verification)
│   └── shared/                     # Kode bersama (aman di-import oleh client & server)
│       ├── schemas/                # Skema validasi Zod
│       ├── types/                  # TypeScript types & interfaces bersama
│       └── utils/                  # Utility functions murni
├── public/                         # Static assets
├── drizzle.config.ts               # Konfigurasi Drizzle Kit (dialect PostgreSQL)
├── next.config.ts                  # Konfigurasi Next.js (`output: "standalone"`, Turbopack, Cache Components)
├── Dockerfile                      # Multi-stage Docker build untuk Next.js
├── docker-compose.yml              # Orkestrasi service `app` & `db` (PostgreSQL 17)
├── .dockerignore                   # Pengecualian file dari build context Docker
├── .env.example                    # Template environment variables
└── package.json                    # Dependencies & npm scripts
```

### Penjelasan Layer & Pemisahan Tanggung Jawab

1. **Boundary Ketat (`server-only` & `client-only`)**
   - Modul di `src/server/` mengimpor `"server-only"` agar koneksi database, kredensial, dan business logic tidak pernah bocor ke bundle browser (build akan gagal jika tidak sengaja diimpor di Client Component).
   - Modul di `src/client/` mengimpor `"client-only"` untuk memastikan kode berbasis browser/React hooks hanya dijalankan di sisi klien.
   - Modul di `src/shared/` berisi skema validasi Zod, tipe TypeScript, dan fungsi utilitas murni yang dapat dipakai bersama di kedua sisi.

2. **Routing & API (`src/app/`)**
   - Menggunakan Next.js App Router dengan path alias `@/*` yang mengarah ke `./src/*`.
   - Endpoint autentikasi otomatis ditangani oleh `src/app/api/auth/[...all]/route.ts` menggunakan `toNextJsHandler(auth)`.

3. **Autentikasi (`Better Auth`)**
   - **Server (`src/server/auth.ts`):** Menggunakan `drizzleAdapter` dengan provider `pg`, mengaktifkan login `emailAndPassword`, serta plugin `nextCookies()` untuk sinkronisasi cookie di Server Components dan Server Actions. Menyediakan helper `getSession()` untuk membaca sesi aktif dari `headers()`.
   - **Client (`src/client/auth-client.ts`):** Mengekspor `signIn`, `signUp`, `signOut`, dan `useSession` berbasis `NEXT_PUBLIC_APP_URL`.

4. **Database (`Drizzle ORM` + `PostgreSQL 17`)**
   - `src/server/db/index.ts` menggunakan singleton `pg.Pool` pada `globalThis` di mode non-production agar hot reload tidak menyebabkan kebocoran koneksi.
   - Skema awal (`src/server/db/auth-schema.ts`) mendefinisikan 4 tabel inti dengan relasi cascade dan index:
     - `user` — data pengguna
     - `session` — sesi aktif pengguna (indexed by `user_id`)
     - `account` — kredensial & provider autentikasi (indexed by `user_id`)
     - `verification` — token verifikasi (indexed by `identifier`)

5. **Arsitektur Docker**
   - **Multi-stage `Dockerfile` (`node:22-alpine`):**
     1. `deps`: menginstal dependencies secara bersih dengan `npm ci`.
     2. `builder`: melakukan `npm run build` dengan `output: "standalone"` sehingga hanya file runtime yang diperlukan yang disalin.
     3. `runner`: image production minimal yang berjalan sebagai user non-root (`nextjs`) dengan `node server.js`.
   - **`docker-compose.yml`:**
     - Service `db` menggunakan `postgres:17-alpine` dengan healthcheck `pg_isready` dan named volume `postgres_data` agar data tetap aman saat container di-restart.
     - Service `app` hanya mulai berjalan setelah `db` berstatus `service_healthy`.
