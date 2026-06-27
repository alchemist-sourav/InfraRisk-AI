"use client";

import { useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import AnalysisForm from "@/components/AnalysisForm";
import KpiCard from "@/components/KpiCard";
import { api } from "@/lib/api";
import { AnalysisInput, AnalysisResult } from "@/lib/dashboard-data";

type AnalysisState = AnalysisResult & {
  projectName: string;
  riskScore: number;
};

function buildRiskScore(dscr: number, stressDscr: number) {
  return Math.min(96, Math.max(8, Math.round(100 - dscr * 32 - stressDscr * 8)));
}

export default function AnalysisPage() {
  const [result, setResult] = useState<AnalysisState | null>(null);

  const onAnalyze = async (input: AnalysisInput) => {
    const response = await api.post("/analyze", {
      project_name: input.projectName,
      annual_revenue: input.annualRevenue,
      operating_cost: input.operatingCost,
      annual_debt_service: input.annualDebtService,
    });
    return response.data as AnalysisResult;
  };

  const onSuccess = (analysis: AnalysisResult, input: AnalysisInput) => {
    setResult({
      ...analysis,
      projectName: input.projectName,
      riskScore: buildRiskScore(analysis.dscr, analysis.stress_dscr),
    });
  };

  return (
    <DashboardShell
      title="Project Analysis"
      subtitle="Underwrite a single infrastructure asset"
    >
      <div className="space-y-6">
        <AnalysisForm onAnalyze={onAnalyze} onSuccess={onSuccess} />
        {result ? (
          <section className="grid gap-4 md:grid-cols-4">
            <KpiCard title="DSCR" value={result.dscr.toFixed(2)} trend="Latest" direction="up" />
            <KpiCard title="Credit Rating" value={result.credit_rating} trend="Updated" direction="flat" accent="emerald" />
            <KpiCard title="Risk Score" value={result.riskScore} trend="Underwritten" direction={result.riskScore > 55 ? "down" : "up"} accent="amber" />
            <KpiCard title="Stress DSCR" value={result.stress_dscr.toFixed(2)} trend="Stress case" direction={result.stress_dscr >= 1.2 ? "up" : "down"} accent="red" />
          </section>
        ) : null}
      </div>
    </DashboardShell>
  );
}
