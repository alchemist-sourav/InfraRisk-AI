"use client";

import { useCallback, useEffect, useState } from "react";
import { GitCompare } from "lucide-react";
import { toast } from "sonner";

import DashboardShell from "@/components/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

interface AnalysisItem {
  id: number;
  project_name: string;
  revenue: number;
  base_dscr: number;
  stress_dscr: number;
  credit_rating: string;
  stress_rating: string;
  risk_score: number;
  expected_loss: number;
  scenario: string;
  recommendation: { assessment: string };
}

export default function ComparePage() {
  const [available, setAvailable] = useState<AnalysisItem[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [results, setResults] = useState<AnalysisItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get("/analysis-history?limit=50&sort_by=timestamp&order=desc")
      .then((res) => setAvailable(res.data.items || []))
      .catch(() => toast.error("Failed to load analyses"));
  }, []);

  const toggle = (id: number) => {
    setSelected((prev) => prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]);
  };

  const compare = useCallback(async () => {
    if (selected.length < 2) { toast.error("Select at least 2 analyses"); return; }
    setLoading(true);
    try {
      const res = await api.get(`/analysis-compare?ids=${selected.join(",")}`);
      setResults(res.data.analyses);
    } catch {
      toast.error("Comparison failed");
    } finally {
      setLoading(false);
    }
  }, [selected]);

  return (
    <DashboardShell title="Comparison" subtitle="Compare multiple analyses side-by-side">
      <div className="space-y-6">
        {/* Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-blue-400" />
              Select Analyses to Compare
            </CardTitle>
          </CardHeader>
          <CardContent>
            {!available.length ? (
              <p className="text-zinc-500">No analyses available. Run stress tests first.</p>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {available.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => toggle(a.id)}
                      className={`rounded-xl border px-3 py-2 text-xs transition ${
                        selected.includes(a.id)
                          ? "border-blue-500/40 bg-blue-500/10 text-blue-300"
                          : "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
                      }`}
                    >
                      {a.project_name} ({a.scenario})
                    </button>
                  ))}
                </div>
                <Button onClick={compare} disabled={selected.length < 2 || loading}>
                  {loading ? "Comparing..." : `Compare (${selected.length})`}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Comparison Table */}
        {results && (
          <Card>
            <CardHeader><CardTitle>Comparison Results</CardTitle></CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-left text-xs uppercase tracking-wider text-zinc-500">
                    <th className="pb-3 pr-4">Metric</th>
                    {results.map((r) => (
                      <th key={r.id} className="pb-3 pr-4">{r.project_name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <Row label="Revenue" values={results.map((r) => r.revenue)} format={(v) => `$${(v / 1e6).toFixed(1)}M`} higher />
                  <Row label="Base DSCR" values={results.map((r) => r.base_dscr)} format={(v) => v.toFixed(2)} higher />
                  <Row label="Stress DSCR" values={results.map((r) => r.stress_dscr)} format={(v) => v.toFixed(2)} higher />
                  <Row label="Rating" values={results.map((r) => r.credit_rating)} />
                  <Row label="Risk Score" values={results.map((r) => r.risk_score)} format={(v) => String(v)} higher={false} />
                  <Row label="Expected Loss" values={results.map((r) => r.expected_loss)} format={(v) => `$${(v / 1e3).toFixed(0)}K`} higher={false} />
                  <Row label="Scenario" values={results.map((r) => r.scenario)} />
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
}

function Row({ label, values, format, higher }: { label: string; values: (number | string)[]; format?: (v: number) => string; higher?: boolean }) {
  const isNumeric = typeof values[0] === "number";
  const numVals = values as number[];
  const bestVal = isNumeric ? (higher ? Math.max(...numVals) : Math.min(...numVals)) : null;

  return (
    <tr className="border-b border-zinc-800/50">
      <td className="py-2.5 pr-4 font-medium text-zinc-400">{label}</td>
      {values.map((v, i) => (
        <td key={i} className={`py-2.5 pr-4 ${isNumeric && bestVal !== null && v === bestVal ? "font-semibold text-emerald-400" : "text-zinc-300"}`}>
          {isNumeric && format ? format(v as number) : String(v)}
        </td>
      ))}
    </tr>
  );
}
