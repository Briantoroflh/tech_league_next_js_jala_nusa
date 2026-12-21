import { eq, inArray, or } from "drizzle-orm";
import type { Database } from "@/server/db";
import {
  checklistItems,
  fishChecklistMappings,
  fishSpecies,
  tripChecklists,
  trips,
  tripTargetFishes,
} from "@/server/db/jalanusa-schema";
import type { SavedTripDto, SaveTripInputDto } from "./contract";

export class TripRepository {
  constructor(private readonly db: Database) {}

  async createTripWithChecklist(input: SaveTripInputDto): Promise<SavedTripDto> {
    return this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(trips)
        .values({
          vesselId: input.vesselId,
          captainId: input.captainId,
          departurePortId: input.departurePortId,
          targetZoneId: input.targetZoneId,
          fuelLiters: input.fuelLiters.toFixed(2),
          fuelPricePerLiter: input.fuelPricePerLiter.toFixed(2),
          iceKg: input.iceKg.toFixed(2),
          icePricePerKg: input.icePricePerKg.toFixed(2),
          plannedDepartureAt: new Date(input.plannedDepartureAt),
          estimatedReturnAt: new Date(input.estimatedReturnAt),
          estimatedGrossRevenue: input.estimatedGrossRevenue.toFixed(2),
          status: "IN_PROGRESS",
        })
        .returning();

      let fishIds: number[] = [];
      if (input.targetFishNames.length > 0) {
        const matchedFishes = await tx
          .select({ fishId: fishSpecies.fishId })
          .from(fishSpecies)
          .where(inArray(fishSpecies.commonName, input.targetFishNames));
        fishIds = matchedFishes.map((f) => f.fishId);

        if (fishIds.length > 0) {
          await tx
            .insert(tripTargetFishes)
            .values(
              fishIds.map((fishId) => ({
                tripId: created.tripId,
                fishId,
              })),
            )
            .onConflictDoNothing();
        }
      }

      const defaultItems = await tx
        .select({ itemId: checklistItems.itemId })
        .from(checklistItems)
        .where(
          or(
            eq(checklistItems.category, "KESELAMATAN"),
            eq(checklistItems.category, "BEKAL"),
          ),
        );

      const checklistItemIds = new Set<number>(
        defaultItems.map((i) => i.itemId),
      );

      if (fishIds.length > 0) {
        const mappedItems = await tx
          .select({ itemId: fishChecklistMappings.itemId })
          .from(fishChecklistMappings)
          .where(inArray(fishChecklistMappings.fishId, fishIds));

        for (const item of mappedItems) {
          checklistItemIds.add(item.itemId);
        }
      }

      const checklistList = Array.from(checklistItemIds);
      if (checklistList.length > 0) {
        await tx
          .insert(tripChecklists)
          .values(
            checklistList.map((itemId) => ({
              tripId: created.tripId,
              itemId,
              isChecked: false,
            })),
          )
          .onConflictDoNothing();
      }

      return {
        tripId: created.tripId,
        vesselId: created.vesselId,
        captainId: created.captainId,
        departurePortId: created.departurePortId,
        targetZoneId: created.targetZoneId,
        status: created.status,
        fuelLiters: Number(created.fuelLiters),
        iceKg: Number(created.iceKg),
        estimatedGrossRevenue: Number(created.estimatedGrossRevenue),
        plannedDepartureAt: created.plannedDepartureAt.toISOString(),
        estimatedReturnAt: created.estimatedReturnAt.toISOString(),
        checklistCount: checklistList.length,
        targetFishCount: fishIds.length,
        createdAt: created.createdAt.toISOString(),
      };
    });
  }

  async findById(tripId: number): Promise<SavedTripDto | null> {
    const [row] = await this.db
      .select()
      .from(trips)
      .where(eq(trips.tripId, tripId))
      .limit(1);

    if (!row) return null;

    const targetRows = await this.db
      .select({ fishId: tripTargetFishes.fishId })
      .from(tripTargetFishes)
      .where(eq(tripTargetFishes.tripId, tripId));

    const checklistRows = await this.db
      .select({ itemId: tripChecklists.itemId })
      .from(tripChecklists)
      .where(eq(tripChecklists.tripId, tripId));

    return {
      tripId: row.tripId,
      vesselId: row.vesselId,
      captainId: row.captainId,
      departurePortId: row.departurePortId,
      targetZoneId: row.targetZoneId,
      status: row.status,
      fuelLiters: Number(row.fuelLiters),
      iceKg: Number(row.iceKg),
      estimatedGrossRevenue: Number(row.estimatedGrossRevenue),
      plannedDepartureAt: row.plannedDepartureAt.toISOString(),
      estimatedReturnAt: row.estimatedReturnAt.toISOString(),
      checklistCount: checklistRows.length,
      targetFishCount: targetRows.length,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
