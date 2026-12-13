import * as React from "react";
import { cn } from "@/lib/utils";

export const inputBaseClassName =
  "flex min-h-11 w-full rounded-md border border-border-strong bg-surface-raised px-3.5 py-2 text-[0.9375rem] text-foreground placeholder:text-muted-foreground transition-colors duration-(--motion-fast) focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(inputBaseClassName, className)}
      {...props}
    />
  );
}

export { Input };
