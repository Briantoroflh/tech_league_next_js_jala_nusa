"use client";

import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Anchor,
  ArrowLeft,
  ArrowRight,
  KeyRound,
  Loader2,
  Mail,
  Ship,
  Sparkles,
} from "lucide-react";
import { signIn } from "@/client/auth-client";
import { JalaNusaLogo } from "@/client/components/brand/jalanusa-logo";

const DEMO_NELAYAN_EMAIL = "demo.nelayan@jalanusa.id";
const DEMO_PETUGAS_EMAIL = "petugas.dermaga@jalanusa.id";
const DEMO_PASSWORD =
  process.env.NEXT_PUBLIC_DEMO_ACCOUNT_PASSWORD ?? "DemoJalanusa2026!";

function resolveSafeRedirect(rawNext: string | null): string {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/dashboard";
  }
  return rawNext;
}

export function LoginCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = resolveSafeRedirect(searchParams.get("next"));

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState<"manual" | "demo" | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function performSignIn(
    targetEmail: string,
    targetPassword: string,
    mode: "manual" | "demo",
  ) {
    setErrorMessage(null);
    setSubmitting(mode);

    try {
      const result = await signIn.email({
        email: targetEmail.trim(),
        password: targetPassword,
      });

      if (result.error) {
        setErrorMessage(
          result.error.message ||
            "Email atau password tidak sesuai. Silakan periksa kembali.",
        );
        return;
      }

      router.replace(redirectTo);
      router.refresh();
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server autentikasi.");
    } finally {
      setSubmitting(null);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim() || !password) {
      setErrorMessage("Email dan password wajib diisi.");
      return;
    }
    void performSignIn(email, password, "manual");
  }

  function handleAutofillDemo(targetEmail: string) {
    setEmail(targetEmail);
    setPassword(DEMO_PASSWORD);
    setErrorMessage(null);
  }

  function handleDemoLogin(targetEmail: string) {
    setEmail(targetEmail);
    setPassword(DEMO_PASSWORD);
    void performSignIn(targetEmail, DEMO_PASSWORD, "demo");
  }

  const isBusy = submitting !== null;

  return (
    <div className="w-full max-w-md space-y-4">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-navy-950/10 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <JalaNusaLogo size={42} className="shrink-0 shadow-xs" />
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Masuk ke JalaNusa
            </h1>
            <p className="text-xs font-medium text-slate-500">
              Kelola profil kapal &amp; rencana melaut Anda
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Email
            </label>
            <div className="relative">
              <Mail
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="contoh@jalanusa.id"
                disabled={isBusy}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-navy-500 focus:bg-white focus:ring-2 focus:ring-navy-500/15 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-xs font-bold text-slate-700"
            >
              Password
            </label>
            <div className="relative">
              <KeyRound
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Masukkan password"
                disabled={isBusy}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-navy-500 focus:bg-white focus:ring-2 focus:ring-navy-500/15 disabled:opacity-60"
              />
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-navy-800 disabled:opacity-60"
          >
            {submitting === "manual" ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Memeriksa sesi...
              </>
            ) : (
              <>
                Masuk
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>
      </div>

      {/* Panel Akun Demo Seeder */}
      <div className="rounded-3xl border border-sky-200/80 bg-sky-50/90 p-5 shadow-sm">
        <div className="flex items-start gap-2.5">
          <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-navy-700 text-white">
            <Sparkles size={15} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-extrabold text-navy-900">
              Akun Demo Seeder
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Gunakan akun resmi hasil seeder (tetap melalui autentikasi standar Better Auth).
            </p>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          <div className="rounded-2xl border border-sky-200/70 bg-white/85 px-3.5 py-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold text-slate-900">
                <Ship size={13} className="text-navy-700" /> Nelayan · Pak Budi
              </span>
              <span className="rounded-full bg-safe-50 px-2 py-0.5 text-[10px] font-bold text-safe-700">
                NELAYAN
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] font-bold text-navy-800">
              {DEMO_NELAYAN_EMAIL}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleAutofillDemo(DEMO_NELAYAN_EMAIL)}
                disabled={isBusy}
                className="rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-navy-800 transition hover:bg-navy-50 disabled:opacity-60"
              >
                Isi Email
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin(DEMO_NELAYAN_EMAIL)}
                disabled={isBusy}
                className="flex items-center justify-center gap-1 rounded-lg bg-[#ff6d00] px-2.5 py-1.5 text-[11px] font-extrabold text-[#0e1636] transition hover:brightness-105 disabled:opacity-60"
              >
                Masuk
                <ArrowRight size={12} />
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-sky-200/70 bg-white/85 px-3.5 py-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-bold text-slate-900">
                <Anchor size={13} className="text-navy-700" /> Petugas Dermaga
              </span>
              <span className="rounded-full bg-navy-50 px-2 py-0.5 text-[10px] font-bold text-navy-700">
                PETUGAS_DERMAGA
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] font-bold text-navy-800">
              {DEMO_PETUGAS_EMAIL}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleAutofillDemo(DEMO_PETUGAS_EMAIL)}
                disabled={isBusy}
                className="rounded-lg border border-navy-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-navy-800 transition hover:bg-navy-50 disabled:opacity-60"
              >
                Isi Email
              </button>
              <button
                type="button"
                onClick={() => handleDemoLogin(DEMO_PETUGAS_EMAIL)}
                disabled={isBusy}
                className="flex items-center justify-center gap-1 rounded-lg bg-navy-700 px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-navy-800 disabled:opacity-60"
              >
                Masuk
                <ArrowRight size={12} />
              </button>
            </div>
          </div>

          <p className="text-center font-mono text-[11px] font-semibold text-slate-600">
            Password demo: <span className="font-bold text-navy-900">{DEMO_PASSWORD}</span>
          </p>
        </div>
      </div>

      <div className="text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 transition hover:text-navy-800"
        >
          <ArrowLeft size={14} />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
