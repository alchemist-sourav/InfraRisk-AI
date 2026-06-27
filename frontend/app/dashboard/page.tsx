"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CircleAlert,
  FolderKanban,
  History,
  Shield,
  Sparkles,
} from "lucide-react";
import DashboardShell from "@/components/DashboardShell";
import KpiCard from "@/components/KpiCard";
import AnalysisForm from "@/components/AnalysisForm";
import PortfolioTable from "@/components/PortfolioTable";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AnalysisInput,
  AnalysisResult,
  ForecastPoint,
  initialKpis,
  portfolioRows as basePortfolioRows,
  forecastSeries as fallbackForecastSeries,
  revenueProjectionSeries,
  riskDistribution,
  PortfolioRow,
} from "@/lib/dashboard-data";
import { api } from "@/lib/api";
import type { ComponentType } from "react";

const ForecastChart = dynamic(() => import("@/components/ForecastChart"), {
  ssr: false,
});
const RevenueProjectionChart = dynamic(
  () => import("@/components/RevenueProjectionChart"),
  { ssr: false }
);
const RiskDistributionChart = dynamic(
  () => import("@/components/RiskDistributionChart"),
  { ssr: false }
);

type AnalysisState = AnalysisResult & {
  projectName: string;
  riskScore: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function buildRiskScore(dscr: number, stressDscr: number) {
  return clamp(Math.round(100 - dscr * 32 - stressDscr * 8), 8, 96);
}

function buildPortfolioRow(
  input: AnalysisInput,
  result: AnalysisResult,
  id: string
): PortfolioRow {
  const risk = buildRiskScore(result.dscr, result.stress_dscr);
  return {
    id,
    project: input.projectName,
    revenue: input.annualRevenue,
    dscr: result.dscr,
    rating: result.credit_rating,
    risk,
    status: risk < 40 ? "Healthy" : risk < 65 ? "Watch" : "Critical",
  };
}

export default function DashboardPage() {
  const [forecast, setForecast] = useState<ForecastPoint[]>(fallbackForecastSeries);
  const [forecastLoading, setForecastLoading] = useState(true);
  const [forecastError, setForecastError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<AnalysisState | null>(null);
  const [portfolio, setPortfolio] = useState<PortfolioRow[]>(basePortfolioRows);
  const [recentAnalyses, setRecentAnalyses] = useState<Array<{ id: number; project_name: string; scenario: string; base_dscr: number; risk_score: number; timestamp: string }>>([]);

  useEffect(() => {
    let mounted = true;

    async function loadForecast() {
      try {
        setForecastLoading(true);
        setForecastError(null);
        const response = await api.get("/forecast");
        const rows = Array.isArray(response.data?.forecast) ? response.data.forecast : [];
        if (!mounted) return;
        setForecast(
          rows.length
            ? rows.map((item: ForecastPoint) => ({
                ds: item.ds,
                yhat: Number(item.yhat) || 0,
              }))
            : fallbackForecastSeries
        );
      } catch {
        if (mounted) {
          setForecastError("Forecast data could not be loaded from the API.");
          setForecast(fallbackForecastSeries);
        }
      } finally {
        if (mounted) {
          setForecastLoading(false);
        }
      }
    }

    async function loadRecent() {
      try {
        const res = await api.get("/analysis-history?limit=5&sort_by=timestamp&order=desc");
        if (mounted) setRecentAnalyses(res.data.items || []);
      } catch { /* silent */ }
    }

    loadForecast();
    loadRecent();

    return () => {
      mounted = false;
    };
  }, []);

  const kpis = useMemo(
    () => [
      {
        title: "DSCR",
        value: analysisResult ? analysisResult.dscr.toFixed(2) : initialKpis.dscr,
        trend: analysisResult ? "+0.18 vs baseline" : "+0.12 vs last month",
        direction: "up" as const,
        accent: "blue" as const,
      },
      {
        title: "Credit Rating",
        value: analysisResult ? analysisResult.credit_rating : initialKpis.creditRating,
        trend: "Stable outlook",
        direction: "flat" as const,
        accent: "emerald" as const,
      },
      {
        title: "Risk Score",
        value: analysisResult ? analysisResult.riskScore : initialKpis.riskScore,
        trend: analysisResult && analysisResult.riskScore > 55 ? "Elevated" : "Portfolio healthy",
        direction: analysisResult && analysisResult.riskScore > 55 ? "down" : "up",
        accent: "amber" as const,
      },
      {
        title: "Stress DSCR",
        value: analysisResult ? analysisResult.stress_dscr.toFixed(2) : initialKpis.stressDscr,
        trend: analysisResult ? "Stress case" : "Scenario modeled",
        direction: analysisResult && analysisResult.stress_dscr < 1.2 ? "down" : "up",
        accent: "red" as const,
      },
    ] as const,
    [analysisResult]
  );

  const onAnalyze = async (input: AnalysisInput) => {
    const response = await api.post("/analyze", {
      project_name: input.projectName,
      annual_revenue: input.annualRevenue,
      operating_cost: input.operatingCost,
      annual_debt_service: input.annualDebtService,
    });
    return response.data as AnalysisResult;
  };

  const onAnalysisSuccess = (result: AnalysisResult, input: AnalysisInput) => {
    const riskScore = buildRiskScore(result.dscr, result.stress_dscr);
    setAnalysisResult({
      ...result,
      projectName: input.projectName,
      riskScore,
    });
    setPortfolio((current) => [
      buildPortfolioRow(input, result, `analysis-${Date.now()}`),
      ...current,
    ]);
  };

  return (
    <DashboardShell
      title="Dashboard"
      subtitle="Infrastructure Intelligence Platform"
    >
      <div className="space-y-6 pb-10">
        <section className="relative overflow-hidden rounded-[28px] border border-zinc-800 bg-zinc-900/80 p-6 shadow-[0_20px_60px_-32px_rgba(0,0,0,0.95)] sm:p-8">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(59,130,246,0.18),transparent_28%),radial-gradient(circle_at_bottom_left,rgba(16,185,129,0.1),transparent_20%)]" />
          <div className="relative flex flex-col gap-8 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-200">
                <Sparkles className="h-3.5 w-3.5" />
                Venture-backed B2B infrastructure analytics
              </div>
              <h1 className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
                Infrastructure Intelligence Platform
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-zinc-400 sm:text-lg">
                AI-powered infrastructure risk analytics, forecasting, and portfolio monitoring.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <a
                  href="#analysis"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-blue-500 px-5 text-base font-medium text-white shadow-[0_12px_30px_-16px_rgba(59,130,246,0.8)] transition hover:bg-blue-400"
                >
                  Analyze Project
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#portfolio"
                  className="inline-flex h-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-5 text-base font-medium text-white transition hover:bg-white/[0.06]"
                >
                  View Portfolio
                </a>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 xl:min-w-[440px]">
              <StatTile label="Assets" value="18" icon={FolderKanban} />
              <StatTile label="Alerts" value="3 open" icon={CircleAlert} />
              <StatTile label="Health" value="94%" icon={Shield} />
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => (
            <KpiCard key={kpi.title} {...kpi} description="Portfolio-level performance signal" />
          ))}
        </section>

        <section className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-5">
            <AnalysisForm onAnalyze={onAnalyze} onSuccess={onAnalysisSuccess} />
          </div>
          <div className="space-y-6 xl:col-span-7">
            <ForecastChart data={forecast} isLoading={forecastLoading} error={forecastError} />
            {analysisResult ? (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="grid gap-4 md:grid-cols-4"
              >
                <KpiCard
                  title="DSCR"
                  value={analysisResult.dscr.toFixed(2)}
                  trend="Latest analysis"
                  direction="up"
                  accent="blue"
                />
                <KpiCard
                  title="Credit Rating"
                  value={analysisResult.credit_rating}
                  trend="Updated"
                  direction="flat"
                  accent="emerald"
                />
                <KpiCard
                  title="Risk Score"
                  value={analysisResult.riskScore}
                  trend="Underwritten"
                  direction={analysisResult.riskScore > 55 ? "down" : "up"}
                  accent="amber"
                />
                <KpiCard
                  title="Stress DSCR"
                  value={analysisResult.stress_dscr.toFixed(2)}
                  trend="Stress case"
                  direction={analysisResult.stress_dscr >= 1.2 ? "up" : "down"}
                  accent="red"
                />
              </motion.div>
            ) : null}
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-2">
          <RevenueProjectionChart data={revenueProjectionSeries} />
          <RiskDistributionChart data={riskDistribution} />
        </section>

        <section id="portfolio">
          <PortfolioTable rows={portfolio} />
        </section>

        {/* Recent Analyses */}
        {recentAnalyses.length > 0 && (
          <section>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <History className="h-4 w-4 text-blue-400" />
                  Recent Analyses
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                        <th className="pb-3 pr-4">Project</th>
                        <th className="pb-3 pr-4">Scenario</th>
                        <th className="pb-3 pr-4">DSCR</th>
                        <th className="pb-3 pr-4">Risk</th>
                        <th className="pb-3">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentAnalyses.map((a) => (
                        <tr key={a.id} className="border-b border-zinc-800/50">
                          <td className="py-2.5 pr-4 font-medium text-white">{a.project_name}</td>
                          <td className="py-2.5 pr-4 text-zinc-400">{a.scenario}</td>
                          <td className="py-2.5 pr-4 text-zinc-300">{a.base_dscr.toFixed(2)}</td>
                          <td className={`py-2.5 pr-4 font-medium ${a.risk_score < 25 ? "text-emerald-400" : a.risk_score < 50 ? "text-amber-400" : "text-red-400"}`}>
                            {a.risk_score}
                          </td>
                          <td className="py-2.5 text-zinc-500">{new Date(a.timestamp).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </section>
        )}
      </div>
    </DashboardShell>
  );
}

function StatTile({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: ComponentType<{ className?: string }>;
}) {
  return (
    <div className="rounded-[24px] border border-zinc-800 bg-white/[0.03] p-4 shadow-[0_16px_40px_-28px_rgba(0,0,0,0.9)] backdrop-blur">
      <Icon className="h-5 w-5 text-blue-300" />
      <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.24em] text-zinc-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}
