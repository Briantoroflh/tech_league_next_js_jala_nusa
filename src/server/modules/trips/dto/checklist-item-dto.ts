import type { ChecklistCategory } from "../model/trip-model";

export interface TripChecklistItemDto {
  itemId: number;
  itemName: string;
  category: ChecklistCategory;
  isChecked: boolean;
  checkedAt: string | null;
}

export interface UpdateChecklistResultDto {
  tripId: number;
  updatedCount: number;
  readyCount: number;
  totalCount: number;
  checklist: TripChecklistItemDto[];
}
