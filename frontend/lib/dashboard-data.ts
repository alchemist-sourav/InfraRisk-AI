export type AnalysisInput = {
  projectName: string;
  annualRevenue: number;
  operatingCost: number;
  annualDebtService: number;
};

export type AnalysisResult = {
  project_name: string;
  dscr: number;
  credit_rating: string;
  stress_dscr: number;
};

export type ForecastPoint = {
  ds: string;
  yhat: number;
};

export type RevenuePoint = {
  period: string;
  projected: number;
  baseline: number;
};

export type RiskBucket = {
  bucket: string;
  value: number;
};

export type PortfolioRow = {
  id: string;
  project: string;
  revenue: number;
  dscr: number;
  rating: string;
  risk: number;
  status: "Healthy" | "Watch" | "Critical";
};

export const initialKpis = {
  dscr: 1.72,
  creditRating: "A-",
  riskScore: 34,
  stressDscr: 1.24,
};

export const forecastSeries: ForecastPoint[] = [
  { ds: "2026-01-01", yhat: 18400 },
  { ds: "2026-02-01", yhat: 19150 },
  { ds: "2026-03-01", yhat: 19820 },
  { ds: "2026-04-01", yhat: 20410 },
  { ds: "2026-05-01", yhat: 21180 },
  { ds: "2026-06-01", yhat: 22340 },
  { ds: "2026-07-01", yhat: 23140 },
  { ds: "2026-08-01", yhat: 23960 },
  { ds: "2026-09-01", yhat: 24810 },
  { ds: "2026-10-01", yhat: 25620 },
  { ds: "2026-11-01", yhat: 26280 },
  { ds: "2026-12-01", yhat: 27140 },
];

export const revenueProjectionSeries: RevenuePoint[] = [
  { period: "Q1", projected: 14.2, baseline: 13.4 },
  { period: "Q2", projected: 15.6, baseline: 14.1 },
  { period: "Q3", projected: 16.8, baseline: 14.8 },
  { period: "Q4", projected: 18.1, baseline: 15.2 },
  { period: "Q5", projected: 19.3, baseline: 15.8 },
  { period: "Q6", projected: 20.4, baseline: 16.2 },
];

export const riskDistribution: RiskBucket[] = [
  { bucket: "Low", value: 12 },
  { bucket: "Moderate", value: 9 },
  { bucket: "Elevated", value: 6 },
  { bucket: "High", value: 3 },
];

export const portfolioRows: PortfolioRow[] = [
  {
    id: "r1",
    project: "Coastal Expressway",
    revenue: 48_200_000,
    dscr: 1.92,
    rating: "A",
    risk: 24,
    status: "Healthy",
  },
  {
    id: "r2",
    project: "Solar Corridor Phase II",
    revenue: 31_400_000,
    dscr: 1.48,
    rating: "BBB",
    risk: 47,
    status: "Watch",
  },
  {
    id: "r3",
    project: "Airport Cargo Expansion",
    revenue: 26_900_000,
    dscr: 1.19,
    rating: "BB",
    risk: 69,
    status: "Critical",
  },
  {
    id: "r4",
    project: "Metro Rail Systems",
    revenue: 56_700_000,
    dscr: 1.67,
    rating: "A-",
    risk: 31,
    status: "Healthy",
  },
  {
    id: "r5",
    project: "Bridge Rehabilitation",
    revenue: 19_500_000,
    dscr: 1.25,
    rating: "BBB-",
    risk: 58,
    status: "Watch",
  },
  {
    id: "r6",
    project: "Water Utility Network",
    revenue: 42_300_000,
    dscr: 1.81,
    rating: "A",
    risk: 22,
    status: "Healthy",
  },
  {
    id: "r7",
    project: "Industrial Park Access",
    revenue: 28_100_000,
    dscr: 1.09,
    rating: "B+",
    risk: 76,
    status: "Critical",
  },
  {
    id: "r8",
    project: "Wind Farm Transmission",
    revenue: 36_000_000,
    dscr: 1.54,
    rating: "A-",
    risk: 36,
    status: "Healthy",
  },
];
