import { z } from "zod";

export const listPortsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, "Kata kunci pencarian maksimal 100 karakter")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export type ListPortsQuery = z.infer<typeof listPortsQuerySchema>;

export const listVesselsQuerySchema = z.object({
  homePortId: z
    .string()
    .optional()
    .transform((value) => (value && value.trim().length > 0 ? value.trim() : undefined))
    .refine(
      (value) => value === undefined || /^[1-9]\d*$/.test(value),
      "homePortId harus berupa integer positif",
    )
    .transform((value) => (value === undefined ? undefined : Number(value))),
  search: z
    .string()
    .trim()
    .max(100, "Kata kunci pencarian maksimal 100 karakter")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

export type ListVesselsQuery = z.infer<typeof listVesselsQuerySchema>;

export const vesselIdParamSchema = z
  .string()
  .trim()
  .refine(
    (value) => /^[1-9]\d*$/.test(value),
    "ID kapal harus berupa integer positif",
  )
  .transform((value) => Number(value));
