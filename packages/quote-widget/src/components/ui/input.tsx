import * as React from "react";
import { cn } from "../../lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    type={type}
    ref={ref}
    className={cn(
      "flex h-10 w-full rounded-lg border border-[#CED4DA] bg-white px-3 py-2 text-sm text-[#12263A] placeholder:text-[#8A99A8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5E14] disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
