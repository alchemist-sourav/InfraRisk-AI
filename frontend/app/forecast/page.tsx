"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import DashboardShell from "@/components/DashboardShell";
import {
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
  const [data, setData] = useState<ForecastPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    async function loadForecast() {
      setLoading(true);
      setError(null);

      try {
        const response = await api.get("/forecast");

        if (!mounted) return;

        const payload = response.data;

        // Validate response format
        if (!payload || !Array.isArray(payload.forecast)) {
          throw new Error(
            `Unexpected response format: expected { forecast: [...] }, got: ${JSON.stringify(payload).slice(0, 200)}`
          );
        }

        if (payload.forecast.length === 0) {
          throw new Error("Backend returned empty forecast array. Model may not be trained.");
        }

        // Validate first item has required fields
        const firstItem = payload.forecast[0];
        if (!firstItem.ds || firstItem.yhat == null) {
          throw new Error(
            `Invalid forecast item format: expected { ds, yhat }, got: ${JSON.stringify(firstItem)}`
          );
        }

        const points: ForecastPoint[] = payload.forecast.map(
          (item: { ds: string; yhat: number }) => ({
            ds: item.ds,
            yhat: Number(item.yhat),
          })
        );

        setData(points);
      } catch (err: unknown) {
        if (!mounted) return;

        let message: string;

        if (err && typeof err === "object" && "response" in err) {
          // Axios error with response from backend
          const axiosErr = err as { response: { status: number; data?: { detail?: string } }; message: string };
          const status = axiosErr.response.status;
          const detail = axiosErr.response.data?.detail || axiosErr.message;
          message = `HTTP ${status}: ${detail}`;
        } else if (err && typeof err === "object" && "code" in err) {
          // Axios network/timeout error
          const axiosErr = err as { code: string; message: string };
          if (axiosErr.code === "ERR_NETWORK" || axiosErr.code === "ECONNREFUSED") {
            message = "Cannot reach backend server. Ensure the API is running on http://localhost:8000";
          } else if (axiosErr.code === "ECONNABORTED") {
            message = "Request timed out. Backend took too long to respond.";
          } else {
            message = axiosErr.message;
          }
        } else if (err instanceof Error) {
          message = err.message;
        } else {
          message = "Unknown error loading forecast data.";
        }

        console.error("[Forecast] Error:", message, err);
        setError(message);
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadForecast();

    return () => {
      mounted = false;
    };
  }, []);

  return (
    <DashboardShell
      title="Traffic Forecast"
      subtitle="Prophet model 30-day traffic predictions"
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
