import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { PlatformProvider } from "@/context/PlatformContext";
import { PortalShell } from "@/components/shared/PortalShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Marawi Logistics | Hyperlocal Delivery & Logistics Platform",
  description:
    "Prototype hyperlocal logistics and food delivery platform designed for Marawi City, Philippines.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50">
        <PlatformProvider>
          <PortalShell>{children}</PortalShell>
        </PlatformProvider>
      </body>
    </html>
  );
}
