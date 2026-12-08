import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

export const metadata: Metadata = {
  title: "AI-Driven NBA Accreditation Readiness System",
  description: "Digital Twin for Virtual NBA Accreditation Inspection and Audit Compliance",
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
