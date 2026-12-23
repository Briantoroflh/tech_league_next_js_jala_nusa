import { z } from "zod";

export const updateChecklistSchema = z.union([
  z.object({
    markAllReady: z.literal(true),
  }),
  z.object({
    markAllReady: z.literal(false),
  }),
  z.object({
    itemId: z.coerce
      .number()
      .int("itemId harus bilangan bulat")
      .positive("itemId harus lebih dari 0"),
    isChecked: z.boolean(),
  }),
]);

export type UpdateChecklistInput = z.infer<typeof updateChecklistSchema>;
