"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { ReactNode } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AnalysisInput, AnalysisResult } from "@/lib/dashboard-data";
import { useState } from "react";

const analysisSchema = z.object({
  projectName: z.string().min(2, "Project name is required."),
  annualRevenue: z.coerce.number().positive("Annual revenue must be greater than 0."),
  operatingCost: z.coerce.number().min(0, "Operating cost cannot be negative."),
  annualDebtService: z.coerce.number().positive("Annual debt service must be greater than 0."),
});

type FormValues = z.infer<typeof analysisSchema>;
type FormInput = z.input<typeof analysisSchema>;

type Props = {
  onAnalyze: (input: AnalysisInput) => Promise<AnalysisResult>;
  onSuccess?: (result: AnalysisResult, input: AnalysisInput) => void;
};

const defaultValues: FormInput = {
  projectName: "",
  annualRevenue: "",
  operatingCost: "",
  annualDebtService: "",
};

export default function AnalysisForm({ onAnalyze, onSuccess }: Props) {
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, undefined, FormValues>({
    resolver: zodResolver(analysisSchema),
    defaultValues,
  });

  const submit = async (values: FormValues) => {
    setSubmitError(null);
    try {
      const payload: AnalysisInput = values;
      const result = await onAnalyze(payload);
      onSuccess?.(result, payload);
      toast.success("Project analyzed successfully.", {
        description: `${result.project_name} returned DSCR ${result.dscr.toFixed(2)}.`,
      });
      reset(defaultValues);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Analysis failed. Please try again.";
      toast.error("Analysis failed", {
        description: message,
      });
      setSubmitError(message);
    }
  };

  return (
    <Card className="overflow-hidden" id="analysis">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div>
            <CardTitle>Project Analysis</CardTitle>
            <CardDescription>
              Validate project economics, estimate debt service coverage, and assess underwriting risk.
            </CardDescription>
          </div>
          <div className="hidden rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300 sm:inline-flex">
            <Sparkles className="mr-2 h-3.5 w-3.5" />
            AI-assisted
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Project Name" error={errors.projectName?.message}>
              <Input
                placeholder="Coastal Expressway"
                {...register("projectName")}
              />
            </Field>
            <Field label="Annual Revenue" error={errors.annualRevenue?.message}>
              <Input
                type="number"
                placeholder="48000000"
                {...register("annualRevenue")}
              />
            </Field>
            <Field label="Operating Cost" error={errors.operatingCost?.message}>
              <Input
                type="number"
                placeholder="21000000"
                {...register("operatingCost")}
              />
            </Field>
            <Field
              label="Annual Debt Service"
              error={errors.annualDebtService?.message}
            >
              <Input
                type="number"
                placeholder="9800000"
                {...register("annualDebtService")}
              />
            </Field>
          </div>

          <div className="flex flex-col gap-3 border-t border-zinc-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-zinc-400">
              Client-side Zod validation protects the API from malformed inputs.
            </p>
            <Button type="submit" size="lg" disabled={isSubmitting} className="min-w-[180px]">
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  Analyze Project
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </div>
          {submitError ? (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{submitError}</p>
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-zinc-200">{label}</span>
      <div className="mt-2">{children}</div>
      {error ? (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-2 flex items-center gap-2 text-sm text-rose-300"
        >
          <AlertCircle className="h-4 w-4" />
          {error}
        </motion.p>
      ) : null}
    </label>
  );
}
