import type { Metadata, Viewport } from "next";
import { LocaleProvider } from "@/components/i18n/locale-provider";
import { getServerLocale } from "@/lib/i18n-server";
import "./globals.css";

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
  themeColor: "#fcf8f3",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();

  return (
    <html lang={locale}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,600&family=Courier+Prime:ital,wght@0,400;0,700;1,400&family=Dancing+Script:wght@500;600;700&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400&family=Lora:ital,wght@0,400;0,500;0,600;1,400&family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-[#fcf8f3] text-[#2d1f24] antialiased selection:bg-[#f7dfe3] selection:text-[#7c2b41]">
        <LocaleProvider initialLocale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
