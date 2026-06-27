"use client";

import { motion } from "framer-motion";
import CountUp from "react-countup";
import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type TrendDirection = "up" | "down" | "flat";
type Accent = "blue" | "emerald" | "amber" | "red";

type Props = {
  title: string;
  value: string | number;
  trend: string;
  direction: TrendDirection;
  accent?: Accent;
  description?: string;
};

const accentMap: Record<Accent, string> = {
  blue: "from-blue-500/20 via-blue-500/5 to-transparent border-blue-500/20 text-blue-300",
  emerald:
    "from-emerald-500/20 via-emerald-500/5 to-transparent border-emerald-500/20 text-emerald-300",
  amber:
    "from-amber-500/20 via-amber-500/5 to-transparent border-amber-500/20 text-amber-300",
  red: "from-rose-500/20 via-rose-500/5 to-transparent border-rose-500/20 text-rose-300",
};

const iconColorMap: Record<Accent, string> = {
  blue: "text-blue-300",
  emerald: "text-emerald-300",
  amber: "text-amber-300",
  red: "text-rose-300",
};

export default function KpiCard({
  title,
  value,
  trend,
  direction,
  accent = "blue",
  description,
}: Props) {
  const isNumeric = typeof value === "number" || /^-?\d+(\.\d+)?$/.test(String(value));
  const trendIcon =
    direction === "up" ? (
      <ArrowUpRight className="h-3.5 w-3.5" />
    ) : direction === "down" ? (
      <ArrowDownRight className="h-3.5 w-3.5" />
    ) : (
      <Minus className="h-3.5 w-3.5" />
    );

  return (
    <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
      <Card className={cn("group relative overflow-hidden border bg-gradient-to-br p-0", accentMap[accent])}>
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.09),transparent_35%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="relative p-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
                {title}
              </p>
              <div className="mt-3 flex items-end gap-2">
                <h3 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  {isNumeric ? (
                    <CountUp
                      end={Number(value)}
                      decimals={String(value).includes(".") ? 2 : 0}
                      duration={1.2}
                      separator=","
                    />
                  ) : (
                    value
                  )}
                </h3>
                <Sparkles className={cn("mb-1 h-4 w-4", iconColorMap[accent])} />
              </div>
              {description ? (
                <p className="mt-2 max-w-[220px] text-sm text-zinc-400">{description}</p>
              ) : null}
            </div>

            <div
              className={cn(
                "flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium",
                direction === "up"
                  ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                  : direction === "down"
                    ? "border-rose-500/20 bg-rose-500/10 text-rose-300"
                    : "border-white/10 bg-white/[0.04] text-zinc-300"
              )}
            >
              {trendIcon}
              {trend}
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
