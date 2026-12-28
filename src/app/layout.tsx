import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";

export const metadata: Metadata = {
  title: "Ultimate AI Video Studio",
  description: "Free, open-source AI video generation platform",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full bg-bg text-text antialiased selection:bg-purple-500/40">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
