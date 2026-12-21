import { LlmAgent, SequentialAgent } from "@google/adk";
import type { MarineWeatherModuleContract } from "@/server/modules/marine-weather/contract";
import type { MarketSyncModuleContract } from "@/server/modules/market-sync/contract";
import type { TripPlannerModuleContract } from "@/server/modules/trip-planner/contract";
import type { VesselModuleContract } from "@/server/modules/vessels/contract";
import { OpenRouterLlm } from "../llm/openrouter-llm";
import { createMarineWeatherTool } from "../tools/marine-weather-tool";
import { createMarketSyncTool } from "../tools/market-sync-tool";
import { createTripProfitTool } from "../tools/trip-profit-tool";
import { createVesselRangeTool } from "../tools/vessel-range-tool";

export interface TripPlannerWorkflowDeps {
  vesselModule: VesselModuleContract;
  marketSyncModule: MarketSyncModuleContract;
  marineWeatherModule: MarineWeatherModuleContract;
  tripPlannerModule: TripPlannerModuleContract;
  modelName?: string;
}

/**
 * Membangun workflow ADK SequentialAgent yang strictly HANYA memiliki akses
 * ke 4 tool perencanaan (read/sync/evaluate) dan berhenti di WAITING_HITL.
 * Tool penyimpanan trip (Modul 06) dan kirim Telegram (Modul 08) sengaja
 * TIDAK diberikan ke agent ini untuk menjamin guardrail HITL.
 */
export function buildTripPlannerSequentialAgent(
  deps: TripPlannerWorkflowDeps,
): SequentialAgent {
  const llm = new OpenRouterLlm({
    model: deps.modelName,
    appName: "JalaNusa Trip Planner ADK",
  });

  const vesselRadiusAgent = new LlmAgent({
    name: "vessel_radius_agent",
    model: llm,
    description:
      "Mengambil profil kapal dan menghitung radius jangkauan BBM dari modal solar.",
    instruction:
      "Panggil tool get_vessel_and_range dengan vesselId dan fuelLiters dari pesan pengguna. Kembalikan ringkasan singkat hasil tool tersebut dalam bahasa Indonesia.",
    tools: [createVesselRangeTool(deps.vesselModule)],
    outputKey: "vessel_range_summary",
  });

  const marketSyncAgent = new LlmAgent({
    name: "market_sync_agent",
    model: llm,
    description:
      "Menyinkronkan harga ikan harian TPI dan musim ikan terbaru.",
    instruction:
      "Panggil tool sync_fish_market_data (gunakan homePortId dari langkah sebelumnya jika tersedia). Kembalikan ringkasan harga TPI terbaru dalam bahasa Indonesia.",
    tools: [createMarketSyncTool(deps.marketSyncModule)],
    outputKey: "market_sync_summary",
  });

  const marineWeatherAgent = new LlmAgent({
    name: "marine_weather_agent",
    model: llm,
    description:
      "Mengecek tinggi ombak, kecepatan angin, dan status keamanan zona laut.",
    instruction:
      "Panggil tool get_marine_weather dengan simulateStorm sesuai input pengguna. Kembalikan ringkasan status cuaca setiap zona dalam bahasa Indonesia.",
    tools: [createMarineWeatherTool(deps.marineWeatherModule)],
    outputKey: "marine_weather_summary",
  });

  const profitRankingAgent = new LlmAgent({
    name: "profit_ranking_agent",
    model: llm,
    description:
      "Menghitung estimasi untung bersih dan menyusun peringkat zona terbaik.",
    instruction:
      "Panggil tool calculate_trip_profit dengan vesselId, fuelLiters, iceKg, departureTime, durationHours, dan simulateStorm dari input pengguna. Kembalikan ringkasan hasil peringkat zona dalam bahasa Indonesia.",
    tools: [createTripProfitTool(deps.tripPlannerModule)],
    outputKey: "profit_ranking_summary",
  });

  const advisorAgent = new LlmAgent({
    name: "planner_advisor_agent",
    model: llm,
    includeContents: "none",
    description:
      "Menyusun ringkasan naratif menyeluruh yang padat, jelas, dan informatif dari keseluruhan hasil workflow perencanaan melaut sebelum gerbang HITL.",
    instruction: `Anda adalah asisten perencanaan melaut JalaNusa. Gunakan HANYA ringkasan hasil berikut untuk menulis SATU ringkasan akhir yang utuh, mengalir alami, dan informatif dalam 2-3 paragraf singkat bahasa Indonesia (JANGAN gunakan daftar bernomor per langkah/workflow).

Data Ringkasan Workflow:
- Kapal & Jangkauan BBM: {vessel_range_summary}
- Pasar Ikan & TPI: {market_sync_summary}
- Cuaca & Keselamatan Laut: {marine_weather_summary}
- Perhitungan Profit & Peringkat Zona: {profit_ranking_summary}

Pastikan ringkasan memuat secara jelas dan natural:
- Gunakan istilah "rekomendasi perencanaan zona" (jangan memakai kata "rencana melaut" yang seolah sudah final). Sebutkan zona terbaik yang direkomendasikan beserta nama kapal, dermaga asal, modal (solar & es), jadwal berangkat–pulang, dan radius jangkauan pulang-pergi.
- Detail potensi tangkapan (jenis ikan target, perkiraan kg, harga TPI terbaru), kondisi cuaca & keamanan laut (ombak & angin), serta perbandingan yang jelas antar zona lainnya (selisih untung bersih, kondisi ombak, dan alasan zona lain kalah bersaing atau dihindari karena ombak >1,8 m / kurang solar).
- Penutup singkat yang jelas bahwa rekomendasi perencanaan zona ini masih menunggu persetujuan Nakhoda sebelum disimpan ke jadwal pelayaran dan dikirim ke Grup Posko Telegram.

Jangan mengarang angka baru di luar data di atas.`,
    outputKey: "ai_brief",
  });

  return new SequentialAgent({
    name: "jalanusa_trip_planner_workflow",
    description:
      "Workflow perencanaan melaut berurutan JalaNusa yang berhenti di gerbang HITL.",
    subAgents: [
      vesselRadiusAgent,
      marketSyncAgent,
      marineWeatherAgent,
      profitRankingAgent,
      advisorAgent,
    ],
  });
}
