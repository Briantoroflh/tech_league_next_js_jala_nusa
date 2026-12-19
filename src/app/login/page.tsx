import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginCard } from "@/client/components/auth/login-card";

export const metadata: Metadata = {
  title: "Masuk | JalaNusa",
  description: "Masuk ke workspace JalaNusa menggunakan akun terdaftar atau akun demo seeder.",
};

export default function LoginPage() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-linear-to-b from-[#0e1d4a]/5 via-page to-sky-50/70 px-4 py-10">
      <Suspense
        fallback={
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500 shadow-sm">
            Memuat halaman masuk...
          </div>
        }
      >
        <LoginCard />
      </Suspense>
    </main>
  );
}
