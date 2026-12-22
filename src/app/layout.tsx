import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { NyxProvider } from "@/lib/NyxProvider";
import { BottomNav } from "@/components/BottomNav";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "NYX · Holographic Voice AI",
  description:
    "NYX is your personal holographic voice AI assistant & study companion supporting English and Hinglish.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NYX AI",
  },
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#030308",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#030308] text-[#e8f0ff] font-sans nyx-backdrop selection:bg-cyan-500/30 selection:text-cyan-100">
        <NyxProvider>
          <div className="mx-auto flex min-h-dvh max-w-2xl flex-col pb-20">
            {children}
          </div>
          <BottomNav />
        </NyxProvider>
      </body>
    </html>
  );
}
