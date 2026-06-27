"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { RiskBucket } from "@/lib/dashboard-data";

type Props = {
  data: RiskBucket[];
};

export default function RiskDistributionChart({ data }: Props) {
  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle>Risk Distribution</CardTitle>
        <CardDescription>Portfolio exposure across risk buckets and underwriting bands.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[320px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <XAxis dataKey="bucket" axisLine={false} tickLine={false} tick={{ fill: "#a1a1aa", fontSize: 12 }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: "#a1a1aa", fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: "rgba(9, 9, 11, 0.96)",
                  border: "1px solid rgba(63, 63, 70, 1)",
                  borderRadius: "16px",
                }}
              />
              <Bar dataKey="value" radius={[12, 12, 0, 0]} fill="#3B82F6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
