"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { History, Search, Trash2, Eye, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";

import DashboardShell from "@/components/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/api";

interface AnalysisItem {
  id: number;
  project_name: string;
  revenue: number;
  base_dscr: number;
  stress_dscr: number;
  credit_rating: string;
  risk_score: number;
  expected_loss: number;
  scenario: string;
  timestamp: string;
}

interface HistoryResponse {
  items: AnalysisItem[];
  total: number;
  page: number;
  pages: number;
}

export default function HistoryPage() {
  const [data, setData] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [rating, setRating] = useState("");
  const [scenario, setScenario] = useState("");
  const [riskLevel, setRiskLevel] = useState("");
  const [sortBy, setSortBy] = useState("timestamp");
  const [page, setPage] = useState(1);
  const [detail, setDetail] = useState<AnalysisItem | null>(null);
  const [trigger, setTrigger] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), sort_by: sortBy, order: "desc" });
    if (search) params.set("search", search);
    if (rating) params.set("rating", rating);
    if (scenario) params.set("scenario", scenario);
    if (riskLevel) params.set("risk_level", riskLevel);
    api.get<HistoryResponse>(`/analysis-history?${params}`)
      .then((res) => { if (!cancelled) { setData(res.data); setLoading(false); } })
      .catch(() => { if (!cancelled) { toast.error("Failed to load history"); setLoading(false); } });
    return () => { cancelled = true; };
  }, [page, search, rating, scenario, riskLevel, sortBy, trigger]);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this analysis?")) return;
    try {
      await api.delete(`/analysis-history/${id}`);
      toast.success("Deleted");
      setTrigger((t) => t + 1);
    } catch {
      toast.error("Delete failed");
    }
  };

  const riskColor = (score: number) =>
    score < 25 ? "text-emerald-400" : score < 50 ? "text-amber-400" : score < 75 ? "text-orange-400" : "text-red-400";

  return (
    <DashboardShell title="Analysis History" subtitle="View and manage past analyses">
      <div className="space-y-6">
        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                <Input
                  placeholder="Search projects..."
                  className="pl-9"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                />
              </div>
              <select
                className="h-11 rounded-2xl border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-white"
                value={rating}
                onChange={(e) => { setRating(e.target.value); setPage(1); }}
              >
                <option value="">All Ratings</option>
                {["AAA", "AA", "A", "BBB", "BB", "B", "CCC"].map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
              <select
                className="h-11 rounded-2xl border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-white"
                value={scenario}
                onChange={(e) => { setScenario(e.target.value); setPage(1); }}
              >
                <option value="">All Scenarios</option>
                {["Base Case", "Mild Stress", "Moderate Stress", "Severe Stress", "Traffic Shock", "Inflation Shock", "Interest Shock", "Combined Crisis", "Custom"].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
              <select
                className="h-11 rounded-2xl border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-white"
                value={riskLevel}
                onChange={(e) => { setRiskLevel(e.target.value); setPage(1); }}
              >
                <option value="">All Risk</option>
                <option value="low">Low (&lt;25)</option>
                <option value="moderate">Moderate (25-50)</option>
                <option value="elevated">Elevated (50-75)</option>
                <option value="high">High (75+)</option>
              </select>
              <select
                className="h-11 rounded-2xl border border-zinc-800 bg-zinc-950/80 px-3 text-sm text-white"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
              >
                <option value="timestamp">Date</option>
                <option value="revenue">Revenue</option>
                <option value="base_dscr">DSCR</option>
                <option value="risk_score">Risk</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-4 w-4 text-blue-400" />
              Analyses ({data?.total ?? 0})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded-xl bg-zinc-800/50" />
                ))}
              </div>
            ) : !data?.items.length ? (
              <div className="py-12 text-center text-zinc-500">
                <History className="mx-auto mb-3 h-10 w-10" />
                <p>No analyses found. Run a stress test to get started.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                      <th className="pb-3 pr-4">Project</th>
                      <th className="pb-3 pr-4">Scenario</th>
                      <th className="pb-3 pr-4">DSCR</th>
                      <th className="pb-3 pr-4">Rating</th>
                      <th className="pb-3 pr-4">Risk</th>
                      <th className="pb-3 pr-4">Date</th>
                      <th className="pb-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map((item) => (
                      <motion.tr
                        key={item.id}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="border-b border-zinc-800/50 hover:bg-white/[0.02]"
                      >
                        <td className="py-3 pr-4 font-medium text-white">{item.project_name}</td>
                        <td className="py-3 pr-4 text-zinc-400">{item.scenario}</td>
                        <td className="py-3 pr-4 text-zinc-300">{item.base_dscr.toFixed(2)}</td>
                        <td className="py-3 pr-4 text-zinc-300">{item.credit_rating}</td>
                        <td className={`py-3 pr-4 font-medium ${riskColor(item.risk_score)}`}>
                          {item.risk_score}
                        </td>
                        <td className="py-3 pr-4 text-zinc-500">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </td>
                        <td className="py-3">
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => setDetail(item)}>
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)}>
                              <Trash2 className="h-3.5 w-3.5 text-red-400" />
                            </Button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {data && data.pages > 1 && (
              <div className="mt-4 flex items-center justify-between">
                <p className="text-xs text-zinc-500">Page {data.page} of {data.pages}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detail Modal */}
        {detail && (
          <Card className="border-blue-500/20">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{detail.project_name} — Details</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setDetail(null)}>
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Revenue" value={`$${(detail.revenue / 1e6).toFixed(1)}M`} />
                <Stat label="Base DSCR" value={detail.base_dscr.toFixed(2)} />
                <Stat label="Stress DSCR" value={detail.stress_dscr.toFixed(2)} />
                <Stat label="Risk Score" value={String(detail.risk_score)} />
                <Stat label="Rating" value={detail.credit_rating} />
                <Stat label="Expected Loss" value={`$${(detail.expected_loss / 1e3).toFixed(0)}K`} />
                <Stat label="Scenario" value={detail.scenario} />
                <Stat label="Date" value={new Date(detail.timestamp).toLocaleString()} />
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 text-lg font-semibold text-white">{value}</p>
    </div>
  );
}
