import { z } from "zod";

const gpsCoordinateItemSchema = z.object({
  latitude: z
    .number()
    .finite("Latitude harus berupa angka valid.")
    .min(-90, "Latitude minimal -90.")
    .max(90, "Latitude maksimal 90."),
  longitude: z
    .number()
    .finite("Longitude harus berupa angka valid.")
    .min(-180, "Longitude minimal -180.")
    .max(180, "Longitude maksimal 180."),
  recordedAt: z.string().datetime({ offset: true }).optional(),
});

const singleGpsSchema = gpsCoordinateItemSchema.extend({
  zoneState: z.enum(["ONLINE", "LEAVING_RANGE", "OFFLINE_SYNC"]).optional(),
});

const batchGpsSchema = z.object({
  points: z
    .array(gpsCoordinateItemSchema)
    .min(1, "Minimal 1 titik GPS harus dikirim.")
    .max(100, "Maksimal 100 titik GPS per sinkronisasi."),
  zoneState: z.enum(["ONLINE", "LEAVING_RANGE", "OFFLINE_SYNC"]).optional(),
});

export const recordGpsValidationSchema = z.union([
  batchGpsSchema,
  singleGpsSchema,
]);

export type RecordGpsInput = z.infer<typeof recordGpsValidationSchema>;
export type GpsCoordinateItemInput = z.infer<typeof gpsCoordinateItemSchema>;
