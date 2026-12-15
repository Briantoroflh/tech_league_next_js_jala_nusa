import { z } from "zod";

export const switchRoleSchema = z.object({
  roleCode: z.enum(["NELAYAN", "PETUGAS_DERMAGA"], {
    error: "roleCode harus bernilai NELAYAN atau PETUGAS_DERMAGA",
  }),
});

export type SwitchRoleInput = z.infer<typeof switchRoleSchema>;
