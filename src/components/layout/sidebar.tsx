"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Play,
  Image,
  Film,
  Bot,
  Mic,
  Music,
  Scissors,
  Folder,
  Settings,
  Type,
} from "lucide-react";

const navItems = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "Create Video", href: "/create", icon: Play },
  { name: "Text to Video", href: "/create?tab=text-to-video", icon: Type },
  { name: "Image to Video", href: "/create?tab=image-to-video", icon: Image },
  { name: "AI Animation", href: "/create?tab=ai-animation", icon: Film },
  { name: "Image Generator", href: "/image-generator", icon: Image },
  { name: "AI Voice", href: "/ai-voice", icon: Mic },
  { name: "AI Music", href: "/ai-music", icon: Music },
  { name: "Video Editor", href: "/video-editor", icon: Scissors },
  { name: "My Projects", href: "/my-projects", icon: Folder },
  { name: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const tab = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get("tab");

  return (
    <aside className="fixed inset-y-0 left-0 z-40 w-64 glass-panel border-r border-border flex flex-col">
      <div className="flex items-center gap-12 px-6 py-6">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M10 20v4h14v-4l-8-5-8 5z"/><path d="M20 4v6"/><path d="M2 12h20"/></svg>
        </div>
        <span className="text-xl font-bold text-text tracking-tight">AI STUDIO</span>
      </div>
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const active =
            pathname === item.href ||
            (item.href.startsWith("/create") && pathname === "/create" && tab === item.href.split("tab=")[1]) ||
            (pathname === "/create" && item.name === "Create Video" && !tab);
          return (
            <Link
              key={item.name}
              href={item.href}
              className={[
                "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors",
                active
                  ? "bg-surface-lift text-primary border border-primary/30 shadow-[0_0_20px_rgba(139,92,246,0.15)]"
                  : "text-text-muted hover:text-text hover:bg-surface-lift hover:border-transparent border border-transparent",
              ].join(" ")}
            >
              <item.icon className="w-5 h-5 shrink-0" />
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="px-4 py-4 border-t border-border">
        <div className="flex items-center gap-3 text-xs text-text-muted">
          <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
          Free Tier • No API key required
        </div>
      </div>
    </aside>
  );
}
