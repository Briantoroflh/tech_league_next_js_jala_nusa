import { z } from "zod";

export const updateVesselSchema = z.object({
  vesselName: z
    .string({ error: "Nama kapal wajib berupa teks" })
    .trim()
    .min(2, "Nama kapal minimal 2 karakter")
    .max(100, "Nama kapal maksimal 100 karakter"),
  homePortId: z
    .number({ error: "Dermaga asal wajib berupa angka" })
    .int("Dermaga asal harus berupa bilangan bulat")
    .positive("Dermaga asal harus lebih besar dari 0"),
  engineHp: z
    .number({ error: "Tenaga mesin wajib berupa angka" })
    .int("Tenaga mesin harus berupa bilangan bulat")
    .positive("Tenaga mesin harus lebih besar dari 0")
    .max(5000, "Tenaga mesin maksimal 5000 HP"),
  boxCapacityKg: z
    .number({ error: "Kapasitas boks wajib berupa angka" })
    .positive("Kapasitas boks harus lebih besar dari 0")
    .max(999999.99, "Kapasitas boks maksimal 999999.99 kg"),
  fuelConsumptionLPerKm: z
    .number({ error: "Konsumsi BBM wajib berupa angka" })
    .positive("Harus lebih besar dari 0")
    .max(9999.99, "Konsumsi BBM maksimal 9999.99 L/km"),
  captainName: z
    .string({ error: "Nama nakhoda wajib berupa teks" })
    .trim()
    .min(2, "Nama nakhoda minimal 2 karakter")
    .max(100, "Nama nakhoda maksimal 100 karakter")
    .optional(),
  phoneNumber: z
    .string({ error: "Nomor telepon wajib berupa teks" })
    .trim()
    .max(20, "Nomor telepon maksimal 20 karakter")
    .nullable()
    .optional(),
  address: z
    .string({ error: "Alamat wajib berupa teks" })
    .trim()
    .max(500, "Alamat maksimal 500 karakter")
    .nullable()
    .optional(),
  gender: z
    .string({ error: "Jenis kelamin wajib berupa teks" })
    .trim()
    .max(20, "Jenis kelamin maksimal 20 karakter")
    .nullable()
    .optional(),
  age: z
    .number({ error: "Usia wajib berupa angka" })
    .int("Usia harus berupa bilangan bulat")
    .min(0, "Usia minimal 0")
    .max(150, "Usia maksimal 150")
    .nullable()
    .optional(),
  nik: z
    .string({ error: "NIK wajib berupa teks" })
    .trim()
    .regex(/^\d{16}$/, "NIK harus terdiri dari 16 digit angka")
    .nullable()
    .optional(),
});

export type UpdateVesselInput = z.infer<typeof updateVesselSchema>;
