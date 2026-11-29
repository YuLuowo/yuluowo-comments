import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { MonochromeCanvas } from "@/components/backgrounds/monochrome-canvas";
import { Navbar } from "@/components/navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Comments — yuluowo.com",
  description:
    "Leave a note for YuLuo. Sign in with Discord and share a comment on comments.yuluowo.com.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="relative flex min-h-full flex-col">
        <MonochromeCanvas />
        <Navbar />
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
