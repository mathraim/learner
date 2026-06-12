import React from "react";
import { cn } from "@/lib/cn";

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  width?: number | string;
  height?: number | string;
  rounded?: boolean;
}

export function Skeleton({ className, width, height, rounded, style, ...rest }: Props) {
  return (
    <div
      {...rest}
      style={{ width, height, ...style }}
      className={cn(
        "animate-pulse bg-bg-subtle",
        rounded ? "rounded-full" : "rounded",
        className
      )}
    />
  );
}

export function SkeletonLines({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton
          key={i}
          height={12}
          style={{ width: `${70 + ((i * 17) % 25)}%` }}
        />
      ))}
    </div>
  );
}
