export const CHECKLIST_GROUPS = [
  {
    category: "supplies",
    title: "Bekal & Perlengkapan",
    items: [
      {
        index: 0,
        label: "Makanan & Minuman",
        description: "Bekal makan dan air minum untuk seluruh awak.",
      },
      {
        index: 1,
        label: "Es Batu",
        description: "Isi kotak es secukupnya supaya ikan tetap segar sampai dermaga.",
      },
      {
        index: 2,
        label: "Bahan Bakar Cadangan",
        description: "Periksa solar dan bahan bakar cadangan kapal.",
      },
      {
        index: 3,
        label: "Kotak P3K",
        description: "Pastikan obat dan perlengkapan pertolongan tersedia.",
      },
      {
        index: 4,
        label: "Alat Komunikasi",
        description: "Pastikan radio dan telepon berfungsi serta terisi daya.",
      },
    ],
  },
  {
    category: "fishing",
    title: "Alat Tangkap",
    items: [
      {
        index: 5,
        label: "Jaring",
        description: "Periksa kondisi jaring dan simpulnya.",
      },
      {
        index: 6,
        label: "Pancing",
        description: "Siapkan pancing, senar, kail, dan umpan.",
      },
      {
        index: 7,
        label: "Bubu",
        description: "Pastikan bubu bersih dan tidak rusak.",
      },
      {
        index: 8,
        label: "Kotak Penyimpanan Ikan",
        description: "Pastikan kotak atau fiber ikan sudah bersih dan siap dipakai.",
      },
      {
        index: 9,
        label: "Peralatan Tambahan",
        description: "Lengkapi sarung tangan, pisau, lampu, dan alat bantu.",
      },
    ],
  },
] as const;

export const DEFAULT_CHECKED_ITEMS = [
  true,
  true,
  true,
  false,
  false,
  true,
  true,
  true,
  false,
  false,
] as const;
