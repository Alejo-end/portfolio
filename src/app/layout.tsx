import type { Metadata } from "next";
import localFont from "next/font/local";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import "@/components/adl.css";
import { Providers } from "./Providers";
import { SiteFooter } from "@/components/SiteFooter";
import { Cursor } from "@/components/koivu/Cursor";
import { SnakeButton } from "@/components/koivu/SnakeButton";
import { siteUrl } from "@/lib/site";
import { AdlEggMark } from "@/components/AdlEggMark";
import { adlSvg } from "@/components/adl-mark";

// Both Geist files are cut down to Latin, punctuation, arrows and shapes
// (pyftsubset --unicodes="U+0020-007E,U+00A0-024F,U+02C6-02DD,U+0300-036F,
// U+1E00-1EFF,U+2000-206F,U+20A0-20CF,U+2100-215F,U+2190-21FF,U+2200-22FF,
// U+25A0-25FF,U+FEFF,U+FFFD" --layout-features='*'), about 30 KB less to load
// before the first paint. Greek and Cyrillic fall back to the system face.
const geistSans = localFont({
  src: "./fonts/GeistVF.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
});

// norns-style bitmap face, kept to small screen moments (404, counters, the
// games), so it is fetched when one of those shows and not ahead of every page.
const silkscreen = localFont({
  src: "./fonts/Silkscreen/Silkscreen-Regular.woff2",
  variable: "--font-pixel",
  weight: "400",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Alejandro?",
    template: "%s · Alejandro?",
  },
  description:
    "Software engineer and UX designer from Panama, based in Helsinki. Electronics, experimental music, and instruments.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // In-page jumps glide (globals.css); the attribute tells Next to keep a
    // change of page instant all the same.
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${geistMono.variable} ${geistSans.variable} ${silkscreen.variable} antialiased`}
      >
        <Providers>
          <div className="flex min-h-screen flex-col">
            {/* The maker's monogram at the top left, as on the product sites (components/adl.css). */}
            <header className="adl-bar">
              <AdlEggMark svg={adlSvg()} />
            </header>
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </div>
          <SnakeButton />
          <Cursor />
        </Providers>
        {/* Real-user Core Web Vitals, free on the Hobby plan. */}
        <SpeedInsights />
        {/* Page views without cookies, also free on Hobby. */}
        <Analytics />
      </body>
    </html>
  );
}
