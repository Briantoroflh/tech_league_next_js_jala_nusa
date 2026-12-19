"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Anchor,
  ArrowRight,
  CheckCircle2,
  Compass,
  Loader2,
  Plus,
  Search,
  Ship,
  Trash2,
  X,
} from "lucide-react";
import { Card, CardTitle } from "@/client/components/card";
import { SearchableSelect } from "@/client/components/ui/searchable-select";
import {
  createVessel,
  deleteVessel,
  listCaptainOptions,
  VesselApiError,
  type SelectOptionDto,
  type VesselProfileDto,
} from "@/client/lib/vessel-api";
import { VesselDetailCard } from "@/client/vessel-detail-card";
import { VesselOwnerInfoCard } from "@/client/vessel-owner-info-card";
import { useVesselSession } from "@/client/vessel-session-provider";

interface CreateVesselFormState {
  ownerId: string;
  vesselName: string;
  homePortId: string;
  engineHp: string;
  boxCapacityKg: string;
  fuelConsumptionLPerKm: string;
}

const EMPTY_CREATE_FORM: CreateVesselFormState = {
  ownerId: "",
  vesselName: "",
  homePortId: "",
  engineHp: "",
  boxCapacityKg: "",
  fuelConsumptionLPerKm: "",
};

export function VesselManagementClient() {
  const {
    vessels,
    ports,
    portOptions,
    activeVessel,
    activeRole,
    isLoading,
    isRefreshing,
    error: sessionError,
    refreshVessels,
    selectActiveVessel,
    applyVesselSaved,
    applyVesselDeleted,
  } = useVesselSession();

  const [captainOptions, setCaptainOptions] = useState<
    SelectOptionDto<number>[]
  >([]);
  const [loadingCaptains, setLoadingCaptains] = useState(false);

  const canCreateVessel = activeRole === "PETUGAS_DERMAGA";

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPortId, setSelectedPortId] = useState<string>("");

  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [form, setForm] = useState<CreateVesselFormState>(EMPTY_CREATE_FORM);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<VesselProfileDto | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [toast, setToast] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const notify = useCallback((tone: "success" | "error", text: string) => {
    setToast({ tone, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function handleApplyFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const homePortId =
      selectedPortId && Number(selectedPortId) > 0
        ? Number(selectedPortId)
        : undefined;
    await refreshVessels({
      search: searchTerm.trim() || undefined,
      homePortId,
    });
  }

  async function handleResetFilter() {
    setSearchTerm("");
    setSelectedPortId("");
    await refreshVessels();
  }

  function openCreateModal() {
    setCreateModalOpen(true);
    setForm({
      ...EMPTY_CREATE_FORM,
      homePortId: ports[0]?.portId ? String(ports[0].portId) : "",
    });
    setFieldErrors({});
    setFormError(null);
    setLoadingCaptains(true);
    void listCaptainOptions()
      .then((list) => setCaptainOptions(list))
      .catch(() => setCaptainOptions([]))
      .finally(() => setLoadingCaptains(false));
  }

  function closeCreateModal() {
    if (saving) return;
    setCreateModalOpen(false);
    setFieldErrors({});
    setFormError(null);
  }

  async function handleCreateVessel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);

    const localErrors: Record<string, string> = {};
    const ownerId = Number(form.ownerId);
    const trimmedName = form.vesselName.trim();
    const homePortId = Number(form.homePortId);
    const engineHp = Number(form.engineHp);
    const boxCapacityKg = Number(form.boxCapacityKg);
    const fuelConsumptionLPerKm = Number(form.fuelConsumptionLPerKm);

    if (!Number.isInteger(ownerId) || ownerId <= 0) {
      localErrors.ownerId = "Pilih nakhoda (user role NELAYAN)";
    }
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
      const saved = await createVessel({
        ownerId,
        vesselName: trimmedName,
        homePortId,
        engineHp,
        boxCapacityKg,
        fuelConsumptionLPerKm,
      });

      applyVesselSaved(saved);
      setCreateModalOpen(false);
      notify("success", `Kapal ${saved.vesselName} berhasil ditambahkan.`);
    } catch (error) {
      if (error instanceof VesselApiError) {
        setFieldErrors(error.getFieldErrors());
        setFormError(error.message);
      } else {
        setFormError("Gagal menambahkan profil kapal.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      await deleteVessel(deleteTarget.vesselId);
      applyVesselDeleted(deleteTarget.vesselId);
      notify("success", `Kapal ${deleteTarget.vesselName} berhasil dihapus.`);
      setDeleteTarget(null);
    } catch (error) {
      if (error instanceof VesselApiError) {
        setDeleteError(
          error.isVesselInUse
            ? "Kapal sedang digunakan pada riwayat/trip aktif dan tidak dapat dihapus (409 VESSEL_IN_USE)."
            : error.message,
        );
      } else {
        setDeleteError("Gagal menghapus kapal.");
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-3">
      {/* Toolbar: Badge Peran Akun (read-only) & Tombol Tambah Kapal */}
      <Card className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-muted">Peran Akun:</span>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-3 py-1.5 text-xs font-bold text-white shadow-xs">
            {activeRole === "PETUGAS_DERMAGA" ? "Petugas Dermaga" : "Nelayan"}
          </span>
        </div>

        {canCreateVessel ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-700 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-navy-800 sm:text-sm"
          >
            <Plus size={16} />
            Tambah Kapal
          </button>
        ) : (
          <span className="inline-flex items-center rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">
            Penambahan kapal hanya oleh Petugas Dermaga
          </span>
        )}
      </Card>

      {toast && (
        <div
          role="status"
          className={`flex items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-xs font-bold sm:text-sm ${
            toast.tone === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-700"
          }`}
        >
          <span className="flex items-center gap-2">
            {toast.tone === "success" && <CheckCircle2 size={16} />}
            {toast.text}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Tutup notifikasi"
            className="rounded-lg p-1 hover:bg-black/5"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {sessionError && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
        >
          {sessionError.message}
        </div>
      )}

      {/* Filter Khusus PETUGAS_DERMAGA */}
      {activeRole === "PETUGAS_DERMAGA" && (
        <Card className="p-4">
          <form
            onSubmit={handleApplyFilter}
            className="grid gap-2.5 sm:grid-cols-[1fr_240px_auto_auto]"
          >
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari nama kapal atau nakhoda..."
                className="w-full rounded-xl border border-line bg-page/60 py-2 pl-9 pr-3 text-xs font-semibold text-ink outline-none focus:border-navy-500 focus:bg-white sm:text-sm"
              />
            </div>

            <SearchableSelect<number>
              instanceId="vessel-filter-port"
              ariaLabel="Filter dermaga asal"
              options={portOptions}
              value={selectedPortId ? Number(selectedPortId) : null}
              onChange={(next) => setSelectedPortId(next ? String(next) : "")}
              placeholder="Semua Dermaga"
              noOptionsMessage="Dermaga tidak ditemukan"
              isClearable
              size="sm"
            />

            <button
              type="submit"
              disabled={isRefreshing}
              className="rounded-xl bg-navy-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-navy-800 disabled:opacity-60"
            >
              {isRefreshing ? "Memuat..." : "Terapkan"}
            </button>

            <button
              type="button"
              onClick={() => void handleResetFilter()}
              disabled={isRefreshing}
              className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
            >
              Reset
            </button>
          </form>
        </Card>
      )}

      {isLoading ? (
        <Card className="flex items-center justify-center gap-2.5 p-10 text-sm font-bold text-muted">
          <Loader2 size={18} className="animate-spin text-navy-700" />
          Memuat profil kapal dari database...
        </Card>
      ) : (
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
          {/* Kolom Kiri: Informasi User/Nakhoda (di atas) + Detail Kapal (di bawah) */}
          <div className="space-y-3">
            {activeVessel ? (
              <>
                <VesselOwnerInfoCard
                  key={`owner-${activeVessel.vesselId}`}
                  vessel={activeVessel}
                  onSaved={applyVesselSaved}
                  onNotify={notify}
                />
                <VesselDetailCard
                  key={`detail-${activeVessel.vesselId}`}
                  vessel={activeVessel}
                  portOptions={portOptions}
                  onSaved={applyVesselSaved}
                  onNotify={notify}
                />
              </>
            ) : (
              <Card className="flex flex-col items-center justify-center gap-3 p-10 text-center">
                <Ship size={32} className="text-slate-300" />
                <div>
                  <p className="text-sm font-bold text-ink">
                    Belum ada profil kapal
                  </p>
                  <p className="text-xs text-muted">
                    {canCreateVessel
                      ? "Tambahkan kapal baru untuk mulai merencanakan pelayaran."
                      : "Hubungi Petugas Dermaga untuk mendaftarkan kapal Anda."}
                  </p>
                </div>
                {canCreateVessel && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800"
                  >
                    <Plus size={15} /> Tambah Kapal Pertama
                  </button>
                )}
              </Card>
            )}
          </div>

          {/* Kolom Kanan: Daftar Kapal (tanpa tombol edit) */}
          <Card className="flex flex-col justify-between p-4 sm:p-5">
            <div>
              <CardTitle
                icon={<Anchor size={20} />}
                aside={
                  <span className="rounded-full bg-navy-50 px-2.5 py-0.5 text-[11px] font-bold text-navy-700">
                    {vessels.length} Kapal
                  </span>
                }
              >
                {activeRole === "PETUGAS_DERMAGA"
                  ? "Seluruh Kapal Terdaftar"
                  : "Kapal Saya"}
              </CardTitle>
              <p className="text-xs leading-relaxed text-muted">
                {activeRole === "PETUGAS_DERMAGA"
                  ? "Mode Petugas Dermaga: menampilkan seluruh kapal terdaftar dari semua pemilik."
                  : "Mode Nelayan: hanya menampilkan kapal milik akun yang sedang login."}
              </p>

              <ul className="mt-3 space-y-2">
                {vessels.map((vessel) => {
                  const isActive =
                    activeVessel?.vesselId === vessel.vesselId;
                  return (
                    <li
                      key={vessel.vesselId}
                      className={`rounded-xl border p-3 transition ${
                        isActive
                          ? "border-navy-300 bg-navy-50/70"
                          : "border-line bg-white hover:bg-page/60"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => selectActiveVessel(vessel.vesselId)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="flex items-center gap-2 text-xs font-extrabold text-ink sm:text-sm">
                            <Ship
                              size={15}
                              className="shrink-0 text-navy-700"
                            />
                            <span className="truncate">
                              {vessel.vesselName}
                            </span>
                            {isActive && (
                              <span className="shrink-0 rounded-full bg-safe-50 px-2 py-0.5 text-[10px] font-bold text-safe-700">
                                Aktif
                              </span>
                            )}
                          </span>
                          <span className="mt-1 block text-[11px] font-medium text-muted">
                            {vessel.captainName} · {vessel.homePort.portName}
                          </span>
                          <span className="mt-0.5 block text-[11px] font-semibold text-navy-800">
                            {vessel.engineHp} HP ·{" "}
                            {vessel.fuelConsumptionLPerKm} L/km ·{" "}
                            {vessel.boxCapacityKg} kg
                          </span>
                        </button>

                        {canCreateVessel && (
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteTarget(vessel);
                              setDeleteError(null);
                            }}
                            aria-label={`Hapus ${vessel.vesselName}`}
                            className="shrink-0 rounded-lg border border-line bg-white p-1.5 text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
                {vessels.length === 0 && (
                  <li className="rounded-xl border border-dashed border-line px-3 py-5 text-center text-xs font-medium text-muted">
                    Tidak ada kapal yang sesuai filter.
                  </li>
                )}
              </ul>
            </div>

            <Link
              href="/perencana"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-2.5 text-sm font-bold text-[#0e1636] shadow-sm transition hover:brightness-105"
            >
              <Compass size={17} />
              Rencanakan Pelayaran Sekarang
              <ArrowRight size={16} />
            </Link>
          </Card>
        </div>
      )}

      {/* Modal Tambah Profil Kapal Baru (Khusus Petugas Dermaga) */}
      {createModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vessel-modal-title"
        >
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2
                id="vessel-modal-title"
                className="text-base font-extrabold text-slate-900"
              >
                Tambah Profil Kapal Baru
              </h2>
              <button
                type="button"
                onClick={closeCreateModal}
                aria-label="Tutup dialog"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleCreateVessel}
              className="space-y-3"
              noValidate
            >
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-700">
                  Nama Kapal
                  <input
                    type="text"
                    value={form.vesselName}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        vesselName: e.target.value,
                      }))
                    }
                    placeholder="KM Bahari 03"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500"
                  />
                  {fieldErrors.vesselName && (
                    <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                      {fieldErrors.vesselName}
                    </span>
                  )}
                </label>

                <div className="block text-xs font-bold text-slate-700">
                  <label htmlFor="vessel-modal-owner" className="mb-1 block">
                    Nama Nakhoda (Role Nelayan)
                  </label>
                  <SearchableSelect<number>
                    id="vessel-modal-owner"
                    instanceId="vessel-modal-owner"
                    options={captainOptions}
                    value={form.ownerId ? Number(form.ownerId) : null}
                    onChange={(next) =>
                      setForm((prev) => ({
                        ...prev,
                        ownerId: next ? String(next) : "",
                      }))
                    }
                    placeholder={
                      loadingCaptains
                        ? "Memuat daftar nakhoda..."
                        : "Cari & pilih nakhoda..."
                    }
                    noOptionsMessage="User role NELAYAN tidak ditemukan"
                    isDisabled={loadingCaptains}
                  />
                  {fieldErrors.ownerId && (
                    <span className="mt-1 block text-[11px] font-semibold text-rose-600">
                      {fieldErrors.ownerId}
                    </span>
                  )}
                </div>
              </div>

              <div className="block text-xs font-bold text-slate-700">
                <label htmlFor="vessel-modal-home-port" className="mb-1 block">
                  Dermaga Asal
                </label>
                <SearchableSelect<number>
                  id="vessel-modal-home-port"
                  instanceId="vessel-modal-home-port"
                  options={portOptions}
                  value={form.homePortId ? Number(form.homePortId) : null}
                  onChange={(next) =>
                    setForm((prev) => ({
                      ...prev,
                      homePortId: next ? String(next) : "",
                    }))
                  }
                  placeholder="Cari & pilih dermaga..."
                  noOptionsMessage="Dermaga tidak ditemukan"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-navy-500"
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

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeCreateModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800 disabled:opacity-60"
                >
                  {saving && <Loader2 size={14} className="animate-spin" />}
                  Tambah Kapal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2
              id="delete-modal-title"
              className="text-base font-extrabold text-slate-900"
            >
              Hapus Profil Kapal?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Kapal <strong>{deleteTarget.vesselName}</strong> akan dihapus dari
              database. Jika kapal masih direferensikan oleh riwayat trip,
              penghapusan akan ditolak.
            </p>

            {deleteError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700"
              >
                {deleteError}
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60"
              >
                {deleting && <Loader2 size={14} className="animate-spin" />}
                Hapus Kapal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
