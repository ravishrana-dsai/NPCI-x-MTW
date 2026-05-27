"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--brand)] text-white hover:bg-[var(--brand-light)] focus-visible:ring-[var(--brand)] shadow-[0_6px_24px_-8px_rgba(11,20,55,0.45)]",
        accent:
          "bg-[var(--accent)] text-[#1a1300] hover:brightness-95 focus-visible:ring-[var(--accent)] shadow-[0_6px_24px_-8px_rgba(255,176,32,0.5)]",
        outline:
          "border border-zinc-300 bg-white text-zinc-900 hover:bg-zinc-50 focus-visible:ring-zinc-400",
        ghost:
          "bg-transparent text-zinc-700 hover:bg-zinc-100 focus-visible:ring-zinc-300",
        destructive:
          "bg-[var(--risk-high)] text-white hover:brightness-95 focus-visible:ring-[var(--risk-high)]",
        success:
          "bg-[var(--risk-safe)] text-white hover:brightness-95 focus-visible:ring-[var(--risk-safe)]",
      },
      size: {
        default: "h-11 px-5",
        sm: "h-9 px-3 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "h-10 w-10 rounded-full",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
