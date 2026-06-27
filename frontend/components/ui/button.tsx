"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "secondary" | "ghost" | "outline";
  size?: "sm" | "default" | "lg";
};

const variants: Record<NonNullable<ButtonProps["variant"]>, string> = {
  default:
    "bg-blue-500 text-white shadow-[0_12px_30px_-16px_rgba(59,130,246,0.8)] hover:bg-blue-400",
  secondary:
    "bg-white/5 text-zinc-100 hover:bg-white/10 border border-white/10",
  ghost: "bg-transparent text-zinc-200 hover:bg-white/5",
  outline:
    "border border-white/10 bg-transparent text-zinc-100 hover:bg-white/5",
};

const sizes: Record<NonNullable<ButtonProps["size"]>, string> = {
  sm: "h-9 px-3 text-sm",
  default: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
};

export function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-2xl font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  );
}
