# Handover Modul 05: AI Agent Orchestrator & HITL (`agent-orchestrator/`)

## 1. Tujuan Modul
Mengatur eksekusi AI Agent secara otonom (*Task Decomposition* & *Tool Calling*) dari satu klik tombol **"Tanya AI: Cari Lokasi & Ikan"**, lalu **berhenti secara ketat di gerbang Human-in-the-Loop (HITL)** sebelum aksi permanen dijalankan.

## 2. Alur Task Decomposition (4 Subtugas Berurutan)
1. Hitung radius jangkauan BBM dari Profil Kapal & input modal.
2. Panggil `get_marine_weather(zones)` untuk menyaring zona aman/bahaya.
3. Panggil `sync_fish_market_data()` untuk menarik harga TPI & musim ikan terbaru.
4. Panggil `calculate_trip_profit(fuel, ice, zone)` dan susun peringkat 2–3 opsi paling aman & cuan.

## 3. Gerbang Persetujuan Manusia (HITL)
* Agen **wajib berhenti** dan menampilkan ringkasan rencana pilihan (zona, ombak, target ikan, estimasi untung, serta pratinjau pesan posko).
* Opsi Nakhoda:
  * **"Setujui Rencana Melaut"** → Lanjut memanggil `save_trip_and_checklist(plan)` dan `send_posko_telegram(trip_id, "DEPARTURE")`.
  * **"Ubah Modal"** → Kembali ke input untuk hitung ulang.
  * **"Batalkan"** → Menghentikan alur tanpa menulis ke database atau mengirim Telegram.

## 4. Integrasi Trace
* Setiap pergantian langkah dan pemanggilan *tool* wajib mengirim *event* ke Modul 09 (`agent-trace`) dengan status: `Diproses`, `Selesai`, `Menunggu Izin Manusia`, atau `Alarm Aktif`.

## 5. Acceptance Criteria (Siap Code Freeze)
- [ ] AI tidak pernah menyimpan jadwal atau mengirim pesan Telegram sebelum tombol "Setujui Rencana Melaut" diklik.
- [ ] Seluruh 4 subtugas tereksekusi berurutan dan log-nya tampil *real-time* di Panel *Live Agent Trace*.