"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RevenuePoint } from "@/lib/dashboard-data";

type Props = {
  data: RevenuePoint[];
};

const formatCompact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export default function RevenueProjectionChart({ data }: Props) {
  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Revenue Projection</CardTitle>
        <CardDescription>Projected vs baseline revenue across the next operating periods.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="projectedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.55} />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="baselineFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#10B981" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis dataKey="period" axisLine={false} tickLine={false} tick={{ fill: "#a1a1aa", fontSize: 12 }} />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#a1a1aa", fontSize: 12 }}
                tickFormatter={(value) => formatCompact.format(Number(value) || 0)}
              />
              <Tooltip
                contentStyle={{
                  background: "rgba(9, 9, 11, 0.96)",
                  border: "1px solid rgba(63, 63, 70, 1)",
                  borderRadius: "16px",
                }}
                formatter={(value: unknown, name: unknown) => {
                  const numValue = Number(value) || 0;
                  const label = name === 'projected' ? 'Projected' : 'Baseline';
                  return [`$${numValue.toFixed(1)}M`, label];
                }}
              />
              <Area
                type="monotone"
                dataKey="baseline"
                stroke="#10B981"
                fill="url(#baselineFill)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="projected"
                stroke="#3B82F6"
                fill="url(#projectedFill)"
                strokeWidth={3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
