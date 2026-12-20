"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { DEFAULT_CHECKED_ITEMS } from "@/client/lib/checklist";

type ChecklistContextValue = {
  checkedItems: boolean[];
  toggleItem: (index: number) => void;
  markAllReady: () => void;
  resetChecklist: () => void;
};

const ChecklistContext = createContext<ChecklistContextValue | null>(null);

export function ChecklistProvider({ children }: { children: ReactNode }) {
  const [checkedItems, setCheckedItems] = useState<boolean[]>([
    ...DEFAULT_CHECKED_ITEMS,
  ]);

  const toggleItem = (index: number) => {
    setCheckedItems((items) =>
      items.map((isChecked, itemIndex) =>
        itemIndex === index ? !isChecked : isChecked,
      ),
    );
  };

  const markAllReady = () => {
    setCheckedItems(Array(DEFAULT_CHECKED_ITEMS.length).fill(true));
  };

  const resetChecklist = () => {
    setCheckedItems(Array(DEFAULT_CHECKED_ITEMS.length).fill(false));
  };

  return (
    <ChecklistContext.Provider
      value={{ checkedItems, toggleItem, markAllReady, resetChecklist }}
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
