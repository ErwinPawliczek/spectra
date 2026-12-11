import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import Header from "@/components/Header";
import ScrollIndicator from "@/components/ScrollIndicator";
import "./globals.css";

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Spectra",
  description: "Search the Enron emails by meaning, then reshape them with vectors.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jetbrains.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col font-mono">
        <Header />
        {children}
        <ScrollIndicator />
      </body>
    </html>
  );
}
