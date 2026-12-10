import type { ReactNode } from "react";
import Image from "next/image";
import { Bell } from "lucide-react";
import headerImage from "@/assets/header.png";

export default function Header({ children }: { children: ReactNode }) {
  return (
    <header className="relative flex min-h-23.5 flex-wrap items-center gap-x-4 gap-y-2 overflow-hidden bg-[#07396f] px-4 py-3 text-white sm:px-6">
      <div className="absolute inset-0 z-0">
        <Image
          src={headerImage}
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-[center_43%]"
        />
        <div
          className="absolute inset-0 bg-linear-to-r from-[#072a58]/75 via-[#0a3b70]/45 to-[#062653]/60"
          aria-hidden="true"
        />
      </div>

      <div className="relative z-10 flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-2">
        {children}
      </div>

      <div className="relative z-10 ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
        <span className="mx-0.5 hidden h-8 w-px bg-white/25 sm:block" />
        <button
          type="button"
          aria-label="Notifikasi, 2 belum dibaca"
          className="relative rounded-full p-2 transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Bell size={22} />
          <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold">
            2
          </span>
        </button>
        <span className="mx-0.5 hidden h-8 w-px bg-white/25 sm:block" />
        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full border-2 border-white/40 bg-blue-900 shadow-lg">
          <Image
            src={headerImage}
            alt="Kapal KM Bahari 02 di laut"
            fill
            sizes="40px"
            className="object-cover object-[70%_48%]"
          />
        </span>
      </div>
    </header>
  );
}
