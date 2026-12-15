"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCheck, CloudSun, Fish, Ship } from "lucide-react";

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
            tip: "Posko menerima kabar pulang Anda. Alarm telat pulang otomatis dimatikan.",
            badge: "Posko",
            badgeTone: "bg-safe-50 text-safe-700",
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
            title: "Ombak Zona C naik ke 2,3 m — rute otomatis diblokir AI",
            tip: "Gunakan Zona A (0,9 m) di pesisir terdekat agar perjalanan tetap aman.",
            badge: "Bahaya",
            badgeTone: "bg-danger-50 text-danger-500",
            Icon: CloudSun,
          },
        ]
      : []),
    {
      id: "fish-1",
      group: "harga" as const,
      time: "07:20 WIB",
      title: "Harga Tongkol naik 8% di TPI Pelabuhanratu (Rp 28.750/kg)",
      tip: "Zona B punya potensi Tongkol & Cakalang tertinggi untuk trip hari ini.",
      badge: "Harga Naik",
      badgeTone: "bg-warn-50 text-amber-800",
      Icon: Fish,
    },
    {
      id: "weather-1",
      group: "cuaca" as const,
      time: "06:45 WIB",
      title: "Ombak Zona C mulai tinggi (1,9 m), Zona A & B tetap aman",
      tip: "Untuk kapal kecil hingga sedang, hindari area karang luar di Zona C.",
      badge: "Cuaca",
      badgeTone: "bg-navy-50 text-navy-700",
      Icon: CloudSun,
    },
    {
      id: "ship-1",
      group: "cuaca" as const,
      time: "Kemarin",
      title: "KM Mina Jaya sudah kembali bersandar dengan selamat",
      tip: "Catatan Posko: kapal check-in tepat waktu via Telegram Dermaga.",
      badge: "Selesai",
      badgeTone: "bg-safe-50 text-safe-700",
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

  return (
    <section
      aria-labelledby="news-card-title"
      className="flex min-w-0 flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-6"
    >
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-navy-700">
              Informasi Terkini
            </p>
            <h2 id="news-card-title" className="mt-0.5 text-lg font-extrabold text-slate-900">
              Kabar TPI &amp; Cuaca
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => setReadIds(items.map((item) => item.id))}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                <CheckCheck className="size-3.5 text-safe-700" aria-hidden="true" />
                Tandai dibaca
              </button>
            )}
            <Link
              href="/riwayat"
              className="inline-flex items-center gap-1 text-xs font-bold text-navy-700 hover:underline"
            >
              Riwayat <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Segmented Tabs Rapi */}
        <div
          role="tablist"
          aria-label="Saring kabar TPI dan cuaca"
          className="mt-4 inline-flex rounded-xl bg-slate-100 p-1"
        >
          {(
            [
              { id: "semua", label: "Semua" },
              { id: "harga", label: "Harga Ikan" },
              { id: "cuaca", label: "Cuaca" },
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
                className={`rounded-lg px-3 py-1 text-xs font-bold transition ${
                  active
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Daftar Bersih dengan Divider Tipis (Tanpa Border Berat per Kartu) */}
        <ul className="mt-3 divide-y divide-slate-100">
          {visibleItems.map(({ id, time, title, tip, badge, badgeTone, Icon }) => {
            const isRead = readIds.includes(id);
            const isOpen = expandedId === id;

            return (
              <li key={id}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => markRead(id)}
                  className="w-full py-3 text-left transition hover:bg-slate-50/70"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`grid size-8 shrink-0 place-items-center rounded-xl ${
                        isRead
                          ? "bg-slate-100 text-slate-500"
                          : "bg-navy-50 text-navy-700"
                      }`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-400">
                          {time}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${badgeTone}`}>
                          {badge}
                        </span>
                      </div>
                      <p
                        className={`mt-0.5 text-[13px] leading-snug ${
                          isRead ? "font-medium text-slate-700" : "font-bold text-slate-900"
                        }`}
                      >
                        {title}
                      </p>
                      {isOpen && (
                        <p className="mt-1.5 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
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
      </div>
    </section>
  );
}
