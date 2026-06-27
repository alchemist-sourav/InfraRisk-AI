"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import DashboardShell from "@/components/DashboardShell";
import KpiCard from "@/components/KpiCard";
import PortfolioTable from "@/components/PortfolioTable";
import { portfolioRows } from "@/lib/dashboard-data";
import { api } from "@/lib/api";

interface PortfolioIntel {
  total_analyses: number;
  avg_dscr: number;
  avg_risk_score: number;
  total_revenue: number;
  highest_risk: { project: string; risk_score: number } | null;
  lowest_risk: { project: string; risk_score: number } | null;
  health_score: number;
}

export default function PortfolioPage() {
  const [intel, setIntel] = useState<PortfolioIntel | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<PortfolioIntel>("/portfolio-intelligence")
      .then((res) => setIntel(res.data))
      .catch(() => toast.error("Failed to load portfolio intelligence"))
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardShell title="Portfolio" subtitle="Portfolio monitoring and risk control">
      <div className="space-y-6">
        {/* KPI Cards */}
        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-32 animate-pulse rounded-[24px] border border-zinc-800 bg-zinc-900" />
            ))}
          </div>
        ) : intel && intel.total_analyses > 0 ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard title="Avg DSCR" value={intel.avg_dscr} trend={`${intel.total_analyses} analyses`} direction="up" accent="blue" />
              <KpiCard title="Avg Risk Score" value={intel.avg_risk_score} trend={intel.avg_risk_score < 40 ? "Healthy" : "Elevated"} direction={intel.avg_risk_score < 40 ? "up" : "down"} accent={intel.avg_risk_score < 40 ? "emerald" : "amber"} />
              <KpiCard title="Total Revenue" value={`$${(intel.total_revenue / 1e6).toFixed(0)}M`} trend="Portfolio total" direction="up" accent="blue" />
              <KpiCard title="Health Score" value={intel.health_score} trend={intel.health_score > 70 ? "Strong" : "At risk"} direction={intel.health_score > 70 ? "up" : "down"} accent={intel.health_score > 70 ? "emerald" : "red"} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {intel.highest_risk && (
                <KpiCard title="Highest Risk" value={intel.highest_risk.project} trend={`Score: ${intel.highest_risk.risk_score}`} direction="down" accent="red" />
              )}
              {intel.lowest_risk && (
                <KpiCard title="Lowest Risk" value={intel.lowest_risk.project} trend={`Score: ${intel.lowest_risk.risk_score}`} direction="up" accent="emerald" />
              )}
            </div>
          </>
        ) : (
          <div className="rounded-[24px] border border-zinc-800 bg-zinc-900 p-8 text-center text-zinc-500">
            Run stress tests to generate portfolio intelligence data.
          </div>
        )}

        <PortfolioTable rows={portfolioRows} />
      </div>
    </DashboardShell>
  );
}
