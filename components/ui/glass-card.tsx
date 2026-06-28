"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { useSettingsStore } from "@/store/settings-store";
import { cva, type VariantProps } from "class-variance-authority";

const glassCardVariants = cva(
  "relative overflow-hidden rounded-2xl border transition-all duration-200",
  {
    variants: {
      intensity: {
        low: "bg-white/[0.02] dark:bg-black/20 backdrop-blur-md border-white/5 dark:border-white/5",
        medium:
          "bg-white/5 dark:bg-black/40 backdrop-blur-xl border-white/10 dark:border-white/8",
        high: "bg-white/10 dark:bg-black/60 backdrop-blur-2xl border-white/15 dark:border-white/10",
      },
    },
    defaultVariants: {
      intensity: "medium",
    },
  }
);

export interface GlassCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof glassCardVariants> {
  hover?: boolean;
}

export const GlassCard = React.forwardRef<HTMLDivElement, GlassCardProps>(
  ({ className, intensity, hover = false, children, ...props }, ref) => {
    const glassmorphismIntensity = useSettingsStore(
      (state) => state.glassmorphismIntensity
    );

    return (
      <div
        ref={ref}
        className={cn(
          glassCardVariants({ intensity: intensity || glassmorphismIntensity }),
          hover &&
            "hover:bg-white/[0.08] dark:hover:bg-black/50 hover:shadow-lg hover:shadow-black/5 dark:hover:shadow-black/20 hover:-translate-y-0.5",
          className
        )}
        {...props}
      >
        {children}
      </div>
    );
  }
);
GlassCard.displayName = "GlassCard";

export const GlassCardHeader = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={cn("p-4 pb-2", className)}>{children}</div>
);

export const GlassCardContent = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => <div className={cn("p-4", className)}>{children}</div>;

export const GlassCardFooter = ({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={cn("p-4 pt-2", className)}>{children}</div>
);
