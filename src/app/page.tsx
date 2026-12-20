import { LandingDemoProvider } from "@/client/components/landing/landing-demo-context";
import { LandingView } from "@/client/components/landing/landing-view";
import { SiteHeader } from "@/client/components/landing/site-header";

export default function Home() {
  return (
    <LandingDemoProvider>
      <SiteHeader />
      <main className="w-full flex-1">
        <LandingView />
      </main>
      <footer className="mx-auto w-full max-w-[1320px] px-4 pb-10 pt-2 text-center text-xs leading-relaxed text-slate-500 sm:px-8 lg:px-10">
        JalaNusa © 2026 · Pendamping Nakhoda &amp; Posko Dermaga (Tech League GDGoC IPB)
        <br />
        Seluruh data nelayan &amp; harga TPI pada demo adalah data sintetis.
      </footer>
    </LandingDemoProvider>
  );
}
