"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { DEFAULT_CHECKED_ITEMS } from "@/client/lib/checklist";
import {
  fetchActiveTrip,
  patchTripChecklist,
  type ActiveTripData,
  type TripChecklistItem,
} from "@/client/lib/trips-api";

type ChecklistContextValue = {
  checkedItems: boolean[];
  toggleItem: (index: number) => void;
  markAllReady: () => void;
  resetChecklist: () => void;
  activeTrip: ActiveTripData | null;
  checklistItems: TripChecklistItem[];
  isSyncedWithServer: boolean;
  isLoading: boolean;
  syncError: string | null;
  clearSyncError: () => void;
  toggleItemById: (itemId: number) => void;
  refreshActiveTrip: () => Promise<void>;
};

const ChecklistContext = createContext<ChecklistContextValue | null>(null);

export function ChecklistProvider({ children }: { children: ReactNode }) {
  const [fallbackChecked, setFallbackChecked] = useState<boolean[]>([
    ...DEFAULT_CHECKED_ITEMS,
  ]);
  const [activeTrip, setActiveTrip] = useState<ActiveTripData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const refreshActiveTrip = useCallback(async () => {
    try {
      const trip = await fetchActiveTrip();
      setActiveTrip(trip);
      setSyncError(null);
    } catch {
      setActiveTrip(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshActiveTrip();
  }, [refreshActiveTrip]);

  const isSyncedWithServer = Boolean(
    activeTrip && activeTrip.checklist.length > 0,
  );
  const checklistItems = activeTrip?.checklist ?? [];

  const checkedItems = isSyncedWithServer
    ? checklistItems.map((item) => item.isChecked)
    : fallbackChecked;

  const toggleItemById = useCallback(
    (itemId: number) => {
      if (!activeTrip) return;
      const target = activeTrip.checklist.find((i) => i.itemId === itemId);
      if (!target) return;

      const nextChecked = !target.isChecked;
      const previousChecklist = activeTrip.checklist;
      const optimisticChecklist = previousChecklist.map((item) =>
        item.itemId === itemId
          ? {
              ...item,
              isChecked: nextChecked,
              checkedAt: nextChecked ? new Date().toISOString() : null,
            }
          : item,
      );

      setSyncError(null);
      setActiveTrip((prev) =>
        prev ? { ...prev, checklist: optimisticChecklist } : prev,
      );

      void patchTripChecklist(activeTrip.tripId, {
        itemId,
        isChecked: nextChecked,
      })
        .then((res) => {
          setActiveTrip((prev) =>
            prev ? { ...prev, checklist: res.checklist } : prev,
          );
        })
        .catch(() => {
          setActiveTrip((prev) =>
            prev ? { ...prev, checklist: previousChecklist } : prev,
          );
          setSyncError("Gagal menyimpan centang. Periksa koneksi lalu coba lagi.");
        });
    },
    [activeTrip],
  );

  const toggleItem = useCallback(
    (index: number) => {
      if (isSyncedWithServer) {
        const target = checklistItems[index];
        if (target) {
          toggleItemById(target.itemId);
        }
        return;
      }

      setFallbackChecked((items) =>
        items.map((isChecked, itemIndex) =>
          itemIndex === index ? !isChecked : isChecked,
        ),
      );
    },
    [isSyncedWithServer, checklistItems, toggleItemById],
  );

  const markAllReady = useCallback(() => {
    if (isSyncedWithServer && activeTrip) {
      const previousChecklist = activeTrip.checklist;
      const nowIso = new Date().toISOString();
      setSyncError(null);
      setActiveTrip((prev) =>
        prev
          ? {
              ...prev,
              checklist: prev.checklist.map((item) => ({
                ...item,
                isChecked: true,
                checkedAt: item.checkedAt ?? nowIso,
              })),
            }
          : prev,
      );

      void patchTripChecklist(activeTrip.tripId, { markAllReady: true })
        .then((res) => {
          setActiveTrip((prev) =>
            prev ? { ...prev, checklist: res.checklist } : prev,
          );
        })
        .catch(() => {
          setActiveTrip((prev) =>
            prev ? { ...prev, checklist: previousChecklist } : prev,
          );
          setSyncError(
            "Gagal menandai semua siap. Periksa koneksi lalu coba lagi.",
          );
        });
      return;
    }

    setFallbackChecked(Array(DEFAULT_CHECKED_ITEMS.length).fill(true));
  }, [isSyncedWithServer, activeTrip]);

  const resetChecklist = useCallback(() => {
    if (isSyncedWithServer && activeTrip) {
      const previousChecklist = activeTrip.checklist;
      setSyncError(null);
      setActiveTrip((prev) =>
        prev
          ? {
              ...prev,
              checklist: prev.checklist.map((item) => ({
                ...item,
                isChecked: false,
                checkedAt: null,
              })),
            }
          : prev,
      );

      void patchTripChecklist(activeTrip.tripId, { markAllReady: false })
        .then((res) => {
          setActiveTrip((prev) =>
            prev ? { ...prev, checklist: res.checklist } : prev,
          );
        })
        .catch(() => {
          setActiveTrip((prev) =>
            prev ? { ...prev, checklist: previousChecklist } : prev,
          );
          setSyncError(
            "Gagal mereset checklist. Periksa koneksi lalu coba lagi.",
          );
        });
      return;
    }

    setFallbackChecked(Array(DEFAULT_CHECKED_ITEMS.length).fill(false));
  }, [isSyncedWithServer, activeTrip]);

  const clearSyncError = useCallback(() => setSyncError(null), []);

  return (
    <ChecklistContext.Provider
      value={{
        checkedItems,
        toggleItem,
        markAllReady,
        resetChecklist,
        activeTrip,
        checklistItems,
        isSyncedWithServer,
        isLoading,
        syncError,
        clearSyncError,
        toggleItemById,
        refreshActiveTrip,
      }}
    >
      {children}
    </ChecklistContext.Provider>
  );
}

export function useChecklist() {
  const context = useContext(ChecklistContext);

  if (!context) {
    throw new Error("useChecklist must be used within a ChecklistProvider");
  }

  return context;
}
