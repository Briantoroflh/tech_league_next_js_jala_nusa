"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Anchor,
  ArrowRight,
  Check,
  CheckCircle2,
  Compass,
  Edit3,
  Fuel,
  Gauge,
  Package,
  Phone,
  Radio,
  ShieldCheck,
  Ship,
  UserRound,
  X,
} from "lucide-react";
import Header from "@/client/components/header";
import HeaderTitle from "@/client/components/header-title";
import { Card, CardTitle } from "@/client/components/card";
import BoatIllustration from "@/client/components/boat-illustration";
import { SHIPS } from "@/client/lib/data";
import { updateVesselProfile, useJalaNusaState } from "@/client/lib/jalanusa-store";

const SHIP_DEFAULTS: Record<
  string,
  { captainName: string; engineHp: number; fuelConsumptionLPerKm: number; boxCapacityKg: number; tankLiters: number }
> = {
  "KM Bahari 02": {
    captainName: "Pak Budi Santoso",
    engineHp: 40,
    fuelConsumptionLPerKm: 0.625,
    boxCapacityKg: 120,
    tankLiters: 120,
  },
  "KM Samudra 05": {
    captainName: "Pak Hendra Wijaya",
    engineHp: 60,
    fuelConsumptionLPerKm: 0.75,
    boxCapacityKg: 180,
    tankLiters: 150,
  },
  "KM Nusantara 01": {
    captainName: "Pak Rahmat Hidayat",
    engineHp: 30,
    fuelConsumptionLPerKm: 0.5,
    boxCapacityKg: 100,
    tankLiters: 100,
  },
};

export default function ProfilKapalClient() {
  const state = useJalaNusaState();
  const vessel = state.vessel;

  const [editing, setEditing] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const [draftVesselName, setDraftVesselName] = useState(vessel.vesselName);
  const [draftCaptainName, setDraftCaptainName] = useState(vessel.captainName);
  const [draftHomePort, setDraftHomePort] = useState(vessel.homePort);
  const [draftEngineHp, setDraftEngineHp] = useState(String(vessel.engineHp));
  const [draftFuelRate, setDraftFuelRate] = useState(
    String(vessel.fuelConsumptionLPerKm),
  );
  const [draftBoxCap, setDraftBoxCap] = useState(String(vessel.boxCapacityKg));

  const tankLiters = SHIP_DEFAULTS[vessel.vesselName]?.tankLiters ?? 120;
  const maxRoundTripKm = Math.round(
    tankLiters / Math.max(0.25, vessel.fuelConsumptionLPerKm),
  );

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2800);
  };

  const openEdit = () => {
    setDraftVesselName(vessel.vesselName);
    setDraftCaptainName(vessel.captainName);
    setDraftHomePort(vessel.homePort);
    setDraftEngineHp(String(vessel.engineHp));
    setDraftFuelRate(String(vessel.fuelConsumptionLPerKm));
    setDraftBoxCap(String(vessel.boxCapacityKg));
    setEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateVesselProfile({
      vesselName: draftVesselName.trim() || vessel.vesselName,
      captainName: draftCaptainName.trim() || vessel.captainName,
      homePort: draftHomePort.trim() || vessel.homePort,
      engineHp: Math.max(5, Math.min(300, Number(draftEngineHp) || vessel.engineHp)),
      fuelConsumptionLPerKm: Math.max(
        0.25,
        Math.min(5, Number(draftFuelRate) || vessel.fuelConsumptionLPerKm),
      ),
      boxCapacityKg: Math.max(
        20,
        Math.min(1000, Number(draftBoxCap) || vessel.boxCapacityKg),
      ),
    });
    setEditing(false);
    flashNotice("Data kapal berhasil disimpan dan langsung dipakai di Rencana Melaut.");
  };

  const handleSelectShip = (shipName: string) => {
    const preset = SHIP_DEFAULTS[shipName];
    if (preset) {
      updateVesselProfile({
        vesselName: shipName,
        captainName: preset.captainName,
        engineHp: preset.engineHp,
        fuelConsumptionLPerKm: preset.fuelConsumptionLPerKm,
        boxCapacityKg: preset.boxCapacityKg,
      });
    } else {
      updateVesselProfile({ vesselName: shipName });
    }
    setEditing(false);
    flashNotice(`Kapal aktif diganti ke ${shipName}.`);
  };

  const fleetSpecs = [
    {
      label: "Nakhoda Penanggung Jawab",
      value: vessel.captainName,
      Icon: UserRound,
    },
    {
      label: "Dermaga Sandar",
      value: vessel.homePort,
      Icon: Anchor,
    },
    {
      label: "Kapasitas Solar & Jarak Aman",
      value: `${tankLiters} Liter (kira-kira ±${maxRoundTripKm} km pulang-pergi)`,
      Icon: Fuel,
    },
    {
      label: "Tenaga Mesin & Kotak Ikan",
      value: `${vessel.engineHp} PK · muat hingga ${vessel.boxCapacityKg} kg`,
      Icon: Gauge,
    },
    {
      label: "Pengingat Telat Pulang",
      value: "Aktif (+90 menit otomatis kabari Telegram Posko)",
      Icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<Ship size={26} strokeWidth={2} />}
          title="Profil Kapal & Posko"
          subtitle="Data kapal, perkiraan jarak solar, dan jalur laporan ke posko"
        />
      </Header>

      <main className="mx-auto w-full max-w-360 space-y-5 p-4 sm:p-6">
        {savedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="jn-anim-enter flex items-center gap-2 rounded-2xl border border-emerald-200 bg-safe-50 px-4 py-3 text-sm font-bold text-safe-700"
          >
            <CheckCircle2 size={18} className="shrink-0" aria-hidden="true" />
            <span>{savedNotice}</span>
          </div>
        )}

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(300px,1fr)] xl:items-start">
          {/* Kartu Data Kapal Utama */}
          <Card className="p-4 sm:p-6">
            <CardTitle
              icon={<Ship size={20} />}
              aside={
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-safe-50 px-2.5 py-1 text-[11px] font-bold text-safe-700">
                    <Radio size={13} aria-hidden="true" /> Aktif Terpantau
                  </span>
                  {!editing && (
                    <button
                      type="button"
                      onClick={openEdit}
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-bold text-navy-800 transition hover:bg-navy-50"
                    >
                      <Edit3 size={13} aria-hidden="true" />
                      Ubah Data
                    </button>
                  )}
                </div>
              }
            >
              {vessel.vesselName}
            </CardTitle>

            <div className="mt-4 grid gap-4 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-stretch">
              <div className="flex flex-col gap-3">
                <BoatIllustration
                  className="h-44 w-full rounded-2xl sm:min-h-52 sm:flex-1"
                  alt={`Ilustrasi ${vessel.vesselName}`}
                />
                <div className="rounded-2xl border border-navy-100 bg-navy-50/50 p-3 text-center">
                  <p className="text-[11px] font-semibold text-muted">
                    Rata-rata pakai solar
                  </p>
                  <p className="mt-0.5 text-base font-extrabold text-navy-900">
                    {vessel.fuelConsumptionLPerKm} L / km
                  </p>
                </div>
              </div>

              {editing ? (
                <form onSubmit={handleSave} className="space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-slate-700">
                      Nama Kapal
                      <input
                        type="text"
                        required
                        value={draftVesselName}
                        onChange={(e) => setDraftVesselName(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
                      />
                    </label>
                    <label className="block text-xs font-bold text-slate-700">
                      Nama Nakhoda
                      <input
                        type="text"
                        required
                        value={draftCaptainName}
                        onChange={(e) => setDraftCaptainName(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
                      />
                    </label>
                    <label className="block text-xs font-bold text-slate-700 sm:col-span-2">
                      Dermaga Sandar
                      <input
                        type="text"
                        required
                        value={draftHomePort}
                        onChange={(e) => setDraftHomePort(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
                      />
                    </label>
                    <label className="block text-xs font-bold text-slate-700">
                      Tenaga Mesin (PK)
                      <input
                        type="number"
                        min={5}
                        max={300}
                        value={draftEngineHp}
                        onChange={(e) => setDraftEngineHp(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
                      />
                    </label>
                    <label className="block text-xs font-bold text-slate-700">
                      Solar per km (Liter)
                      <input
                        type="number"
                        step={0.05}
                        min={0.25}
                        max={5}
                        value={draftFuelRate}
                        onChange={(e) => setDraftFuelRate(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
                      />
                    </label>
                    <label className="block text-xs font-bold text-slate-700 sm:col-span-2">
                      Kapasitas Kotak Ikan (kg)
                      <input
                        type="number"
                        min={20}
                        max={1000}
                        value={draftBoxCap}
                        onChange={(e) => setDraftBoxCap(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
                      />
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="submit"
                      className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-navy-700 px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-navy-800"
                    >
                      <Check size={16} aria-hidden="true" />
                      Simpan Perubahan
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
                    >
                      <X size={16} aria-hidden="true" />
                      Batal
                    </button>
                  </div>
                </form>
              ) : (
                <dl className="space-y-2.5">
                  {fleetSpecs.map(({ label, value, Icon }) => (
                    <div
                      key={label}
                      className="flex items-start gap-3 rounded-2xl border border-line bg-page/60 px-3.5 py-3"
                    >
                      <Icon
                        size={18}
                        className="mt-0.5 shrink-0 text-navy-700"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <dt className="text-[11px] font-semibold text-muted">
                          {label}
                        </dt>
                        <dd className="mt-0.5 text-sm font-extrabold leading-snug text-ink">
                          {value}
                        </dd>
                      </div>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          </Card>

          {/* Kartu Pilih Armada & Posko */}
          <Card className="flex flex-col justify-between p-4 sm:p-6">
            <div>
              <CardTitle icon={<Phone size={20} />}>
                Pilih Kapal &amp; Posko Dermaga
              </CardTitle>
              <p className="mt-1 text-xs leading-relaxed text-muted sm:text-[13px]">
                Ketuk salah satu kapal di bawah untuk mengganti kapal aktif.
                Semua kapal terhubung ke laporan otomatis grup Telegram Posko.
              </p>

              <ul className="mt-4 space-y-2">
                {SHIPS.map((ship) => {
                  const isActive = vessel.vesselName === ship;
                  const meta = SHIP_DEFAULTS[ship];
                  return (
                    <li key={ship}>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleSelectShip(ship)}
                        className={`flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-3 text-left transition ${
                          isActive
                            ? "border-navy-700 bg-navy-50/70 ring-2 ring-navy-700/15"
                            : "border-line bg-white hover:border-navy-300 hover:bg-slate-50"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`grid size-9 shrink-0 place-items-center rounded-xl ${
                              isActive
                                ? "bg-navy-700 text-white"
                                : "bg-slate-100 text-navy-700"
                            }`}
                          >
                            <Ship size={17} aria-hidden="true" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-extrabold text-ink">
                              {ship}
                            </span>
                            {meta && (
                              <span className="flex items-center gap-1.5 truncate text-[11px] font-medium text-muted">
                                <Package size={11} aria-hidden="true" />
                                {meta.engineHp} PK · muat {meta.boxCapacityKg} kg
                              </span>
                            )}
                          </span>
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            isActive
                              ? "bg-safe-50 text-safe-700"
                              : "bg-navy-50 text-navy-700"
                          }`}
                        >
                          {isActive ? "Sedang Dipakai" : "Pilih"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <Link
              href="/perencana"
              className="mt-5 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-3 text-sm font-extrabold text-[#0e1636] shadow-sm transition hover:brightness-105"
            >
              <Compass size={17} aria-hidden="true" />
              Rencanakan Pelayaran Sekarang
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </Card>
        </div>
      </main>
    </div>
  );
}
