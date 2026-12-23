import { z } from "zod";

export const triggerWatchdogValidationSchema = z
  .object({
    isSimulated: z.boolean().optional().default(false),
    overrideLat: z.number().finite().min(-90).max(90).optional(),
    overrideLng: z.number().finite().min(-180).max(180).optional(),
    sessionId: z.string().trim().min(1).max(120).optional(),
  })
  .refine(
    (data) =>
      (data.overrideLat === undefined && data.overrideLng === undefined) ||
      (data.overrideLat !== undefined && data.overrideLng !== undefined),
    {
      message: "overrideLat dan overrideLng harus dikirim bersamaan.",
      path: ["overrideLat"],
    },
  );

export type TriggerWatchdogInput = z.infer<
  typeof triggerWatchdogValidationSchema
>;
