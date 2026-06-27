"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import DashboardShell from "@/components/DashboardShell";
import {
  forecastSeries,
  revenueProjectionSeries,
  riskDistribution,
  ForecastPoint,
} from "@/lib/dashboard-data";
import { api } from "@/lib/api";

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

export default function ForecastPage() {
  const [data, setData] = useState<ForecastPoint[]>(forecastSeries);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      try {
        setLoading(true);
        const response = await api.get("/forecast");
        if (!mounted) return;
        setData(
          Array.isArray(response.data?.forecast)
            ? response.data.forecast.map((item: ForecastPoint) => ({
                ds: item.ds,
                yhat: Number(item.yhat) || 0,
              }))
            : forecastSeries
        );
      } catch {
        if (mounted) setError("Forecast data could not be loaded from the API.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <DashboardShell
      title="Traffic Forecast"
      subtitle="Forecasting and portfolio signals"
    >
      <div className="grid gap-6">
        <ForecastChart data={data} isLoading={loading} error={error} />
        <div className="grid gap-6 xl:grid-cols-2">
          <RevenueProjectionChart data={revenueProjectionSeries} />
          <RiskDistributionChart data={riskDistribution} />
        </div>
      </div>
    </DashboardShell>
  );
}
