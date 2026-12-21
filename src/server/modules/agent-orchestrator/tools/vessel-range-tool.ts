import { FunctionTool } from "@google/adk";
import { z } from "zod";
import type { VesselModuleContract } from "@/server/modules/vessels/contract";

export function createVesselRangeTool(vesselModule: VesselModuleContract) {
  return new FunctionTool({
    name: "get_vessel_and_range",
    description:
      "Mengambil profil kapal dari database dan menghitung radius jangkauan BBM (km) berdasarkan jumlah solar (liter).",
    parameters: z.object({
      vesselId: z.number().int().positive(),
      fuelLiters: z.number().positive(),
    }),
    execute: async ({ vesselId, fuelLiters }) => {
      const vessel = await vesselModule.getVesselById(vesselId);
      if (!vessel) {
        return { found: false, error: `Kapal #${vesselId} tidak ditemukan.` };
      }
      const fuelPerKm = Math.max(0.25, vessel.fuelConsumptionLPerKm);
      const maxRadiusKm = Math.floor(fuelLiters / (fuelPerKm * 2));
      return {
        found: true,
        vesselId: vessel.vesselId,
        vesselName: vessel.vesselName,
        homePortId: vessel.homePort.portId,
        homePortName: vessel.homePort.portName,
        fuelConsumptionLPerKm: vessel.fuelConsumptionLPerKm,
        boxCapacityKg: vessel.boxCapacityKg,
        maxRadiusKm,
      };
    },
  });
}
