import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { getServerLocale } from "@/lib/i18n-server";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-ui-sans",
});

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-editorial-serif",
});

export const metadata: Metadata = {
  title: {
    default: "EVERLETTER — Every feeling deserves a letter",
    template: "%s | EVERLETTER",
  },
  description:
    "Every feeling deserves a letter. A romantic-luxury digital letter studio for creating, decorating, sharing, and preserving personal letters.",
  openGraph: {
    title: "EVERLETTER — Every feeling deserves a letter",
    description:
      "Create, decorate, seal, and share intimate digital letters with animated wax-seal reveals, private links, scheduled delivery, and My Memories.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#fcf8f3",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();

  return (
    <html
      lang={locale}
      className={`${plusJakartaSans.variable} ${cormorantGaramond.variable}`}
    >
      <body className="min-h-screen bg-[#fcf8f3] text-[#2d1f24] antialiased selection:bg-[#f7dfe3] selection:text-[#7c2b41]">
        <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
