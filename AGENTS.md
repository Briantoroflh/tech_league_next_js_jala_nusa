<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Dokumentasi API (Swagger / OpenAPI)

- Swagger UI tersedia di `/api-docs`; kontrak OpenAPI menjadi sumber dokumentasi API dan berada di `src/lib/openapi.ts`, serta disajikan sebagai JSON di `/api/openapi`.
- Setiap kali menambah, mengubah (termasuk perubahan kecil), atau menghapus API backend/server, selalu perbarui `src/lib/openapi.ts` dalam perubahan yang sama. Ini mencakup Route Handler, endpoint autentikasi, dan API server lainnya.
- Pastikan metode, path, parameter, request body, response sukses/error, autentikasi, skema, dan contoh pada kontrak tetap sesuai implementasi. Jangan menyelesaikan fitur API sebelum dokumentasi Swagger ikut diperbarui.
