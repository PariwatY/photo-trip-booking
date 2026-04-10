import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import SessionGuard from "@/components/SessionGuard";
import { getSession } from "@/lib/session";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  preload: false,
});

export const metadata: Metadata = {
  title: "GirlTrip — Book Your Perfect Model for a Photo Trip",
  description: "Find and book beautiful female models for your next travel photo session.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSession();

  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-white text-[#222222]">
        <Navbar />
        <main className="flex-1">{children}</main>
        {session && <SessionGuard />}
      </body>
    </html>
  );
}
