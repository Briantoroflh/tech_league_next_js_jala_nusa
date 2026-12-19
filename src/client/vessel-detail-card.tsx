"use client";

import { useState, type FormEvent } from "react";
import {
  Anchor,
  Fuel,
  Loader2,
  Package,
  Pencil,
  Radio,
  Save,
  ShieldCheck,
  Ship,
  X,
} from "lucide-react";
import { Card, CardTitle } from "@/client/components/card";
import BoatIllustration from "@/client/components/boat-illustration";
import { SearchableSelect } from "@/client/components/ui/searchable-select";
import {
  updateVessel,
  VesselApiError,
  type SelectOptionDto,
  type VesselProfileDto,
} from "@/client/lib/vessel-api";

interface VesselDetailCardProps {
  vessel: VesselProfileDto;
  portOptions: SelectOptionDto<number>[];
  onSaved: (saved: VesselProfileDto) => void;
  onNotify: (tone: "success" | "error", text: string) => void;
}

interface DetailFormState {
  vesselName: string;
  homePortId: number | null;
  engineHp: string;
  boxCapacityKg: string;
  fuelConsumptionLPerKm: string;
}

function toDetailForm(vessel: VesselProfileDto): DetailFormState {
  return {
    vesselName: vessel.vesselName,
    homePortId: vessel.homePort.portId,
    engineHp: String(vessel.engineHp),
    boxCapacityKg: String(vessel.boxCapacityKg),
    fuelConsumptionLPerKm: String(vessel.fuelConsumptionLPerKm),
  };
}

export function VesselDetailCard({
  vessel,
  portOptions,
  onSaved,
  onNotify,
}: VesselDetailCardProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<DetailFormState>(() => toDetailForm(vessel));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function enterEditMode() {
    setForm(toDetailForm(vessel));
    setFieldErrors({});
    setFormError(null);
    setEditing(true);
  }

  function cancelEdit() {
    if (saving) return;
    setForm(toDetailForm(vessel));
    setFieldErrors({});
    setFormError(null);
    setEditing(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const localErrors: Record<string, string> = {};
    const trimmedName = form.vesselName.trim();
    const homePortId = form.homePortId ?? 0;
    const engineHp = Number(form.engineHp);
    const boxCapacityKg = Number(form.boxCapacityKg);
    const fuelConsumptionLPerKm = Number(form.fuelConsumptionLPerKm);

    if (trimmedName.length < 2) {
      localErrors.vesselName = "Nama kapal minimal 2 karakter";
    }
    if (!Number.isInteger(homePortId) || homePortId <= 0) {
      localErrors.homePortId = "Pilih dermaga asal yang valid";
    }
    if (!Number.isInteger(engineHp) || engineHp <= 0) {
      localErrors.engineHp = "Tenaga mesin harus bilangan bulat lebih dari 0";
    }
    if (!Number.isFinite(boxCapacityKg) || boxCapacityKg <= 0) {
      localErrors.boxCapacityKg = "Kapasitas boks harus lebih besar dari 0";
    }
    if (
      !Number.isFinite(fuelConsumptionLPerKm) ||
      fuelConsumptionLPerKm <= 0
    ) {
      localErrors.fuelConsumptionLPerKm =
        "Konsumsi BBM harus lebih besar dari 0";
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setFormError("Periksa kembali kolom yang ditandai.");
      return;
    }

    setSaving(true);
    try {
      const saved = await updateVessel(vessel.vesselId, {
        vesselName: trimmedName,
        homePortId,
        engineHp,
        boxCapacityKg,
        fuelConsumptionLPerKm,
      });

      onSaved(saved);
      setEditing(false);
      onNotify("success", `Profil ${saved.vesselName} berhasil diperbarui.`);
    } catch (error) {
      if (error instanceof VesselApiError) {
        setFieldErrors(error.getFieldErrors());
        setFormError(error.message);
      } else {
        setFormError("Gagal menyimpan perubahan profil kapal.");
      }
    } finally {
      setSaving(false);
    }
  }

  const fleetSpecs = [
    {
      label: "Dermaga Sandar",
      value: `${vessel.homePort.portName} (${vessel.homePort.latitude.toFixed(4)}, ${vessel.homePort.longitude.toFixed(4)})`,
      Icon: Anchor,
    },
    {
      label: "Tenaga Mesin & Konsumsi BBM",
      value: `${vessel.engineHp} HP · ${vessel.fuelConsumptionLPerKm} L/km`,
      Icon: Fuel,
    },
    {
      label: "Kapasitas Boks Ikan",
      value: `${vessel.boxCapacityKg} kg`,
      Icon: Package,
    },
    {
      label: "Watchdog Telat Pulang",
      value: "Aktif (+90 menit otomatis ke Telegram Posko)",
      Icon: ShieldCheck,
    },
  ];

  return (
    <Card className="p-4 sm:p-5">
      <CardTitle
        icon={<Ship size={20} />}
        aside={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-safe-50 px-2.5 py-1 text-[11px] font-bold text-safe-700">
              <Radio size={13} /> Kapal Aktif
            </span>
            {!editing && (
              <button
                type="button"
                onClick={enterEditMode}
                className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-[11px] font-bold text-navy-800 transition hover:bg-navy-50"
              >
                <Pencil size={12} /> Ubah
              </button>
            )}
          </div>
        }
      >
        {vessel.vesselName}
      </CardTitle>

      <div className="mt-3 grid gap-4 sm:grid-cols-[190px_minmax(0,1fr)]">
        <BoatIllustration
          className="h-44 w-full rounded-xl"
          alt={`Ilustrasi ${vessel.vesselName}`}
        />

        {editing ? (
          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <label className="block text-xs font-bold text-slate-700">
              Nama Kapal
              <input
                type="text"
                value={form.vesselName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, vesselName: e.target.value }))
                }
                disabled={saving}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
              />
              {fieldErrors.vesselName && (
                <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                  {fieldErrors.vesselName}
                </span>
              )}
            </label>

            <div className="block text-xs font-bold text-slate-700">
              <label htmlFor="vessel-detail-home-port" className="mb-1 block">
                Dermaga Asal
              </label>
              <SearchableSelect<number>
                id="vessel-detail-home-port"
                instanceId="vessel-detail-home-port"
                options={portOptions}
                value={form.homePortId}
                onChange={(next) =>
                  setForm((prev) => ({ ...prev, homePortId: next }))
                }
                placeholder="Cari & pilih dermaga..."
                noOptionsMessage="Dermaga tidak ditemukan"
                isDisabled={saving}
              />
              {fieldErrors.homePortId && (
                <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                  {fieldErrors.homePortId}
                </span>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <label className="block text-xs font-bold text-slate-700">
                Mesin (HP)
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={form.engineHp}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, engineHp: e.target.value }))
                  }
                  disabled={saving}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
                />
                {fieldErrors.engineHp && (
                  <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                    {fieldErrors.engineHp}
                  </span>
                )}
              </label>

              <label className="block text-xs font-bold text-slate-700">
                Boks (kg)
                <input
                  type="number"
                  min={0.01}
                  step={0.5}
                  value={form.boxCapacityKg}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      boxCapacityKg: e.target.value,
                    }))
                  }
                  disabled={saving}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
                />
                {fieldErrors.boxCapacityKg && (
                  <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                    {fieldErrors.boxCapacityKg}
                  </span>
                )}
              </label>

              <label className="block text-xs font-bold text-slate-700">
                BBM (L/km)
                <input
                  type="number"
                  min={0.01}
                  step={0.05}
                  value={form.fuelConsumptionLPerKm}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      fuelConsumptionLPerKm: e.target.value,
                    }))
                  }
                  disabled={saving}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
                />
                {fieldErrors.fuelConsumptionLPerKm && (
                  <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                    {fieldErrors.fuelConsumptionLPerKm}
                  </span>
                )}
              </label>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
              >
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={cancelEdit}
                disabled={saving}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                <X size={13} /> Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-navy-800 disabled:opacity-60"
              >
                {saving ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Save size={13} />
                )}
                Simpan
              </button>
            </div>
          </form>
        ) : (
          <dl className="space-y-2.5">
            {fleetSpecs.map(({ label, value, Icon }) => (
              <div
                key={label}
                className="flex items-start gap-2.5 rounded-xl border border-line bg-page/60 px-3 py-2.5"
              >
                <Icon size={17} className="mt-0.5 shrink-0 text-navy-700" />
                <div className="min-w-0">
                  <dt className="text-[11px] font-semibold text-muted">
                    {label}
                  </dt>
                  <dd className="text-xs font-extrabold text-ink sm:text-sm">
                    {value}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
        )}
      </div>
    </Card>
  );
}
