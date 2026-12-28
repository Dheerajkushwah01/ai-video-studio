"use client";

import { useEffect, useState } from "react";
import { Play, Image, Mic, Music, Scissors, Folder, TrendingUp, Activity } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const statItems = [
  { name: "Generations", value: "0", icon: Activity, color: "text-purple-400" },
  { name: "Projects", value: "0", icon: Folder, color: "text-blue-400" },
  { name: "Voice-overs", value: "0", icon: Mic, color: "text-pink-400" },
  { name: "Music tracks", value: "0", icon: Music, color: "text-indigo-400" },
];

const quickActions = [
  { name: "Text to Video", href: "/create?tab=text-to-video", icon: Play, desc: "Turn prompts into video" },
  { name: "Image to Video", href: "/create?tab=image-to-video", icon: Image, desc: "Animate your images" },
  { name: "AI Voice", href: "/ai-voice", icon: Mic, desc: "Generate narration" },
  { name: "AI Music", href: "/ai-music", icon: Music, desc: "Background music" },
];

export default function DashboardPage() {
  return (
    <div className="page-transition max-w-7xl mx-auto">
      <div className="flex flex-col lg:flex-row gap-6 mb-8">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-text tracking-tight">Dashboard</h1>
          <p className="text-text-muted">Welcome back to your AI video studio.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/create">
            <Button className="px-5">Create Video</Button>
          </Link>
          <Link href="/my-projects" className="btn-outline px-5">
            My Projects
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
        {statItems.map((s) => (
          <Card key={s.name} padding="sm">
            <div className="flex justify-between items-start mb-3">
              <div>
                <CardTitle className="text-base">{s.name}</CardTitle>
                <CardDescription>{s.value}</CardDescription>
              </div>
              <div className="w-10 h-10 rounded-xl bg-surface-lift flex items-center justify-center border border-border">
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-4">
        {quickActions.map((a) => (
          <Card key={a.name} padding="md">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-surface-lift flex items-center justify-center border border-border">
                <a.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-text">{a.name}</h3>
            </div>
            <p className="text-text-muted text-sm mb-4">{a.desc}</p>
            <Link href={a.href} className="text-sm font-medium text-primary hover:underline">
              Start →
            </Link>
          </Card>
        ))}
      </div>
    </div>
  );
}
