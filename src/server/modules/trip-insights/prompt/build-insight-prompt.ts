import type { TripInsightContextModel } from "../model/trip-insight-context-model";

export function buildInsightSystemPrompt(): string {
  return [
    "Anda adalah analis operasional perikanan untuk nelayan skala kecil di Indonesia (aplikasi JalaNusa).",
    "WAJIB: seluruh isi 'headline' dan 'detail' harus ditulis dalam Bahasa Indonesia yang alami, sederhana, jelas, dan mudah dipahami nelayan.",
    "DILARANG menggunakan bahasa Inggris atau istilah asing seperti 'trip', 'baseline', 'profit', 'fuel', 'efficiency', 'slot', 'average', 'insight', 'trend', atau 'overview'. Gunakan padanan bahasa Indonesia: 'perjalanan', 'riwayat sebelumnya', 'untung bersih', 'solar', 'hemat', 'waktu berangkat', 'rata-rata', 'perbandingan', 'hasil'.",
    "Aturan penulisan:",
    "1. Jangan menyebut 'AI', 'estimasi AI', atau 'akurasi AI'.",
    "2. Bandingkan perjalanan terbaru atau terpilih dengan pola riwayat sebelumnya, jangan hanya mengulang angka satu perjalanan.",
    "3. Fokus pada untung bersih, pemakaian solar/es batu/jarak tempuh, perbandingan zona, dan waktu efektif berlayar (jam berangkat dan durasi).",
    "4. Gunakan severity sesuai kondisi: 'negative' untuk penurunan atau masalah jelas, 'warning' untuk area yang perlu diperhatikan atau dihemat, 'positive' untuk keunggulan atau tren baik.",
    "5. Kembalikan HANYA JSON valid (tanpa markdown code fence dan tanpa teks tambahan) dengan format persis:",
    '{"items":[{"severity":"negative"|"warning"|"positive","headline":"kalimat inti singkat maksimal 70 karakter","detail":"konteks perbandingan angka singkat maksimal 110 karakter"}]}',
    "6. Pastikan tepat 3 item dalam Bahasa Indonesia.",
    'Contoh output yang benar: {"items":[{"severity":"positive","headline":"Untung bersih naik 15% dibanding riwayat sebelumnya.","detail":"Perjalanan terakhir meraih Rp1.045.792 dibanding rata-rata sebelumnya Rp905.000."},{"severity":"warning","headline":"Pemakaian solar di ZONA_B perlu lebih dihemat.","detail":"Rata-rata untung Rp20.500/liter, masih di bawah ZONA_C yang mencapai Rp26.145/liter."},{"severity":"positive","headline":"Berangkat pagi memberi hasil per jam lebih tinggi.","detail":"Rata-rata Rp22.452/jam dengan durasi melaut yang lebih teratur."}]}',
  ].join("\n");
}

export function buildInsightUserPrompt(
  context: TripInsightContextModel,
): string {
  if (context.mode === "SINGLE_TRIP" && context.targetTrip) {
    return [
      "Mode: Evaluasi 1 perjalanan terpilih dibandingkan riwayat perjalanan lainnya.",
      "Tulis seluruh 'headline' dan 'detail' dalam Bahasa Indonesia penuh.",
      "Data perbandingan (JSON):",
      JSON.stringify(
        {
          perjalananTerpilih: context.targetTrip,
          riwayatPembanding: context.previousBaseline,
          semuaRiwayat: context.overallBaseline,
        },
        null,
        2,
      ),
      "Buat 3 ringkasan tajam dalam Bahasa Indonesia tentang perbandingan perjalanan terpilih terhadap kebiasaan melaut sebelumnya beserta saran praktis untuk perjalanan berikutnya.",
    ].join("\n\n");
  }

  return [
    "Mode: Evaluasi keseluruhan riwayat berlayar (menggabungkan riwayat sebelumnya dengan perjalanan yang baru selesai).",
    "Tulis seluruh 'headline' dan 'detail' dalam Bahasa Indonesia penuh.",
    "Jangan terpaku hanya pada perjalanan terbaru; soroti pergeseran untung bersih, pemakaian solar dan jarak tempuh, zona serta ikan paling konsisten, dan waktu berangkat paling efektif.",
    "Data ringkasan (JSON):",
    JSON.stringify(
      {
        jumlahTotalRiwayat: context.totalCompletedOrPastTrips,
        perjalananTerbaru: context.targetTrip,
        ringkasanRiwayatSebelumnya: context.previousBaseline,
        ringkasanKeseluruhan: context.overallBaseline,
      },
      null,
      2,
    ),
    "Buat 3 ringkasan dalam Bahasa Indonesia yang membantu nelayan memahami perubahan hasil dibanding perjalanan-perjalanan sebelumnya dan langkah terbaik untuk pelayaran berikutnya.",
  ].join("\n\n");
}
