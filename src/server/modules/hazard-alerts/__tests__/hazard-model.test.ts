import { describe, expect, it } from "vitest";
import {
  buildGoogleMapsLink,
  calculateHaversineKm,
  calculateHazardRadiusKm,
  classifyEarthquakeSeverity,
  classifyExtremeWaveSeverity,
  determineEvacuationGuidance,
  parseBmkgAutoGempa,
} from "../model/hazard-model";

describe("hazard-model", () => {
  describe("calculateHazardRadiusKm", () => {
    it("returns 0 for small earthquakes without tsunami potential", () => {
      expect(calculateHazardRadiusKm(4.5, false)).toBe(0);
      expect(calculateHazardRadiusKm(2.9, false)).toBe(0);
    });

    it("scales radius by magnitude when there is no tsunami potential", () => {
      expect(calculateHazardRadiusKm(5.2, false)).toBe(100);
      expect(calculateHazardRadiusKm(6.5, false)).toBe(200);
      expect(calculateHazardRadiusKm(7.3, false)).toBe(400);
    });

    it("expands radius when BMKG indicates tsunami potential", () => {
      expect(calculateHazardRadiusKm(4.8, true)).toBe(200);
      expect(calculateHazardRadiusKm(5.5, true)).toBe(250);
      expect(calculateHazardRadiusKm(6.4, true)).toBe(350);
      expect(calculateHazardRadiusKm(7.4, true)).toBe(500);
    });
  });

  describe("severity classification", () => {
    it("classifies earthquake severity properly", () => {
      expect(classifyEarthquakeSeverity(5.3, false)).toBe("WASPADA");
      expect(classifyEarthquakeSeverity(6.2, false)).toBe("SIAGA");
      expect(classifyEarthquakeSeverity(7.1, false)).toBe("AWAS");
      expect(classifyEarthquakeSeverity(5.8, true)).toBe("AWAS");
    });

    it("classifies extreme wave severity properly", () => {
      expect(classifyExtremeWaveSeverity(2.6)).toBe("WASPADA");
      expect(classifyExtremeWaveSeverity(3.1)).toBe("SIAGA");
      expect(classifyExtremeWaveSeverity(3.8)).toBe("AWAS");
    });
  });

  describe("determineEvacuationGuidance", () => {
    it("instructs near-coast vessels to evacuate to high ground on tsunami", () => {
      const guidance = determineEvacuationGuidance({
        hazardType: "TSUNAMI_EARTHQUAKE",
        distanceFromPortKm: 1.5,
      });
      expect(guidance.code).toBe("EVACUATE_HIGH_GROUND");
      expect(guidance.steps.length).toBeGreaterThan(0);
    });

    it("instructs offshore vessels to stay in deep sea and avoid harbor entrance on tsunami", () => {
      const guidance = determineEvacuationGuidance({
        hazardType: "TSUNAMI_EARTHQUAKE",
        distanceFromPortKm: 12.4,
      });
      expect(guidance.code).toBe("MOVE_TO_DEEP_SEA");
      expect(guidance.title.toLowerCase()).toContain("laut dalam");
    });

    it("instructs vessels to seek safe waters on extreme wave", () => {
      const guidance = determineEvacuationGuidance({
        hazardType: "EXTREME_WAVE",
        distanceFromPortKm: 10,
      });
      expect(guidance.code).toBe("SEEK_SAFE_WATERS");
    });
  });

  describe("parseBmkgAutoGempa", () => {
    it("parses standard BMKG autogempa payload without tsunami potential", () => {
      const parsed = parseBmkgAutoGempa({
        Infogempa: {
          gempa: {
            DateTime: "2026-12-23T13:28:36+00:00",
            Coordinates: "-0.31,100.25",
            Magnitude: "5.4",
            Kedalaman: "12 km",
            Wilayah: "13 km barat Bukittinggi",
            Potensi: "Tidak berpotensi tsunami",
          },
        },
      });

      expect(parsed).not.toBeNull();
      expect(parsed?.magnitude).toBe(5.4);
      expect(parsed?.depthKm).toBe(12);
      expect(parsed?.epicenterLat).toBe(-0.31);
      expect(parsed?.epicenterLng).toBe(100.25);
      expect(parsed?.hasTsunamiPotential).toBe(false);
    });

    it("detects tsunami potential from BMKG Potensi field", () => {
      const parsed = parseBmkgAutoGempa({
        Infogempa: {
          gempa: {
            DateTime: "2026-12-24T05:00:00+00:00",
            Coordinates: "-7.25,106.35",
            Magnitude: "7.4",
            Kedalaman: "15 km",
            Wilayah: "45 km BaratDaya Sukabumi",
            Potensi: "Berpotensi TSUNAMI untuk diteruskan pada masyarakat",
          },
        },
      });

      expect(parsed).not.toBeNull();
      expect(parsed?.hasTsunamiPotential).toBe(true);
      expect(parsed?.title).toContain("Tsunami");
    });

    it("returns null for malformed payload", () => {
      expect(parseBmkgAutoGempa(null)).toBeNull();
      expect(parseBmkgAutoGempa({ Infogempa: { gempa: { Magnitude: "abc" } } })).toBeNull();
    });
  });

  describe("geo helpers", () => {
    it("calculates haversine distance accurately", () => {
      expect(calculateHaversineKm(-6.988, 106.544, -6.988, 106.544)).toBe(0);
      const dist = calculateHaversineKm(-6.988, 106.544, -7.25, 106.35);
      expect(dist).toBeGreaterThan(30);
      expect(dist).toBeLessThan(40);
    });

    it("builds a Google Maps link with 6 decimals", () => {
      expect(buildGoogleMapsLink(-7.1, 106.4)).toBe(
        "https://maps.google.com/?q=-7.100000,106.400000",
      );
    });
  });
});
