import { z } from "zod";

export const createVesselSchema = z.object({
  ownerId: z
    .number({ error: "Nakhoda (pemilik kapal) wajib dipilih" })
    .int("ID nakhoda harus berupa bilangan bulat")
    .positive("ID nakhoda harus lebih besar dari 0"),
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
});

export type CreateVesselInput = z.infer<typeof createVesselSchema>;
