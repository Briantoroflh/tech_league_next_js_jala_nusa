export function formatWibTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(date) + " WIB"
  );
}

export function formatWibDateTime(iso: string | null | undefined): string {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "-";
  const datePart = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
  }).format(date);
  return `${datePart}, ${formatWibTime(iso)}`;
}

export function formatOverdueDuration(overdueMinutes: number): string {
  const safe = Math.max(0, Math.round(overdueMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `+${mins} menit`;
  if (mins === 0) return `+${hours} jam`;
  return `+${hours} jam ${mins} menit`;
}

export function formatRemainingEta(minutesUntilEta: number): string {
  const safe = Math.max(0, Math.round(minutesUntilEta));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) return `Sisa ${mins} mnt`;
  if (mins === 0) return `Sisa ${hours} jam`;
  return `Sisa ${hours}j ${mins}m`;
}

export function getSafetyStatusMeta(
  status: "HIJAU_AMAN" | "KUNING_WASPADA" | "MERAH_BAHAYA",
): { label: string; badgeClass: string } {
  switch (status) {
    case "MERAH_BAHAYA":
      return {
        label: "Bahaya",
        badgeClass: "bg-red-100 text-red-700 border-red-200",
      };
    case "KUNING_WASPADA":
      return {
        label: "Waspada",
        badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
      };
    default:
      return {
        label: "Aman",
        badgeClass: "bg-safe-50 text-safe-700 border-emerald-200",
      };
  }
}
