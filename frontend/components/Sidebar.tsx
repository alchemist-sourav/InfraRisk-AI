"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Brain,
  FolderKanban,
  Gauge,
  GitCompare,
  History,
  LayoutDashboard,
  PanelLeftClose,
  Settings2,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const navigation = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analysis", label: "Project Analysis", icon: FolderKanban },
  { href: "/forecast", label: "Traffic Forecast", icon: BarChart3 },
  { href: "/stress-test", label: "Stress Testing", icon: ShieldAlert },
  { href: "/ai-risk", label: "AI Intelligence", icon: Brain },
  { href: "/portfolio", label: "Portfolio", icon: Gauge },
  { href: "/history", label: "Analysis History", icon: History },
  { href: "/compare", label: "Comparison", icon: GitCompare },
  { href: "/trends", label: "Trend Analytics", icon: TrendingUp },
  { href: "/settings", label: "Settings", icon: Settings2 },
];

type SidebarProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleCollapse: () => void;
};

export default function Sidebar({
  collapsed,
  mobileOpen,
  onCloseMobile,
  onToggleCollapse,
}: SidebarProps) {
  const pathname = usePathname();

  const content = (
    <div
      className={cn(
        "flex h-full flex-col border-r border-zinc-800 bg-[#09090B] px-3 py-4 text-white shadow-[12px_0_48px_-32px_rgba(0,0,0,0.9)]",
        collapsed ? "lg:w-24" : "lg:w-80"
      )}
    >
      <div className="flex items-center justify-between gap-3 px-2 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-blue-300">
            <Sparkles className="h-5 w-5" />
          </div>
          {!collapsed ? (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-zinc-500">
                InfraRisk AI
              </p>
              <h1 className="text-sm font-semibold text-white">
                Infrastructure Intelligence
              </h1>
            </div>
          ) : null}
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="hidden rounded-xl px-2 text-zinc-400 hover:text-white lg:inline-flex"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <PanelLeftClose
            className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")}
          />
        </Button>
      </div>

      <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-1">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={cn(
                "group flex items-center gap-3 rounded-2xl border px-3 py-3 text-sm font-medium transition-all duration-200",
                active
                  ? "border-blue-500/25 bg-blue-500/10 text-white shadow-[0_0_0_1px_rgba(59,130,246,0.12)]"
                  : "border-transparent text-zinc-400 hover:border-zinc-800 hover:bg-white/[0.03] hover:text-white"
              )}
            >
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors",
                  active
                    ? "border-blue-500/20 bg-blue-500/15 text-blue-300"
                    : "border-zinc-800 bg-zinc-950 text-zinc-400 group-hover:text-zinc-200"
                )}
              >
                <Icon className="h-4 w-4" />
              </span>
              {!collapsed ? (
                <span className="flex-1">{item.label}</span>
              ) : null}
              {!collapsed ? (
                <span
                  className={cn(
                    "h-2 w-2 rounded-full transition-colors",
                    active ? "bg-blue-400" : "bg-transparent"
                  )}
                />
              ) : null}
            </Link>
          );
        })}
      </nav>

      {!collapsed ? (
        <div className="px-1 pt-4">
          <div className="rounded-[24px] border border-zinc-800 bg-gradient-to-br from-white/[0.05] to-white/[0.02] p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
              Portfolio health
            </p>
            <div className="mt-4 flex items-end justify-between">
              <div>
                <p className="text-2xl font-semibold text-white">18</p>
                <p className="text-sm text-zinc-400">Assets monitored</p>
              </div>
              <div className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
                Healthy
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onCloseMobile}
          >
            <motion.aside
              className="h-full w-[86vw] max-w-sm"
              initial={{ x: -320 }}
              animate={{ x: 0 }}
              exit={{ x: -320 }}
              transition={{ type: "spring", stiffness: 260, damping: 28 }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex h-full flex-col">
                <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-blue-500/20 bg-blue-500/10 text-blue-300">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
                        InfraRisk AI
                      </p>
                      <p className="text-sm font-semibold text-white">
                        Infrastructure Intelligence
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-xl px-2 text-zinc-400"
                    onClick={onCloseMobile}
                    aria-label="Close sidebar"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                {content}
              </div>
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <aside className="fixed inset-y-0 left-0 z-30 hidden lg:block">{content}</aside>
    </>
  );
}
