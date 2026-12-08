import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-[#0B2E4F] text-white",
        orange: "border-transparent bg-[#FF5E14] text-white",
        gold: "border-[#E3C860] bg-[#FBF5E3] text-[#7A5D0B]",
        success: "border-[#B8E6CF] bg-[#E9F7F0] text-[#146C43]",
        outline: "border-[#E3E8EF] bg-white text-[#5A6B7E]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
