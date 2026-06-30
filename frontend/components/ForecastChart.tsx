"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ForecastPoint } from "@/lib/dashboard-data";

type Props = {
  data?: ForecastPoint[];
  isLoading?: boolean;
  error?: string | null;
};

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const shortDate = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : shortDate.format(date);
}

function formatValue(value: number) {
  return compact.format(value);
}

export default function ForecastChart({
  data = [],
  isLoading = false,
  error = null,
}: Props) {
  const chartData = data
    .filter((entry) => entry && entry.ds && entry.yhat != null)
    .map((entry) => ({
      ds: entry.ds,
      label: formatDate(entry.ds),
      value: Number(entry.yhat),
    }));

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Traffic Forecast</CardTitle>
        <CardDescription>
          {chartData.length > 0
            ? `${chartData.length}-day Prophet model traffic forecast.`
            : "30-day traffic forecast from trained Prophet model."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex h-[320px] items-center justify-center animate-pulse rounded-2xl border border-zinc-800 bg-white/[0.03]">
            <span className="text-sm text-zinc-500">Loading forecast from Prophet model...</span>
          </div>
        ) : error ? (
          <div className="flex h-[320px] flex-col items-center justify-center gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/5 px-6 text-center">
            <svg className="h-8 w-8 text-rose-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <span className="text-sm font-medium text-rose-200">Forecast Error</span>
            <span className="max-w-md text-xs text-rose-300/80">{error}</span>
          </div>
        ) : chartData.length === 0 ? (
          <div className="flex h-[320px] items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-white/[0.02] px-6 text-center text-sm text-zinc-400">
            No forecast data available. Ensure the Prophet model is trained and the backend is running.
          </div>
        ) : (
          <div className="h-[320px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="forecastStroke" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity={1} />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.18} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#a1a1aa", fontSize: 12 }}
                  tickFormatter={formatValue}
                  width={48}
                />
                <Tooltip
                  contentStyle={{
                    background: "rgba(9, 9, 11, 0.96)",
                    border: "1px solid rgba(63, 63, 70, 1)",
                    borderRadius: "16px",
                  }}
                  labelStyle={{ color: "#e4e4e7", fontWeight: 600 }}
                  formatter={(value: unknown) => [formatValue(Number(value) || 0), "Traffic Volume"]}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="url(#forecastStroke)"
                  strokeWidth={3}
                  dot={false}
                  activeDot={{ r: 5, fill: "#3B82F6", stroke: "#09090B", strokeWidth: 2 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
