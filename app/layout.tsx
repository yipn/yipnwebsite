import type { Metadata, Viewport } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { ToastProvider } from "@/components/ui/Toast";

const bodyFont = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const headingFont = Lora({
  variable: "--font-heading",
  subsets: ["latin"],
  display: "swap",
});

// ─── Viewport (separate export per Next.js 13+ spec) ─────────────────────────
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#66371B",
};

// ─── SEO Metadata ─────────────────────────────────────────────────────────────
export const metadata: Metadata = {
  metadataBase: new URL("https://yogaintheparknairobi.com"),
  title: {
    default: "YIPN – Yoga in the Park Nairobi | Find Your Flow",
    template: "%s | Yoga in the Park Nairobi",
  },
  description:
    "Join our vibrant community for transformative yoga, meditation, and wellness experiences in the heart of Nairobi's green spaces.",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_KE",
    url: "https://yogaintheparknairobi.com",
    siteName: "Yoga in the Park Nairobi",
    title: "YIPN – Yoga in the Park Nairobi | Find Your Flow",
    description:
      "Transformative yoga, meditation and wellness events in Nairobi's green spaces.",
    images: [
      {
        url: "/images/hero/hero-yoga-park-real-std.webp",
        width: 1200,
        height: 630,
        alt: "Yoga in the Park Nairobi — outdoor yoga session",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "YIPN – Yoga in the Park Nairobi | Find Your Flow",
    description:
      "Transformative yoga, meditation and wellness events in Nairobi's green spaces.",
    images: ["/images/hero/hero-yoga-park-real-std.webp"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bodyFont.variable} ${headingFont.variable} h-full antialiased`}
      data-scroll-behavior="smooth"
    >
      {/*
        CSS variables are defined in globals.css via both @theme (Tailwind v4)
        and :root (fallback). No manual <head>/<style> tag needed — that caused
        hydration mismatches which broke React event handlers on mobile devices.
      */}
      <body
        id="top"
        className="font-body"
        style={{
          minHeight: "100vh",
          backgroundColor: "var(--color-cream, #F7F1E1)",
          color: "var(--color-dark, #66371B)",
        }}
      >

        <ToastProvider>
          <div className="min-h-full flex flex-col">
            <Navbar />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <Footer />
            <Analytics />
            <SpeedInsights />
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}