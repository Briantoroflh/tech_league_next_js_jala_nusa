import { LandingView } from "@/client/components/landing/landing-view";
import { SiteHeader } from "@/client/components/landing/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="w-full flex-1">
        <LandingView />
      </main>
      <footer className="mx-auto w-full max-w-[1440px] px-4 pb-8 pt-2 text-center text-xs leading-relaxed text-slate-400 sm:px-8 lg:px-12">
        JalaNusa · Tech League 2026 (GDGoC IPB)
        <br />
        Seluruh data nelayan &amp; harga TPI pada demo adalah data sintetis.
      </footer>
    </>
  );
}
