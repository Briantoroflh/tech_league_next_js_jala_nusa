import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "JalaNusa — Pendamping Nakhoda",
  description:
    "Melaut lebih aman, incar ikan paling cuan. Cek ombak, harga TPI otomatis, dan lapor Posko Dermaga lewat Telegram.",
};

export const viewport: Viewport = {
  themeColor: "#1f3c8f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${jakarta.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
