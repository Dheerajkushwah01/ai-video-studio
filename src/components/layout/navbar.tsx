"use client";

import { usePathname } from "next/navigation";
import { Sun, Moon, Menu, X, User, Bell, Search } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/components/auth-provider";
import { Button } from "@/components/ui/button";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  return (
    <header className="sticky top-0 z-50 glass-panel border-b border-border px-4 py-3">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" className="mr-2 hidden lg:block">
            <Menu className="w-5 h-5" />
          </Button>
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 20v4h14v-4l-8-5-8 5z"/><path d="M20 4v6"/><path d="M2 12h20"/></svg>
            </div>
            <span className="font-bold text-text hidden sm:block">Ultimate AI Video Studio</span>
          </Link>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex flex-1 max-w-md">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-muted" />
              <input
                type="search"
                placeholder="Search projects, generations…"
                className="input-field pl-9 pr-4 py-2 text-sm max-w-xs md:max-w-full"
              />
            </div>
          </div>
          {user ? (
            <>
              <Button variant="ghost" size="sm" onClick={logout}>
                <User className="w-4 h-4 mr-2" /> Sign out
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="outline" size="sm">Sign in</Button>
              </Link>
              <Link href="/register">
                <Button variant="primary" size="sm">Get started</Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}