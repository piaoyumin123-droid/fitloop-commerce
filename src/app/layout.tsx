import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FitLoop Commerce — AI Virtual Try-On & Return-Risk Studio",
  description:
    "Powered by Clothsy AI Virtual Try-On API for HackTheFashion Global'26. Interactive Before/After fitting room, Lookbook comparison, and retail return-reduction ROI.",
  other: {
    google: "notranslate",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" translate="no" className="notranslate">
      <body className="bg-[#FAF8F5] text-stone-900 antialiased selection:bg-stone-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
