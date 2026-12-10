import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

export const metadata: Metadata = {
  title: "NBA Accreditation Readiness Portal",
  description: "Track NBA accreditation readiness, evidence, and evaluations for your department.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-[#F7F8F4] text-[#26332F]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
