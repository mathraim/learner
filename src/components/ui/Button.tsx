import React from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger";

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md";
}

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-white shadow-lift hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed",
  secondary:
    "surface-card text-text-primary hover:border-accent/70 hover:text-accent",
  ghost: "text-text-secondary hover:bg-bg-subtle/80 hover:text-text-primary",
  danger: "bg-danger text-white shadow-lift hover:bg-danger/90",
};

const sizes = {
  sm: "min-h-8 px-3 text-[12px] rounded-md",
  md: "min-h-10 px-3.5 text-[13px] rounded-lg",
};

export const Button = React.forwardRef<HTMLButtonElement, Props>(
  ({ className, variant = "secondary", size = "md", ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 font-medium",
        "transition-[background-color,border-color,color,box-shadow,transform] duration-150",
        "active:scale-[0.96] disabled:active:scale-100",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 focus-visible:ring-offset-2 focus-visible:ring-offset-bg-canvas",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    />
  )
);
Button.displayName = "Button";
