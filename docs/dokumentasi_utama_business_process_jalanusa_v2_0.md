# Dokumentasi Utama & Business Process: JalaNusa v2.0

**Ajang:** Tech League 2026 (GDGOC IPB)  
**Platform:** Web App Responsif (*Mobile-First*)  
**Arsitektur:** Full Otomatis (Tanpa Admin Dashboard Manual) & Keselamatan *Last Known GPS*  
**Target Code Freeze:** 6 Januari 2027 (23.59 WIB) | **Aktif Demo Minimal:** 19 Januari 2027  

---

## 1. Ringkasan Produk & Arah Pembaruan v2.0
**JalaNusa** adalah aplikasi berbasis *Agentic AI* untuk membantu nelayan skala kecil merencanakan pelayaran yang aman dan menguntungkan, sekaligus menutup siklus keselamatan melaut melalui posko dermaga.

Pada versi 2.0, peran **Admin Dashboard manual resmi dihapus** untuk menjaga otonomi AI dan memfokuskan stabilitas aplikasi pada **2 Role** dan **3 Halaman Web**. Sebagai pengganti Admin Manual, sistem menerapkan 3 mekanisme otomatis:
1. **Sinkronisasi Pasar Otomatis (*AI Auto-Sync*):** Harga harian TPI dan kalender musim ikan ditarik otomatis dari sumber data eksternal (*mock* API / dataset JSON berkala).
2. **Sistem Belajar Mandiri (*Self-Updating*):** Data profit aktual yang diisi nelayan saat Check-In pulang otomatis mengkalibrasi akurasi estimasi cuan pada perjalanan berikutnya.
3. **Profil Kapal Mandiri:** Nakhoda (atau dibantu Petugas Dermaga) mengelola data kapal (nama kapal, mesin PK, kapasitas boks, konsumsi solar/km) langsung di aplikasi.

---

## 2. Aktor & Peran (*Role Architecture*)

| Role | Aktivitas di Dalam Web App | Peran Operasional di Lapangan |
| :--- | :--- | :--- |
| **1. Nelayan** *(90% Pengguna Utama)* | Input modal melaut & profil kapal mandiri, cek peta cuaca & rekomendasi ikan cuan, pantau *Live Agent Trace*, menyetujui/mengubah rencana (HITL), centang ceklis bekal, salin info WA keluarga, rekam GPS otomatis, geser *slider* Check-In pulang, dan isi profit aktual. | Berangkat melaut sesuai rute pilihan sendiri, mengirim salinan rute ke WA keluarga secara gratis, dan melakukan Check-In begitu bersandar kembali di dermaga. |
| **2. Petugas Dermaga** *(Pendamping & Pemantau Posko)* | Membantu mengoperasikan layar web yang sama bagi nakhoda yang kesulitan memakai HP, serta menandai status kapal "Sudah Kembali" jika nakhoda lupa Check-In atau HP mati. | Memantau seluruh keberangkatan & kepulangan kapal secara terpusat di **1 Grup Posko Telegram**, serta menjadi **validator manusia (HITL)** saat Peringatan Darurat masuk sebelum eskalasi ke tim SAR. |

---

## 3. Alur Business Process (*End-to-End*)

Proses bisnis JalaNusa dirancang mengikuti realitas konektivitas laut Indonesia: **seluruh perencanaan AI dan Check-In dilakukan di darat (sinyal penuh)**, sedangkan di laut sistem memanfaatkan perekaman koordinat terakhir sebelum masuk *blank spot*.

### Diagram Alur Proses Bisnis
```text
[FASE 1: PRA-MELAUT (DARAT)]
Nelayan/Petugas Input Modal (Solar, Es, Durasi) & Profil Kapal
   │
   ▼ (AI Agent Task Decomposition - Otomatis)
1. Hitung radius jangkauan BBM
2. Panggil Open-Meteo Marine & Weather API (Filter ombak > 1,8 m = MERAH)
3. Auto-Sync harga harian TPI & kalender musim ikan
4. Hitung estimasi untung bersih & susun 2-3 opsi zona aman terbaik
   │
   ▼
[FASE 2: GERBANG KEPUTUSAN (HITL)]
AI BERHENTI & tampilkan ringkasan rute, ombak, target ikan, & estimasi untung
   ├──► Pilih "Ubah Modal" ──► Kembali ke Fase 1
   ├──► Pilih "Batalkan"   ──► Selesai (Tidak ada data disimpan)
   └──► Pilih "Setujui Rencana Melaut"
           │
           ▼ (Aksi Eksternal Otomatis)
        • Simpan jadwal pelayaran ke Database (Status: ACTIVE)
        • Generate Ceklis Bekal & Alat Tangkap sesuai target ikan
        • Kirim Laporan Keberangkatan ke 1 Grup Posko Telegram
        • Nelayan klik "Salin Info WA Keluarga" (Gratis via clipboard)
           │
           ▼
[FASE 3: SAAT MELAUT (PESISIR -> BLANK SPOT)]
Kapal berangkat ──► Browser rekam Last Known GPS (HTML5 Geolocation) selama sinyal pesisir masuk (5-15 km)
   │
   ├──► [FASE 4A: JALUR NORMAL - KAPAL BERSANDAR SELAMAT]
   │    Nakhoda geser slider "Check-In Selesai Melaut" + isi Profit Aktual
   │       │
   │       ▼
   │    • Status perjalanan ditutup (COMPLETED) & Watchdog dimatikan
   │    • Kirim kabar "Kapal Kembali Selamat" ke Grup Posko Telegram
   │    • AI kalibrasi estimasi pasar/tangkapan dari profit aktual (Self-Updating)
   │
   └──► [FASE 4B: JALUR DARURAT - TERLAMBAT PULANG]
        Melewati estimasi pulang + toleransi 90 menit & belum Check-In
           │
           ▼ (Overdue Watchdog Aktif Otomatis)
        • AI cek ulang tinggi ombak terbaru di zona tujuan (Open-Meteo)
        • Kirim Peringatan Darurat + Koordinat Last Known GPS + Link Google Maps ke Posko Telegram
           │
           ▼ (Verifikasi HITL oleh Petugas Dermaga)
        • Cek fisik dermaga (antisipasi lupa Check-In / HP mati -> tandai "Sudah Kembali")
        • Jika kapal benar belum kembali -> hubungi kapal terdekat di arah zona tujuan / eskalasi SAR
```

### Penjelasan Detail Setiap Fase Bisnis
1. **Fase 1 – Perencanaan & Analisis Ekonomi Biru:** Nakhoda tidak perlu mengisi formulir rumit—cukup menekan tombol `+/-` untuk solar (liter), es batu (kg), jam berangkat, dan durasi. AI menyaring zona berbahaya menggunakan klasifikasi ombak: **Hijau Aman ($< 1,2\text{ m}$)**, **Kuning Waspada ($1,2\text{--}1,8\text{ m}$)**, dan **Merah Bahaya ($> 1,8\text{ m}$, otomatis dihindari)**. Kalkulasi profit dilakukan secara transparan:
   $$\text{Estimasi Untung Bersih} = (\text{Perkiraan Tangkapan} \times \text{Harga TPI}) - (\text{Biaya Solar PP} + \text{Biaya Es Batu})$$
2. **Fase 2 – Kendali Manusia (HITL) & Pelaporan Posko:** AI dilarang mengunci jadwal atau mengirim notifikasi tanpa persetujuan nakhoda. Setelah disetujui, sistem memisahkan kanal komunikasi secara pragmatis: **Telegram** dipakai terpusat di 1 Grup Posko Dermaga sebagai buku log digital gratis, sementara **WhatsApp** keluarga dilayani lewat tombol *Salin Info* tanpa biaya API dan tanpa memaksa keluarga menginstal Telegram.
3. **Fase 3 – Mitigasi *Blank Spot* Laut:** Sistem tidak mengklaim pelacakan satelit tengah samudra. Selama kapal masih di jangkauan sinyal pesisir, *HTML5 Geolocation* menyimpan titik koordinat dan waktu terakhir (`last seen`). Titik ini dipadukan dengan zona tujuan resmi untuk mempersempit area pencarian jika terjadi keadaan darurat.
4. **Fase 4 – Penutupan Siklus & Kalibrasi Mandiri:** Pada kondisi normal, kepulangan kapal langsung memperkaya kecerdasan sistem lewat input profit aktual. Pada kondisi terlambat pulang, *Overdue Watchdog* mencegah kepanikan palsu dengan melibatkan Petugas Dermaga sebagai validator sebelum eskalasi SAR.

---

## 4. Pemetaan Arsitektur Teknis (3 Halaman, 5 Fitur, 8 AI Tools)

### A. Pemetaan 3 Halaman Web
1. **Halaman Depan (*Landing & Demo*):** Penjelasan ringkas, indikator status API Open-Meteo & Telegram Posko, serta tombol **Akun Demo 1-Klik** (*KM Bahari 02*) tanpa login.
2. **Workspace Utama (*Perencana Melaut*):** Input modal + Profil Kapal Mandiri, Peta Cuaca Interaktif Leaflet + Rekomendasi Ikan Cuan, Gerbang HITL (+ Salin WA), dan **Panel Live Agent Trace**.
3. **Pelayaran Aktif, Ceklis & Riwayat:** Kartu Pelayaran Aktif (status *Last Known GPS*, *slider* Check-In, input Profit Aktual, tombol simulasi demo), Ceklis Bekal interaktif, dan Arsip Riwayat Pelayaran.

### B. Daftar 8 Fungsi *Tool Calling* AI
| Nama Tool | Tahap | Fungsi Utama | Kendali Manusia |
| :--- | :--- | :--- | :--- |
| `sync_fish_market_data()` | Pra-Melaut | Tarik data musim ikan & harga harian TPI otomatis. | Otomatis (*Auto-Sync*) |
| `get_marine_weather(zones)` | Pra-Melaut | Ambil hujan, angin, & tinggi ombak *real-time* (Open-Meteo). | Otomatis (Baca API) |
| `calculate_trip_profit(fuel, ice, zone)` | Pra-Melaut | Hitung jangkauan solar, biaya operasional, & estimasi untung bersih. | Otomatis (Kalkulasi) |
| `save_trip_and_checklist(plan)` | Persetujuan | Simpan rencana pelayaran ke DB & buat ceklis bekal/alat tangkap. | **WAJIB HITL** (Tombol Setujui) |
| `send_posko_telegram(trip_id, type)` | Persetujuan / Pulang | Kirim laporan keberangkatan atau kepulangan ke Grup Posko Telegram. | **WAJIB HITL** (Setuju / Check-In) |
| `record_last_known_gps(trip_id, lat, lng)` | Saat Berlayar | Simpan koordinat GPS terakhir & waktu aktif via HTML5 Geolocation. | Otomatis (Izin Lokasi HP) |
| `complete_trip_and_learn(trip_id, profit)` | Pasca-Sandar | Tutup status perjalanan & kalibrasi estimasi profit dari hasil aktual. | Aksi Nakhoda (*Slider* Check-In) |
| `trigger_overdue_watchdog(trip_id)` | Darurat | Cek ulang ombak terbaru & kirim Peringatan Darurat + link Maps ke Posko. | **Verifikasi HITL** (Petugas Dermaga) |

---

## 5. Batasan Ruang Lingkup (*Scope*) & Kesiapan Penjurian

### Yang Tidak Dibangun (*Out-of-Scope*)
* Admin Dashboard manual / CRUD input harga TPI satu per satu.
* Fitur jual-beli ikan, lelang, atau pembuatan *invoice*.
* Integrasi WhatsApp Business API berbayar & kewajiban keluarga instal Telegram.
* Klaim *live tracking* GPS satelit di tengah samudra dan deteksi ikan bawah laut tanpa sonar.

### Fitur Pendukung Penjurian & Uji Kelayakan
* **Panel Simulasi Demo (2 Tombol Khusus):**
  1. *Simulasi Badai di Zona C/D* — Membuktikan AI otomatis menghindari zona bahaya meski cuaca hari-H sedang cerah.
  2. *Simulasi Kapal Terlambat Pulang* — Memicu *Overdue Watchdog* dan mengirim Peringatan Darurat + link Google Maps ke Telegram secara *real-time* di hadapan juri.
* **Checklist Wajib Sebelum Code Freeze (6 Januari 2027):**
  - [ ] Siklus pra-melaut mulus (Input → Auto-Sync & Open-Meteo → Peta → Setujui → DB + Ceklis + Telegram).
  - [ ] Siklus pulang mulus (*Slider* Check-In + profit aktual → Telegram "Kembali Selamat" + histori ter-update).
  - [ ] Fitur darurat *Last Known GPS* & tombol *Simulasi Kapal Terlambat Pulang* sukses mengirim link Google Maps ke Telegram.
  - [ ] Panel *Live Agent Trace*, URL demo 1-klik tanpa login, dan *fallback* API cuaca aktif (antisipasi batas perbaikan error Final 2 menit).
  - [ ] Data nelayan/TPI menggunakan data sintetis serta seluruh *library* & alat bantu AI tercatat untuk Surat Orisinalitas dan Pitch Deck.