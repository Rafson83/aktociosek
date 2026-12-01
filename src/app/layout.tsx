import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Auto Ciosek – Michał Ciosek | Mechanika Pojazdowa, Wulkanizacja, Geometria Kół 3D",
  description:
    "Nowoczesny serwis samochodowy Auto Ciosek (Michał Ciosek). Precyzyjna geometria kół 3D, kompleksowa mechanika pojazdowa oraz wulkanizacja. Zapytaj wirtualnego doradcę Przemka o wycenę i umów wizytę online!",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Auto Ciosek",
  },
  icons: {
    icon: "/icon-192.png",
    apple: "/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#c8963e",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pl">
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      </head>
      <body className="bg-[#faf8f5] text-[#181c24] antialiased selection:bg-[#c8963e] selection:text-white min-h-screen">
        {children}
      </body>
    </html>
  );
}
