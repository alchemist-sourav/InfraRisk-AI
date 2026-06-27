"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, RadialBarChart, RadialBar, Cell,
} from "recharts";
import { Brain, Loader2, RotateCcw, Sparkles, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

import DashboardShell from "@/components/DashboardShell";
import KpiCard from "@/components/KpiCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

// --- Types ---
interface PredictionResult {
  default_probability: number;
  expected_loss: number;
  risk_category: string;
  confidence: number;
  model_version: string;
  prediction_timestamp: string;
  positive_contributors: { feature: string; impact: number; value: number }[];
  negative_contributors: { feature: string; impact: number; value: number }[];
  explanation: string;
  recommended_actions: string[];
  feature_importance: { feature: string; impact: number }[];
}

// --- Schema ---
const schema = z.object({
  revenue: z.coerce.number().positive("Required"),
  operating_cost: z.coerce.number().min(0),
  debt_service: z.coerce.number().positive("Required"),
  traffic_forecast: z.coerce.number().positive("Required"),
  gdp_growth: z.coerce.number().min(-20).max(30),
  inflation: z.coerce.number().min(0).max(100),
  lending_rate: z.coerce.number().min(0).max(100),
  external_debt_gni: z.coerce.number().min(0).max(200),
});

type FormData = {
  revenue: number;
  operating_cost: number;
  debt_service: number;
  traffic_forecast: number;
  gdp_growth: number;
  inflation: number;
  lending_rate: number;
  external_debt_gni: number;
};

const tooltipStyle = { background: "#18181b", border: "1px solid #3f3f46", borderRadius: "12px" };

export default function AIRiskPage() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [prevResult, setPrevResult] = useState<PredictionResult | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(schema) as any,
    defaultValues: {
      revenue: 50000000,
      operating_cost: 20000000,
      debt_service: 15000000,
      traffic_forecast: 25000,
      gdp_growth: 3.5,
      inflation: 5.0,
      lending_rate: 10.0,
      external_debt_gni: 40.0,
    },
  });

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    if (result) setPrevResult(result);
    try {
      const res = await api.post<PredictionResult>("/predict-risk", data);
      setResult(res.data);
      toast.success("Prediction complete");
    } catch {
      toast.error("Prediction failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardShell title="AI Risk Intelligence" subtitle="ML-powered default probability prediction">
      <div className="space-y-8">
        {/* Input Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-purple-400" />
              Risk Prediction Input
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Revenue ($)" error={errors.revenue?.message}>
                  <Input type="number" {...register("revenue")} />
                </Field>
                <Field label="Operating Cost ($)" error={errors.operating_cost?.message}>
                  <Input type="number" {...register("operating_cost")} />
                </Field>
                <Field label="Debt Service ($)" error={errors.debt_service?.message}>
                  <Input type="number" {...register("debt_service")} />
                </Field>
                <Field label="Traffic Forecast" error={errors.traffic_forecast?.message}>
                  <Input type="number" {...register("traffic_forecast")} />
                </Field>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="GDP Growth (%)" error={errors.gdp_growth?.message}>
                  <Input type="number" step="0.1" {...register("gdp_growth")} />
                </Field>
                <Field label="Inflation (%)" error={errors.inflation?.message}>
                  <Input type="number" step="0.1" {...register("inflation")} />
                </Field>
                <Field label="Lending Rate (%)" error={errors.lending_rate?.message}>
                  <Input type="number" step="0.1" {...register("lending_rate")} />
                </Field>
                <Field label="External Debt/GNI (%)" error={errors.external_debt_gni?.message}>
                  <Input type="number" step="0.1" {...register("external_debt_gni")} />
                </Field>
              </div>
              <div className="flex gap-3">
                <Button type="submit" disabled={loading}>
                  {loading ? <><Loader2 className="h-4 w-4 animate-spin" />Predicting...</> : <><Sparkles className="h-4 w-4" />Predict Risk</>}
                </Button>
                <Button type="button" variant="outline" onClick={() => { reset(); setResult(null); setPrevResult(null); }}>
                  <RotateCcw className="h-4 w-4" /> Reset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {loading && <Skeleton />}

        {/* Results */}
        <AnimatePresence>
          {result && !loading && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-8">
              {/* KPI Cards */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <KpiCard
                  title="Default Probability"
                  value={`${(result.default_probability * 100).toFixed(2)}%`}
                  trend={result.risk_category}
                  direction={result.default_probability > 0.3 ? "down" : "up"}
                  accent={result.default_probability < 0.1 ? "emerald" : result.default_probability < 0.3 ? "amber" : "red"}
                />
                <KpiCard
                  title="Expected Loss"
                  value={`$${(result.expected_loss / 1e3).toFixed(0)}K`}
                  trend="Annual"
                  direction="down"
                  accent="red"
                />
                <KpiCard
                  title="Confidence"
                  value={`${(result.confidence * 100).toFixed(0)}%`}
                  trend="Model certainty"
                  direction="up"
                  accent="blue"
                />
                <KpiCard
                  title="Model Version"
                  value={result.model_version}
                  trend="CatBoost"
                  direction="flat"
                  accent="blue"
                />
              </div>

              {/* Scenario Comparison */}
              {prevResult && (
                <Card className="border-amber-500/20">
                  <CardHeader><CardTitle>Scenario Comparison (Before → After)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="grid gap-4 sm:grid-cols-3">
                      <CompareMetric label="Default Prob" before={`${(prevResult.default_probability * 100).toFixed(2)}%`} after={`${(result.default_probability * 100).toFixed(2)}%`} better={result.default_probability < prevResult.default_probability} />
                      <CompareMetric label="Expected Loss" before={`$${(prevResult.expected_loss / 1e3).toFixed(0)}K`} after={`$${(result.expected_loss / 1e3).toFixed(0)}K`} better={result.expected_loss < prevResult.expected_loss} />
                      <CompareMetric label="Risk Category" before={prevResult.risk_category} after={result.risk_category} better={result.default_probability < prevResult.default_probability} />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Charts */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Risk Gauge */}
                <Card>
                  <CardHeader><CardTitle>Default Probability Gauge</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadialBarChart cx="50%" cy="50%" innerRadius="60%" outerRadius="90%" startAngle={180} endAngle={0} data={[{ value: result.default_probability * 100, fill: result.default_probability > 0.5 ? "#ef4444" : result.default_probability > 0.2 ? "#f59e0b" : "#10b981" }]}>
                          <RadialBar dataKey="value" cornerRadius={10} background={{ fill: "#27272a" }} animationDuration={1000} />
                          <text x="50%" y="55%" textAnchor="middle" fill="#fff" fontSize={28} fontWeight="bold">{(result.default_probability * 100).toFixed(1)}%</text>
                          <text x="50%" y="65%" textAnchor="middle" fill="#a1a1aa" fontSize={12}>{result.risk_category}</text>
                        </RadialBarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                {/* Feature Importance */}
                <Card>
                  <CardHeader><CardTitle>Feature Importance (SHAP)</CardTitle></CardHeader>
                  <CardContent>
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={result.feature_importance.slice(0, 8)} layout="vertical">
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                          <XAxis type="number" stroke="#a1a1aa" />
                          <YAxis type="category" dataKey="feature" stroke="#a1a1aa" width={110} />
                          <Tooltip contentStyle={tooltipStyle} />
                          <Bar dataKey="impact" radius={[0, 8, 8, 0]} animationDuration={800}>
                            {result.feature_importance.slice(0, 8).map((_, i) => (
                              <Cell key={i} fill={["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#ec4899", "#6366f1", "#14b8a6"][i % 8]} />
                            ))}
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Explanation & Actions */}
              <Card className="border-purple-500/20 bg-gradient-to-br from-purple-500/5 to-transparent">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {result.default_probability > 0.3 ? <AlertTriangle className="h-5 w-5 text-amber-400" /> : <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
                    AI Explanation & Recommendations
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-4">
                    <p className="text-sm text-zinc-300">{result.explanation}</p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Risk Drivers (Positive SHAP)</h4>
                      <ul className="space-y-1">
                        {result.positive_contributors.slice(0, 5).map((c, i) => (
                          <li key={i} className="flex justify-between text-sm text-zinc-300">
                            <span>{c.feature}</span>
                            <span className="text-red-400">+{c.impact.toFixed(4)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Protective Factors (Negative SHAP)</h4>
                      <ul className="space-y-1">
                        {result.negative_contributors.slice(0, 5).map((c, i) => (
                          <li key={i} className="flex justify-between text-sm text-zinc-300">
                            <span>{c.feature}</span>
                            <span className="text-emerald-400">{c.impact.toFixed(4)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div>
                    <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">Recommended Actions</h4>
                    <ul className="space-y-1">
                      {result.recommended_actions.map((a, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-zinc-300">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-400" />
                          {a}
                        </li>
                      ))}
                    </ul>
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

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-zinc-400">{label}</label>
      {children}
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-32 animate-pulse rounded-[24px] border border-zinc-800 bg-zinc-900" />
      ))}
    </div>
  );
}

function CompareMetric({ label, before, after, better }: { label: string; before: string; after: string; better: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
      <p className="text-xs text-zinc-500">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <span className="text-sm text-zinc-400">{before}</span>
        <span className="text-zinc-600">→</span>
        <span className={`text-sm font-medium ${better ? "text-emerald-400" : "text-red-400"}`}>{after}</span>
      </div>
    </div>
  );
}
