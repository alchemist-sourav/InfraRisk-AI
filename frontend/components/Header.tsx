"use client";

import Link from "next/link";
import { Menu, Search, Sparkles, PanelLeftClose } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type HeaderProps = {
  title: string;
  subtitle: string;
  collapsed: boolean;
  onOpenMobileMenu: () => void;
  onToggleCollapse: () => void;
};

export default function Header({
  title,
  subtitle,
  collapsed,
  onOpenMobileMenu,
  onToggleCollapse,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-20 border-b border-white/5 bg-[#09090B]/90 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="rounded-xl px-2 text-zinc-400 lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>

        <div className="hidden items-center gap-2 lg:flex">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="rounded-xl px-2 text-zinc-400 hover:text-white"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <PanelLeftClose
              className={cn(
                "h-4 w-4 transition-transform",
                collapsed && "rotate-180"
              )}
            />
          </Button>
          <div className="h-6 w-px bg-zinc-800" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
            {title}
          </p>
          <h2 className="truncate text-sm font-medium text-white sm:text-base">
            {subtitle}
          </h2>
        </div>

        <div className="hidden min-w-[240px] max-w-md flex-1 lg:block">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <Input
              aria-label="Search dashboard"
              placeholder="Search projects, assets, metrics..."
              className="h-10 border-zinc-800 bg-zinc-950/70 pl-9"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 sm:inline-flex">
            <Sparkles className="mr-2 h-3.5 w-3.5" />
            Live
          </div>
          <Link
            href="#analysis"
            className="hidden rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2 text-sm font-medium text-white transition hover:bg-white/[0.06] sm:inline-flex"
          >
            Analyze Project
          </Link>
        </div>
      </div>
    </header>
  );
}
