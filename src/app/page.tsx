import { LandingDemoProvider } from "@/components/landing/landing-demo-context";
import { LandingView } from "@/components/landing/landing-view";
import { SiteHeader } from "@/components/landing/site-header";

export default function Home() {
  return (
    <LandingDemoProvider>
      <SiteHeader />
      <main className="w-full flex-1">
        <LandingView />
      </main>
      <footer className="mx-auto w-full max-w-[1440px] px-4 pb-8 pt-2 text-center text-xs leading-relaxed text-slate-400 sm:px-8 lg:px-12">
        JalaNusa © 2026 · Pendamping Nakhoda &amp; Posko Dermaga (Tech League GDGoC IPB)
        <br />
        Seluruh data nelayan &amp; harga TPI pada demo adalah data sintetis.
      </footer>
    </LandingDemoProvider>
  );
}
