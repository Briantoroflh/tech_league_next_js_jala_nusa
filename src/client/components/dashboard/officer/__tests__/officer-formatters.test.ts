import { describe, expect, it } from "vitest";
import {
  formatOverdueDuration,
  formatRemainingEta,
  formatWibTime,
  getSafetyStatusMeta,
} from "../officer-formatters";

describe("officer-formatters", () => {
  it("formats overdue duration into hours and minutes", () => {
    expect(formatOverdueDuration(0)).toBe("+0 menit");
    expect(formatOverdueDuration(45)).toBe("+45 menit");
    expect(formatOverdueDuration(120)).toBe("+2 jam");
    expect(formatOverdueDuration(135)).toBe("+2 jam 15 menit");
  });

  it("formats remaining ETA cleanly", () => {
    expect(formatRemainingEta(35)).toBe("Sisa 35 mnt");
    expect(formatRemainingEta(60)).toBe("Sisa 1 jam");
    expect(formatRemainingEta(95)).toBe("Sisa 1j 35m");
  });

  it("maps safety status metadata accurately", () => {
    expect(getSafetyStatusMeta("HIJAU_AMAN").label).toBe("Aman");
    expect(getSafetyStatusMeta("KUNING_WASPADA").label).toBe("Waspada");
    expect(getSafetyStatusMeta("MERAH_BAHAYA").label).toBe("Bahaya");
  });

  it("handles invalid or null timestamps safely", () => {
    expect(formatWibTime(null)).toBe("-");
    expect(formatWibTime("invalid-date")).toBe("-");
    expect(formatWibTime("2026-12-24T07:30:00.000Z")).toContain("WIB");
  });
});
