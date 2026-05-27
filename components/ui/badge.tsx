import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
  {
    variants: {
      variant: {
        default: "bg-zinc-100 text-zinc-800",
        brand: "bg-[var(--brand)]/10 text-[var(--brand)]",
        safe: "bg-[var(--risk-safe)]/12 text-[var(--risk-safe)]",
        caution: "bg-[var(--risk-caution)]/15 text-[var(--risk-caution)]",
        high: "bg-[var(--risk-high)]/12 text-[var(--risk-high)]",
        outline: "border border-zinc-300 bg-transparent text-zinc-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}
