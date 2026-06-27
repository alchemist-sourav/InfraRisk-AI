"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
  Legend,
  Cell,
} from "recharts";
import {
  ShieldAlert,
  Loader2,
  RotateCcw,
  Zap,
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
} from "lucide-react";
import { toast } from "sonner";

import DashboardShell from "@/components/DashboardShell";
import KpiCard from "@/components/KpiCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

// --- Types ---
interface StressResult {
  project_name: string;
  base_dscr: number;
  stress_dscr: number;
  base_rating: string;
  stress_rating: string;
  risk_score: number;
  expected_loss: number;
  traffic_impact: number;
  recommendation: {
    assessment: string;
    risk_factors: string[];
    actions: string[];
    summary: string;
  };
  stressed_revenue: number;
  stressed_cost: number;
  base_revenue: number;
  base_cost: number;
}

// --- Schema ---
const schema = z.object({
  project_name: z.string().min(1, "Project name is required"),
  annual_revenue: z.coerce.number().positive("Must be positive"),
  operating_cost: z.coerce.number().min(0, "Cannot be negative"),
  annual_debt_service: z.coerce.number().positive("Must be positive"),
  traffic_change: z.coerce.number().min(-100).max(100),
  revenue_change: z.coerce.number().min(-100).max(100),
  operating_cost_change: z.coerce.number().min(-100).max(200),
  interest_rate_change: z.coerce.number().min(-50).max(200),
});

type FormData = {
  project_name: string;
  annual_revenue: number;
  operating_cost: number;
  annual_debt_service: number;
  traffic_change: number;
  revenue_change: number;
  operating_cost_change: number;
  interest_rate_change: number;
};

// --- Presets ---
const presets: Record<string, Partial<FormData>> = {
  "Base Case": { traffic_change: 0, revenue_change: 0, operating_cost_change: 0, interest_rate_change: 0 },
  "Mild Stress": { traffic_change: -5, revenue_change: -5, operating_cost_change: 5, interest_rate_change: 2 },
  "Moderate Stress": { traffic_change: -15, revenue_change: -10, operating_cost_change: 12, interest_rate_change: 5 },
  "Severe Stress": { traffic_change: -30, revenue_change: -25, operating_cost_change: 20, interest_rate_change: 10 },
  "Traffic Shock": { traffic_change: -40, revenue_change: -5, operating_cost_change: 0, interest_rate_change: 0 },
  "Inflation Shock": { traffic_change: 0, revenue_change: 0, operating_cost_change: 35, interest_rate_change: 15 },
  "Interest Shock": { traffic_change: 0, revenue_change: 0, operating_cost_change: 0, interest_rate_change: 25 },
  "Combined Crisis": { traffic_change: -25, revenue_change: -20, operating_cost_change: 25, interest_rate_change: 12 },
};

// --- Component ---
export default function StressTestPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<StressResult | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      project_name: "",
      annual_revenue: 50000000,
      operating_cost: 20000000,
      annual_debt_service: 15000000,
      traffic_change: 0,
      revenue_change: 0,
      operating_cost_change: 0,
      interest_rate_change: 0,
    },
  });

  const applyPreset = (name: string) => {
    const preset = presets[name];
    Object.entries(preset).forEach(([key, val]) => {
      setValue(key as keyof FormData, val as number, { shouldValidate: true });
    });
    toast.success(`Applied "${name}" preset`);
  };

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    setResult(null);
    try {
      const res = await api.post<StressResult>("/stress-test", data);
      setResult(res.data);
      toast.success("Stress test completed");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Stress test failed";
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    reset();
    setResult(null);
  };

  return (
    <DashboardShell title="Stress Testing" subtitle="Scenario resilience analysis">
      <div className="space-y-8">
        {/* Preset Buttons */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-400" />
              Scenario Presets
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {Object.keys(presets).map((name) => (
                <Button
                  key={name}
                  variant="secondary"
                  size="sm"
                  onClick={() => applyPreset(name)}
                >
                  {name}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-blue-400" />
              Stress Parameters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Project Info */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Project Name" error={errors.project_name?.message}>
                  <Input placeholder="e.g. Coastal Expressway" {...register("project_name")} />
                </Field>
                <Field label="Annual Revenue ($)" error={errors.annual_revenue?.message}>
                  <Input type="number" {...register("annual_revenue")} />
                </Field>
                <Field label="Operating Cost ($)" error={errors.operating_cost?.message}>
                  <Input type="number" {...register("operating_cost")} />
                </Field>
                <Field label="Annual Debt Service ($)" error={errors.annual_debt_service?.message}>
                  <Input type="number" {...register("annual_debt_service")} />
                </Field>
              </div>

              {/* Stress Factors */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Traffic Change (%)" error={errors.traffic_change?.message}>
                  <Input type="number" step="0.1" {...register("traffic_change")} />
                </Field>
                <Field label="Revenue Change (%)" error={errors.revenue_change?.message}>
                  <Input type="number" step="0.1" {...register("revenue_change")} />
                </Field>
                <Field label="Operating Cost Change (%)" error={errors.operating_cost_change?.message}>
                  <Input type="number" step="0.1" {...register("operating_cost_change")} />
                </Field>
                <Field label="Interest Rate Change (%)" error={errors.interest_rate_change?.message}>
                  <Input type="number" step="0.1" {...register("interest_rate_change")} />
                </Field>
              </div>

              <div className="flex gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analyzing...
                    </>
                  ) : (
                    "Run Stress Test"
                  )}
                </Button>
                <Button type="button" variant="outline" onClick={handleReset}>
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Loading Skeleton */}
        {loading && <ResultSkeleton />}

        {/* Results */}
        <AnimatePresence>
          {result && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard
                  title="Base DSCR"
                  value={result.base_dscr}
                  trend={result.base_rating}
                  direction="flat"
                  accent="blue"
                />
                <KpiCard
                  title="Stress DSCR"
                  value={result.stress_dscr}
                  trend={result.stress_rating}
                  direction={result.stress_dscr < result.base_dscr ? "down" : "up"}
                  accent={result.stress_dscr < 1.2 ? "red" : "emerald"}
                />
                <KpiCard
                  title="Risk Score"
                  value={result.risk_score}
                  trend={`${result.risk_score}/100`}
                  direction={result.risk_score > 50 ? "up" : "down"}
                  accent={result.risk_score > 50 ? "red" : "amber"}
                />
                <KpiCard
                  title="Expected Loss"
                  value={`$${(result.expected_loss / 1000).toFixed(0)}K`}
                  trend="Annual"
                  direction={result.expected_loss > 0 ? "down" : "flat"}
                  accent="red"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <KpiCard
                  title="Traffic Impact"
                  value={`$${(result.traffic_impact / 1000000).toFixed(1)}M`}
                  trend="Revenue at risk"
                  direction="down"
                  accent="amber"
                />
                <KpiCard
                  title="Rating Migration"
                  value={`${result.base_rating} → ${result.stress_rating}`}
                  trend={result.base_rating === result.stress_rating ? "Stable" : "Downgrade"}
                  direction={result.base_rating === result.stress_rating ? "flat" : "down"}
                  accent={result.base_rating === result.stress_rating ? "emerald" : "red"}
                />
              </div>

              {/* Charts */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* DSCR Comparison */}
                <Card>
                  <CardHeader><CardTitle>DSCR Comparison</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[
                          { name: "Base", value: result.base_dscr },
                          { name: "Stressed", value: result.stress_dscr },
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                          <XAxis dataKey="name" stroke="#a1a1aa" />
                          <YAxis stroke="#a1a1aa" />
                          <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: "12px" }} />
                          <Bar dataKey="value" radius={[8, 8, 0, 0]} animationDuration={800}>
                            <Cell fill="#3b82f6" />
                            <Cell fill={result.stress_dscr < 1.2 ? "#ef4444" : "#10b981"} />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Revenue Before vs After */}
                <Card>
                  <CardHeader><CardTitle>Revenue: Base vs Stressed</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[
                          { name: "Revenue", base: result.base_revenue / 1e6, stressed: result.stressed_revenue / 1e6 },
                          { name: "Costs", base: result.base_cost / 1e6, stressed: result.stressed_cost / 1e6 },
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                          <XAxis dataKey="name" stroke="#a1a1aa" />
                          <YAxis stroke="#a1a1aa" unit="M" />
                          <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: "12px" }} formatter={(v) => `$${Number(v).toFixed(1)}M`} />
                          <Bar dataKey="base" fill="#3b82f6" name="Base" radius={[8, 8, 0, 0]} animationDuration={800} />
                          <Bar dataKey="stressed" fill="#f59e0b" name="Stressed" radius={[8, 8, 0, 0]} animationDuration={800} />
                          <Legend wrapperStyle={{ color: "#a1a1aa" }} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Risk Score Gauge */}
                <Card>
                  <CardHeader><CardTitle>Risk Score Gauge</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart
                          cx="50%"
                          cy="50%"
                          innerRadius="60%"
                          outerRadius="90%"
                          startAngle={180}
                          endAngle={0}
                          data={[{ name: "Risk", value: result.risk_score, fill: result.risk_score > 60 ? "#ef4444" : result.risk_score > 30 ? "#f59e0b" : "#10b981" }]}
                        >
                          <RadialBar dataKey="value" cornerRadius={10} background={{ fill: "#27272a" }} animationDuration={1000} />
                          <text x="50%" y="55%" textAnchor="middle" fill="#fff" fontSize={28} fontWeight="bold">
                            {result.risk_score}
                          </text>
                          <text x="50%" y="65%" textAnchor="middle" fill="#a1a1aa" fontSize={12}>
                            / 100
                          </text>
                        </RadialBarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Scenario Impact */}
                <Card>
                  <CardHeader><CardTitle>Scenario Impact Breakdown</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          layout="vertical"
                          data={[
                            { name: "Expected Loss", value: result.expected_loss / 1e3 },
                            { name: "Traffic Impact", value: result.traffic_impact / 1e3 },
                            { name: "DSCR Drop", value: Math.max(0, (result.base_dscr - result.stress_dscr) * 1000) },
                          ]}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                          <XAxis type="number" stroke="#a1a1aa" />
                          <YAxis type="category" dataKey="name" stroke="#a1a1aa" width={100} />
                          <Tooltip contentStyle={{ background: "#18181b", border: "1px solid #3f3f46", borderRadius: "12px" }} />
                          <Bar dataKey="value" fill="#8b5cf6" radius={[0, 8, 8, 0]} animationDuration={800} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Recommendation Panel */}
              <Card className="border-blue-500/20 bg-gradient-to-br from-blue-500/5 to-transparent">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {result.risk_score > 50 ? (
                      <AlertTriangle className="h-5 w-5 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    )}
                    Executive Assessment
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
                    <p className="text-sm font-medium text-zinc-300">{result.recommendation.assessment}</p>
                    <p className="mt-2 text-sm text-zinc-400">{result.recommendation.summary}</p>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        Primary Risk Factors
                      </h4>
                      <ul className="space-y-1">
                        {result.recommendation.risk_factors.map((f, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-zinc-300">
                            <TrendingDown className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-400" />
                            {f}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                        Suggested Actions
                      </h4>
                      <ul className="space-y-1">
                        {result.recommendation.actions.map((a, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-zinc-300">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            {a}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardShell>
  );
}

// --- Field Component ---
function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-zinc-400">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

// --- Skeleton ---
function ResultSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-[24px] border border-zinc-800 bg-zinc-900" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="h-72 animate-pulse rounded-[24px] border border-zinc-800 bg-zinc-900" />
        ))}
      </div>
    </div>
  );
}
