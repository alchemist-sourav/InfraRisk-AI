"use client";

import { useEffect, useState } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from "recharts";
import { TrendingUp } from "lucide-react";
import { toast } from "sonner";

import DashboardShell from "@/components/DashboardShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";

interface TrendData {
  dscr_over_time: { date: string; value: number }[];
  risk_over_time: { date: string; value: number }[];
  revenue_trend: { date: string; value: number }[];
  scenario_frequency: { name: string; count: number }[];
  rating_distribution: { rating: string; count: number }[];
  expected_loss_distribution: { project: string; value: number }[];
}

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899"];
const tooltipStyle = { background: "#18181b", border: "1px solid #3f3f46", borderRadius: "12px" };

export default function TrendsPage() {
  const [data, setData] = useState<TrendData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<TrendData>("/analytics/trends")
      .then((res) => setData(res.data))
      .catch(() => toast.error("Failed to load trends"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardShell title="Trend Analytics" subtitle="Historical performance analysis">
        <div className="grid gap-6 lg:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-72 animate-pulse rounded-[24px] border border-zinc-800 bg-zinc-900" />
          ))}
        </div>
      </DashboardShell>
    );
  }

  if (!data || !data.dscr_over_time.length) {
    return (
      <DashboardShell title="Trend Analytics" subtitle="Historical performance analysis">
        <div className="rounded-[24px] border border-zinc-800 bg-zinc-900 p-12 text-center text-zinc-500">
          <TrendingUp className="mx-auto mb-3 h-10 w-10" />
          <p>No trend data available. Run stress tests to generate analytics.</p>
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell title="Trend Analytics" subtitle="Historical performance analysis">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* DSCR Over Time */}
        <Card>
          <CardHeader><CardTitle>DSCR Over Time</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.dscr_over_time}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" stroke="#a1a1aa" tickFormatter={(v) => new Date(v).toLocaleDateString()} />
                  <YAxis stroke="#a1a1aa" />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(v) => new Date(v).toLocaleString()} />
                  <Area type="monotone" dataKey="value" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.1} animationDuration={800} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Risk Score Over Time */}
        <Card>
          <CardHeader><CardTitle>Risk Score Over Time</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.risk_over_time}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" stroke="#a1a1aa" tickFormatter={(v) => new Date(v).toLocaleDateString()} />
                  <YAxis stroke="#a1a1aa" domain={[0, 100]} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(v) => new Date(v).toLocaleString()} />
                  <Area type="monotone" dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.1} animationDuration={800} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Revenue Trend */}
        <Card>
          <CardHeader><CardTitle>Portfolio Revenue Trend</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.revenue_trend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="date" stroke="#a1a1aa" tickFormatter={(v) => new Date(v).toLocaleDateString()} />
                  <YAxis stroke="#a1a1aa" tickFormatter={(v) => `$${(v / 1e6).toFixed(0)}M`} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `$${(Number(v) / 1e6).toFixed(1)}M`} />
                  <Area type="monotone" dataKey="value" stroke="#10b981" fill="#10b981" fillOpacity={0.1} animationDuration={800} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Scenario Frequency */}
        <Card>
          <CardHeader><CardTitle>Scenario Frequency</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.scenario_frequency}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis dataKey="name" stroke="#a1a1aa" angle={-20} textAnchor="end" height={50} />
                  <YAxis stroke="#a1a1aa" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#8b5cf6" radius={[8, 8, 0, 0]} animationDuration={800} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Credit Rating Distribution */}
        <Card>
          <CardHeader><CardTitle>Credit Rating Distribution</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.rating_distribution} dataKey="count" nameKey="rating" cx="50%" cy="50%" outerRadius={80} label animationDuration={800}>
                    {data.rating_distribution.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ color: "#a1a1aa" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Expected Loss Distribution */}
        <Card>
          <CardHeader><CardTitle>Expected Loss by Project</CardTitle></CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.expected_loss_distribution} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                  <XAxis type="number" stroke="#a1a1aa" tickFormatter={(v) => `$${(v / 1e3).toFixed(0)}K`} />
                  <YAxis type="category" dataKey="project" stroke="#a1a1aa" width={120} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => `$${(Number(v) / 1e3).toFixed(0)}K`} />
                  <Bar dataKey="value" fill="#ef4444" radius={[0, 8, 8, 0]} animationDuration={800} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardShell>
  );
}
