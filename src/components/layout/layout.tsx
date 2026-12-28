"use client";

import { Sidebar } from "./sidebar";
import { Navbar } from "./navbar";

interface ShellLayoutProps {
  children: React.ReactNode;
}

export function ShellLayout({ children }: ShellLayoutProps) {
  return (
    <div className="flex h-[100vh] overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto bg-bg p-4 lg:p-6 relative">
          {children}
        </main>
      </div>
    </div>
  );
}