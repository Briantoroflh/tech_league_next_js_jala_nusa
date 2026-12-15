"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCheck,
  CloudSun,
  Fish,
  Ship,
} from "lucide-react";
import { Card, CardTitle } from "@/client/component-ui/Card";

type NotifFilter = "semua" | "harga" | "cuaca";

interface NotificationsPanelProps {
  stormMode?: boolean;
  tripCheckedIn?: boolean;
}

export default function NotificationsPanel({
  stormMode = false,
  tripCheckedIn = false,
}: NotificationsPanelProps) {
  const [filter, setFilter] = useState<NotifFilter>("semua");
  const [readIds, setReadIds] = useState<string[]>(["ship-1"]);
  const [expandedId, setExpandedId] = useState<string>("fish-1");

  const items = [
    ...(tripCheckedIn
      ? [
          {
            id: "checkin-now",
            group: "cuaca" as const,
            time: "Baru saja",
            title: "KM Bahari 02 dilaporkan tiba selamat di Dermaga Pelabuhanratu",
            tip: "Posko sudah menerima kabar pulang Anda. Keluarga bisa melihat status aman.",
            badge: "Posko",
            tone: "bg-emerald-100 text-emerald-800",
            dot: "bg-emerald-500 ring-emerald-100",
            Icon: Ship,
          },
        ]
      : []),
    ...(stormMode
      ? [
          {
            id: "storm-now",
            group: "cuaca" as const,
            time: "Peringatan",
            title: "Ombak di Zona C naik ke 2,3 m — rute otomatis diblokir AI",
            tip: "Pilih Zona A (ombak 0,9 m) yang paling dekat dermaga agar tetap aman.",
            badge: "Bahaya",
            tone: "bg-red-100 text-red-700",
            dot: "bg-red-500 ring-red-100",
            Icon: CloudSun,
          },
        ]
      : []),
    {
      id: "fish-1",
      group: "harga" as const,
      time: "07:20 WIB",
      title: "Harga Tongkol naik 8% di TPI Pelabuhanratu (Rp 28.750/kg)",
      tip: "Zona B punya banyak Tongkol & Cakalang sehingga hasilnya sedang bagus.",
      badge: "Harga Naik",
      tone: "bg-orange-100 text-orange-800",
      dot: "bg-amber-400 ring-amber-100",
      Icon: Fish,
    },
    {
      id: "weather-1",
      group: "cuaca" as const,
      time: "06:45 WIB",
      title: "Ombak Zona C mulai tinggi (1,9 m), Zona A & B tetap tenang",
      tip: "Untuk kapal kecil hingga sedang, Zona B dan Zona A jauh lebih nyaman.",
      badge: "Cuaca",
      tone: "bg-blue-100 text-blue-800",
      dot: "bg-blue-500 ring-blue-100",
      Icon: CloudSun,
    },
    {
      id: "ship-1",
      group: "cuaca" as const,
      time: "Kemarin",
      title: "KM Mina Jaya sudah kembali bersandar dengan selamat",
      tip: "Contoh catatan Posko: kapal check-in tepat waktu via Telegram.",
      badge: "Selesai",
      tone: "bg-emerald-100 text-emerald-700",
      dot: "bg-emerald-500 ring-emerald-100",
      Icon: Ship,
    },
  ];

  const visibleItems = items.filter(
    (item) => filter === "semua" || item.group === filter,
  );
  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length;

  const markRead = (id: string) => {
    setReadIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setExpandedId((prev) => (prev === id ? "" : id));
  };

  const markAllRead = () => {
    setReadIds(items.map((item) => item.id));
  };

  return (
    <Card className="flex min-w-0 flex-col">
      <CardTitle
        icon={<Bell size={20} />}
        aside={
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[10.5px] font-bold text-slate-700 transition hover:bg-slate-100"
              >
                <CheckCheck className="size-3.5 text-emerald-600" aria-hidden="true" />
                Tandai Dibaca
              </button>
            )}
            <Link
              href="/riwayat"
              className="flex items-center gap-1 text-[11px] font-bold text-ocean transition hover:text-ocean-dark"
            >
              Riwayat <ArrowRight size={12} />
            </Link>
          </div>
        }
      >
        Kabar TPI &amp; Cuaca{" "}
        {unreadCount > 0 && (
          <span className="ml-1 inline-flex rounded-full bg-[#ff6d00] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0e1636]">
            {unreadCount} baru
          </span>
        )}
      </CardTitle>

      {/* Tab Filter Sederhana */}
      <div
        role="tablist"
        aria-label="Saring kabar TPI dan cuaca"
        className="mb-3 inline-flex self-start rounded-xl bg-slate-100 p-1"
      >
        {(
          [
            { id: "semua", label: "Semua" },
            { id: "harga", label: "Harga Ikan" },
            { id: "cuaca", label: "Cuaca & Posko" },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                active
                  ? "bg-white text-navy-900 shadow-xs"
                  : "text-slate-600 hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <ul className="space-y-2">
        {visibleItems.map(({ id, time, title, tip, badge, tone, dot, Icon }) => {
          const isRead = readIds.includes(id);
          const isOpen = expandedId === id;

          return (
            <li key={id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => markRead(id)}
                className={`w-full rounded-xl border p-2.5 text-left transition ${
                  isOpen
                    ? "border-navy-200 bg-navy-50/55"
                    : isRead
                      ? "border-slate-200/75 bg-white hover:bg-slate-50"
                      : "border-amber-200 bg-orange-50/35 hover:bg-orange-50/70"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-1.5 size-2.5 shrink-0 rounded-full ring-2 ${dot}`}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-slate-500">
                        <Icon className="size-3.5 text-navy-700" aria-hidden="true" />
                        {time}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${tone}`}>
                        {badge}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold leading-snug text-ink">
                      {title}
                    </p>
                    {isOpen && (
                      <p className="mt-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-medium leading-relaxed text-slate-600">
                        {tip}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
