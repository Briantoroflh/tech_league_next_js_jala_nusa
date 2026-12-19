"use client";

import { useState, type FormEvent } from "react";
import {
  Calendar,
  IdCard,
  Loader2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Save,
  Shield,
  UserRound,
  X,
} from "lucide-react";
import { Card, CardTitle } from "@/client/components/card";
import {
  SearchableSelect,
  type SelectOption,
} from "@/client/components/ui/searchable-select";
import {
  updateVessel,
  VesselApiError,
  type VesselProfileDto,
} from "@/client/lib/vessel-api";

const GENDER_OPTIONS: SelectOption<string>[] = [
  { value: "Laki-laki", label: "Laki-laki" },
  { value: "Perempuan", label: "Perempuan" },
];

interface VesselOwnerInfoCardProps {
  vessel: VesselProfileDto;
  onSaved: (saved: VesselProfileDto) => void;
  onNotify: (tone: "success" | "error", text: string) => void;
}

interface OwnerFormState {
  captainName: string;
  phoneNumber: string;
  address: string;
  gender: string;
  age: string;
  nik: string;
}

function toOwnerForm(vessel: VesselProfileDto): OwnerFormState {
  return {
    captainName: vessel.owner.fullName,
    phoneNumber: vessel.owner.phoneNumber ?? "",
    address: vessel.owner.address ?? "",
    gender: vessel.owner.gender ?? "",
    age: vessel.owner.age !== null ? String(vessel.owner.age) : "",
    nik: vessel.owner.nik ?? "",
  };
}

function formatDisplay(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  return String(value);
}

export function VesselOwnerInfoCard({
  vessel,
  onSaved,
  onNotify,
}: VesselOwnerInfoCardProps) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<OwnerFormState>(() => toOwnerForm(vessel));
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function enterEditMode() {
    setForm(toOwnerForm(vessel));
    setFieldErrors({});
    setFormError(null);
    setEditing(true);
  }

  function cancelEdit() {
    if (saving) return;
    setForm(toOwnerForm(vessel));
    setFieldErrors({});
    setFormError(null);
    setEditing(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const localErrors: Record<string, string> = {};
    const trimmedName = form.captainName.trim();
    const trimmedPhone = form.phoneNumber.trim();
    const trimmedAddress = form.address.trim();
    const trimmedGender = form.gender.trim();
    const trimmedAge = form.age.trim();
    const trimmedNik = form.nik.trim();

    if (trimmedName.length < 2) {
      localErrors.captainName = "Nama nakhoda minimal 2 karakter";
    }
    if (trimmedNik && !/^\d{16}$/.test(trimmedNik)) {
      localErrors.nik = "NIK harus terdiri dari 16 digit angka";
    }

    let parsedAge: number | null = null;
    if (trimmedAge) {
      const numericAge = Number(trimmedAge);
      if (!Number.isInteger(numericAge) || numericAge < 0 || numericAge > 150) {
        localErrors.age = "Usia harus bilangan bulat 0–150";
      } else {
        parsedAge = numericAge;
      }
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setFormError("Periksa kembali kolom yang ditandai.");
      return;
    }

    setSaving(true);
    try {
      const saved = await updateVessel(vessel.vesselId, {
        vesselName: vessel.vesselName,
        homePortId: vessel.homePort.portId,
        engineHp: vessel.engineHp,
        boxCapacityKg: vessel.boxCapacityKg,
        fuelConsumptionLPerKm: vessel.fuelConsumptionLPerKm,
        captainName: trimmedName,
        phoneNumber: trimmedPhone || null,
        address: trimmedAddress || null,
        gender: trimmedGender || null,
        age: parsedAge,
        nik: trimmedNik || null,
      });

      onSaved(saved);
      setEditing(false);
      onNotify("success", `Informasi ${saved.owner.fullName} berhasil diperbarui.`);
    } catch (error) {
      if (error instanceof VesselApiError) {
        setFieldErrors(error.getFieldErrors());
        setFormError(error.message);
      } else {
        setFormError("Gagal memperbarui informasi nakhoda.");
      }
    } finally {
      setSaving(false);
    }
  }

  const readItems = [
    {
      label: "Nakhoda Penanggung Jawab",
      value: formatDisplay(vessel.owner.fullName),
      Icon: UserRound,
    },
    {
      label: "Role",
      value: formatDisplay(vessel.owner.roleName),
      Icon: Shield,
    },
    {
      label: "Email",
      value: formatDisplay(vessel.owner.email),
      Icon: Mail,
    },
    {
      label: "No. Telepon",
      value: formatDisplay(vessel.owner.phoneNumber),
      Icon: Phone,
    },
    {
      label: "Jenis Kelamin",
      value: formatDisplay(vessel.owner.gender),
      Icon: UserRound,
    },
    {
      label: "Usia",
      value: vessel.owner.age !== null ? `${vessel.owner.age} tahun` : "—",
      Icon: Calendar,
    },
    {
      label: "NIK",
      value: formatDisplay(vessel.owner.nik),
      Icon: IdCard,
    },
    {
      label: "Alamat",
      value: formatDisplay(vessel.owner.address),
      Icon: MapPin,
      fullWidth: true,
    },
  ];

  return (
    <Card className="p-4 sm:p-5">
      <CardTitle
        icon={<UserRound size={20} />}
        aside={
          !editing ? (
            <button
              type="button"
              onClick={enterEditMode}
              className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-[11px] font-bold text-navy-800 transition hover:bg-navy-50"
            >
              <Pencil size={12} /> Ubah
            </button>
          ) : null
        }
      >
        Informasi Nakhoda / User
      </CardTitle>

      {editing ? (
        <form onSubmit={handleSubmit} className="mt-3 space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-xs font-bold text-slate-700">
              Nama Nakhoda
              <input
                type="text"
                value={form.captainName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, captainName: e.target.value }))
                }
                disabled={saving}
                autoFocus
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
              />
              {fieldErrors.captainName && (
                <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                  {fieldErrors.captainName}
                </span>
              )}
            </label>

            <label className="block text-xs font-bold text-slate-700">
              Role (Read Only)
              <input
                type="text"
                value={vessel.owner.roleName}
                readOnly
                disabled
                className="mt-1 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-500"
              />
            </label>

            <label className="block text-xs font-bold text-slate-700">
              Email (Read Only)
              <input
                type="email"
                value={vessel.owner.email ?? ""}
                readOnly
                disabled
                className="mt-1 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-500"
              />
            </label>

            <label className="block text-xs font-bold text-slate-700">
              No. Telepon
              <input
                type="text"
                value={form.phoneNumber}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phoneNumber: e.target.value }))
                }
                placeholder="081234567890"
                disabled={saving}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
              />
              {fieldErrors.phoneNumber && (
                <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                  {fieldErrors.phoneNumber}
                </span>
              )}
            </label>

            <div className="block text-xs font-bold text-slate-700">
              <label htmlFor="owner-gender" className="mb-1 block">
                Jenis Kelamin
              </label>
              <SearchableSelect<string>
                id="owner-gender"
                instanceId="owner-gender"
                options={GENDER_OPTIONS}
                value={form.gender || null}
                onChange={(next) =>
                  setForm((prev) => ({ ...prev, gender: next ?? "" }))
                }
                placeholder="Pilih jenis kelamin..."
                noOptionsMessage="Pilihan tidak ditemukan"
                isClearable
                isDisabled={saving}
              />
              {fieldErrors.gender && (
                <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                  {fieldErrors.gender}
                </span>
              )}
            </div>

            <label className="block text-xs font-bold text-slate-700">
              Usia
              <input
                type="number"
                min={0}
                max={150}
                value={form.age}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, age: e.target.value }))
                }
                placeholder="Contoh: 42"
                disabled={saving}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
              />
              {fieldErrors.age && (
                <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                  {fieldErrors.age}
                </span>
              )}
            </label>

            <label className="block text-xs font-bold text-slate-700 sm:col-span-2">
              NIK (16 digit)
              <input
                type="text"
                maxLength={16}
                value={form.nik}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, nik: e.target.value }))
                }
                placeholder="3201xxxxxxxxxxxx"
                disabled={saving}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
              />
              {fieldErrors.nik && (
                <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                  {fieldErrors.nik}
                </span>
              )}
            </label>

            <label className="block text-xs font-bold text-slate-700 sm:col-span-2">
              Alamat
              <textarea
                rows={2}
                value={form.address}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder="Alamat lengkap..."
                disabled={saving}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500 disabled:opacity-60"
              />
              {fieldErrors.address && (
                <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                  {fieldErrors.address}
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

          <div className="flex items-center justify-end gap-2">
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
        <dl className="mt-3 grid gap-2.5 sm:grid-cols-2">
          {readItems.map(({ label, value, Icon, fullWidth }) => (
            <div
              key={label}
              className={`flex items-start gap-2.5 rounded-xl border border-line bg-page/60 px-3 py-2.5 ${
                fullWidth ? "sm:col-span-2" : ""
              }`}
            >
              <Icon size={17} className="mt-0.5 shrink-0 text-navy-700" />
              <div className="min-w-0">
                <dt className="text-[11px] font-semibold text-muted">
                  {label}
                </dt>
                <dd className="break-words text-xs font-extrabold text-ink sm:text-sm">
                  {value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}
