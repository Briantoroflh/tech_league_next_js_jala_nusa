import type { Metadata } from "next";
import Link from "next/link";
import { Anchor, ArrowRight, Compass, Fuel, Phone, Radio, ShieldCheck, Ship, UserRound } from "lucide-react";
import Header from "@/client/component-ui/Header";
import HeaderTitle from "@/client/component-ui/HeaderTitle";
import { Card, CardTitle } from "@/client/component-ui/Card";
import BoatIllustration from "@/client/component-ui/BoatIllustration";
import { SHIPS } from "@/lib/data";

export const metadata: Metadata = {
  title: "Profil Kapal | JalaNusa",
  description: "Data kapal, kapasitas tangki solar, dan kontak Posko Dermaga.",
};

const fleetSpecs = [
  { label: "Nakhoda Penanggung Jawab", value: "Pak Budi Santoso", Icon: UserRound },
  { label: "Dermaga Sandar", value: "Pelabuhanratu (Posko Rembang/Teluk Timur)", Icon: Anchor },
  { label: "Kapasitas Solar Maks", value: "120 Liter (Jarak aman ±192 km PP)", Icon: Fuel },
  { label: "Watchdog Telat Pulang", value: "Aktif (+90 menit otomatis ke Telegram Posko)", Icon: ShieldCheck },
];

export default function ProfilKapalPage() {
  return (
    <div className="min-h-screen min-w-0 flex-1 bg-page">
      <Header>
        <HeaderTitle
          icon={<Ship size={34} strokeWidth={1.9} />}
          title="Profil Kapal & Posko"
          subtitle="Identitas armada demo, kapasitas bahan bakar, dan jalur darurat"
        />
      </Header>

      <main className="mx-auto w-full max-w-400 space-y-3 p-3 sm:p-4">
        <div className="grid gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(280px,1fr)]">
          <Card className="p-4 sm:p-5">
            <CardTitle
              icon={<Ship size={20} />}
              aside={
                <span className="inline-flex items-center gap-1.5 rounded-full bg-safe-50 px-2.5 py-1 text-[11px] font-bold text-safe-700">
                  <Radio size={13} /> Aktif Terpantau
                </span>
              }
            >
              KM Bahari 02
            </CardTitle>

            <div className="mt-3 grid gap-4 sm:grid-cols-[190px_minmax(0,1fr)]">
              <BoatIllustration
                className="h-44 w-full rounded-xl"
                alt="Ilustrasi KM Bahari 02"
              />
              <dl className="space-y-2.5">
                {fleetSpecs.map(({ label, value, Icon }) => (
                  <div
                    key={label}
                    className="flex items-start gap-2.5 rounded-xl border border-line bg-page/60 px-3 py-2.5"
                  >
                    <Icon size={17} className="mt-0.5 shrink-0 text-navy-700" />
                    <div>
                      <dt className="text-[11px] font-semibold text-muted">{label}</dt>
                      <dd className="text-xs font-extrabold text-ink sm:text-sm">{value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-4 sm:p-5">
            <div>
              <CardTitle icon={<Phone size={20} />}>Armada &amp; Posko Dermaga</CardTitle>
              <p className="text-xs leading-relaxed text-muted">
                Seluruh armada di akun demo langsung terhubung ke alur HITL Persetujuan Rencana
                dan notifikasi Telegram Posko Dermaga tanpa panel admin manual.
              </p>

              <ul className="mt-3 space-y-2">
                {SHIPS.map((ship, idx) => (
                  <li
                    key={ship}
                    className="flex items-center justify-between rounded-xl border border-line px-3 py-2 text-xs font-bold text-ink"
                  >
                    <span className="flex items-center gap-2">
                      <Ship size={15} className="text-navy-700" />
                      {ship}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        idx === 0
                          ? "bg-safe-50 text-safe-700"
                          : "bg-navy-50 text-navy-700"
                      }`}
                    >
                      {idx === 0 ? "Kapal Demo Utama" : "Siap Pakai"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href="/planner"
              className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#ff6d00] px-4 py-2.5 text-sm font-bold text-[#0e1636] shadow-sm transition hover:brightness-105"
            >
              <Compass size={17} />
              Rencanakan Pelayaran Sekarang
              <ArrowRight size={16} />
            </Link>
          </Card>
        </div>
      </main>
    </div>
  );
}
