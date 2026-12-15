<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Konvensi Penamaan File

- Setiap file baru yang dibuat di project ini **wajib** menggunakan format **`kebab-case`** (huruf kecil dengan tanda hubung `-`, contoh: `user-profile.ts`, `order-summary.tsx`, `create-booking-schema.ts`).
- Aturan ini berlaku di seluruh direktori project (frontend, backend, utilitas, dsb.), kecuali file yang penamaannya sudah ditentukan oleh konvensi framework atau tooling (seperti `README.md`, `AGENTS.md`, `Dockerfile`, atau segmen dinamis Next.js seperti `[id]/route.ts` dan `[...all]/route.ts`).

## Dokumentasi API (Swagger / OpenAPI)

- Swagger UI tersedia di `/api-docs`; kontrak OpenAPI menjadi sumber dokumentasi API dan berada di `src/lib/openapi.ts`, serta disajikan sebagai JSON di `/api/openapi`.
- Setiap kali menambah, mengubah (termasuk perubahan kecil), atau menghapus API backend/server, selalu perbarui `src/lib/openapi.ts` dalam perubahan yang sama. Ini mencakup Route Handler, endpoint autentikasi, dan API server lainnya.
- Pastikan metode, path, parameter, request body, response sukses/error, autentikasi, skema, dan contoh pada kontrak tetap sesuai implementasi. Jangan menyelesaikan fitur API sebelum dokumentasi Swagger ikut diperbarui.

## Arsitektur Backend (`src/server/`) — Modular Monolith berbasis Contract

Seluruh logika backend berada di `src/server/` dan **wajib** mengikuti arsitektur **Modular Monolith** dengan komunikasi antar modul berbasis **Contract (`interface`)** dan **Constructor Dependency Injection**.

### 1. Struktur Folder

```text
src/server/
├── db/                     # Koneksi database, schema Drizzle, migrasi
├── auth.ts                 # Konfigurasi autentikasi (infrastruktur bersama)
├── storage.ts              # Konfigurasi object storage (infrastruktur bersama)
├── container.ts            # Composition root: merakit & meng-inject antar modul
└── modules/
    └── <nama-modul>/
        ├── contract.ts     # Interface publik (contract) modul
        ├── dto/            # File DTO terpisah per use-case/response (kebab-case, mis. create-order-dto.ts)
        ├── validation/     # File skema validasi terpisah (mis. Zod, create-order-validation.ts)
        ├── model/          # File model/entitas domain terpisah (mis. order-model.ts)
        ├── repository.ts   # Akses database khusus modul (internal)
        ├── service.ts      # Implementasi business logic (implements contract)
        └── index.ts        # Export publik modul (contract, tipe, factory/class)
```

### 2. Aturan Contract, Pemisahan File & Komunikasi Antar Modul

- **Pemisahan File Model, Validation, dan DTO**: Di dalam setiap modul, **model**, **validation**, dan **DTO** wajib dipisahkan ke file yang berbeda-beda sesuai tanggung jawab atau use-case masing-masing (mengikuti konvensi `kebab-case`, misalnya di subfolder `model/`, `validation/`, dan `dto/`). **Dilarang** menumpuk model, skema validasi, DTO, contract, atau service dalam satu file besar.
- **Isolasi Modul**: Setiap modul di `src/server/modules/<nama-modul>/` memiliki batas domain yang tegas. Modul **dilarang** meng-import langsung `service.ts`, `repository.ts`, atau detail implementasi internal milik modul lain.
- **Komunikasi Hanya Lewat Contract (`interface`)**: Jika Modul A membutuhkan fungsi dari Modul B, Modul A **hanya boleh** meng-import `interface` contract (dan tipe DTO publik terkait) dari `src/server/modules/<modul-b>/contract.ts` (utamakan `import type`).
- **Wajib Constructor Injection**: Dependency terhadap contract modul lain **wajib** diterima melalui parameter `constructor` pada class service, disimpan sebagai properti `private readonly`, lalu dipanggil di dalam method/function modul tersebut. Jangan membuat instance service modul lain secara langsung (`new OtherService()`) di dalam service.
- **Composition Root (`src/server/container.ts`)**: Perakitan (wiring) seluruh repository dan service—termasuk meng-inject implementasi modul ke parameter `constructor` modul lain—dilakukan secara terpusat di `src/server/container.ts`.
- **Hindari Circular Dependency**: Antar modul tidak boleh saling bergantung secara melingkar. Jika dua modul saling membutuhkan, perkecil contract atau buat modul orkestrator/shared contract terpisah.
- **Batas Route Handler (`src/app/api/**`)**: Route Handler Next.js harus tipis—hanya menangani parsing/validasi input (mis. Zod dari `validation/` modul), autentikasi, memanggil service dari `src/server/container.ts`, dan mengembalikan HTTP response. Business logic tidak boleh diletakkan di Route Handler.

### 3. Contoh Pola Implementasi

```ts
// src/server/modules/user/dto/user-summary-dto.ts
export interface UserSummaryDto {
  id: string;
  name: string;
}
```

```ts
// src/server/modules/user/contract.ts
import type { UserSummaryDto } from "./dto/user-summary-dto";

export type { UserSummaryDto };

export interface UserModuleContract {
  getUserById(userId: string): Promise<UserSummaryDto | null>;
}
```

```ts
// src/server/modules/order/service.ts
import type { UserModuleContract } from "@/server/modules/user/contract";
import type { OrderModuleContract } from "./contract";
import type { OrderRepository } from "./repository";

export class OrderService implements OrderModuleContract {
  constructor(
    private readonly orderRepo: OrderRepository,
    private readonly userModule: UserModuleContract,
  ) {}

  async createOrder(userId: string, itemId: string) {
    const user = await this.userModule.getUserById(userId);
    if (!user) throw new Error("User tidak ditemukan");

    return this.orderRepo.create({ userId: user.id, itemId });
  }
}
```

```ts
// src/server/container.ts
import { UserRepository } from "@/server/modules/user/repository";
import { UserService } from "@/server/modules/user/service";
import { OrderRepository } from "@/server/modules/order/repository";
import { OrderService } from "@/server/modules/order/service";

const userService = new UserService(new UserRepository());
const orderService = new OrderService(new OrderRepository(), userService);

export const container = {
  userService,
  orderService,
};
```
