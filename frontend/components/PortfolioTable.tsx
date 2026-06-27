"use client";

import { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Filter,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PortfolioRow } from "@/lib/dashboard-data";
import { cn } from "@/lib/utils";

type SortKey = "project" | "revenue" | "dscr" | "rating" | "risk" | "status";

type Props = {
  rows: PortfolioRow[];
};

const pageSize = 5;
const columnLabels: Record<SortKey, string> = {
  project: "Project",
  revenue: "Revenue",
  dscr: "DSCR",
  rating: "Rating",
  risk: "Risk",
  status: "Status",
};

export default function PortfolioTable({ rows }: Props) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("risk");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    const nextRows = rows.filter((row) => {
      if (!search) return true;
      return (
        row.project.toLowerCase().includes(search) ||
        row.rating.toLowerCase().includes(search) ||
        row.status.toLowerCase().includes(search)
      );
    });

    nextRows.sort((a, b) => {
      const aValue = a[sortKey];
      const bValue = b[sortKey];
      const direction = sortDirection === "asc" ? 1 : -1;
      if (typeof aValue === "number" && typeof bValue === "number") {
        return (aValue - bValue) * direction;
      }
      return String(aValue).localeCompare(String(bValue)) * direction;
    });

    return nextRows;
  }, [query, rows, sortDirection, sortKey]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const toggleSort = (key: SortKey) => {
    setPage(1);
    if (sortKey === key) {
      setSortDirection((value) => (value === "asc" ? "desc" : "asc"));
      return;
    }
    setSortKey(key);
    setSortDirection(key === "risk" || key === "revenue" ? "desc" : "asc");
  };

  return (
    <Card className="overflow-hidden" id="portfolio">
      <CardHeader>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <CardTitle>Portfolio</CardTitle>
            <CardDescription>Search, sort, and page through project risk exposure.</CardDescription>
          </div>
          <div className="flex gap-3">
            <div className="relative min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
              <Input
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setPage(1);
                }}
                placeholder="Search projects..."
                className="h-10 pl-9"
              />
            </div>
            <Button variant="secondary" size="sm" className="hidden sm:inline-flex">
              <Filter className="h-4 w-4" />
              Filter
            </Button>
            <Button variant="secondary" size="sm" className="hidden sm:inline-flex">
              <SlidersHorizontal className="h-4 w-4" />
              Sort
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-y-3">
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-[0.24em] text-zinc-500">
              {(["project", "revenue", "dscr", "rating", "risk", "status"] as const).map((key) => (
                <th key={key} className="px-4 py-2">
                  <button
                    type="button"
                    onClick={() => toggleSort(key)}
                    className="inline-flex items-center gap-2 font-semibold text-zinc-500 transition hover:text-white"
                  >
                    {columnLabels[key]}
                    {sortKey === key ? (
                      sortDirection === "asc" ? (
                        <ArrowUp className="h-3.5 w-3.5" />
                      ) : (
                        <ArrowDown className="h-3.5 w-3.5" />
                      )
                    ) : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentRows.map((row) => (
              <tr
                key={row.id}
                className="rounded-2xl border border-zinc-800 bg-white/[0.03] shadow-[0_10px_24px_-18px_rgba(0,0,0,0.9)]"
              >
                <td className="rounded-l-2xl px-4 py-4 font-medium text-white">{row.project}</td>
                <td className="px-4 py-4 text-zinc-300">
                  ${row.revenue.toLocaleString("en-US")}
                </td>
                <td className="px-4 py-4 text-zinc-300">{row.dscr.toFixed(2)}</td>
                <td className="px-4 py-4 text-zinc-300">{row.rating}</td>
                <td className="px-4 py-4 text-zinc-300">{row.risk}</td>
                <td className="rounded-r-2xl px-4 py-4">
                  <Badge
                    className={cn(
                      row.status === "Healthy"
                        ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300"
                        : row.status === "Watch"
                          ? "border-amber-500/20 bg-amber-500/10 text-amber-300"
                          : "border-rose-500/20 bg-rose-500/10 text-rose-300"
                    )}
                  >
                    {row.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex flex-col gap-3 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-zinc-400">
            Showing {Math.min(filtered.length, (page - 1) * pageSize + 1)}-{Math.min(page * pageSize, filtered.length)} of {filtered.length} projects.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-300">
              Page {page} of {pageCount}
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
              disabled={page === pageCount}
            >
              Next
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
