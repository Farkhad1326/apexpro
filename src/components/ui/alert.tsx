import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { cn } from "@/lib/utils";

const alertVariants = cva(
  "flex items-start gap-3 rounded-lg border p-4 text-sm leading-relaxed",
  {
    variants: {
      variant: {
        info: "border-border-strong bg-surface-raised text-foreground",
        success: "border-success/35 bg-success/10 text-foreground",
        warning: "border-warning/35 bg-warning/10 text-foreground",
        destructive:
          "border-destructive/45 bg-destructive/10 text-destructive-text",
      },
    },
    defaultVariants: {
      variant: "info",
    },
  },
);

const alertIconClassName = {
  info: "text-muted-foreground",
  success: "text-success",
  warning: "text-warning",
  destructive: "text-destructive",
} as const;

function AlertIcon({
  variant,
}: {
  variant: "info" | "success" | "warning" | "destructive";
}) {
  const iconClass = cn("mt-0.5 size-4 shrink-0", alertIconClassName[variant]);
  if (variant === "destructive") {
    return <AlertCircle className={iconClass} aria-hidden="true" />;
  }
  if (variant === "warning") {
    return <AlertTriangle className={iconClass} aria-hidden="true" />;
  }
  if (variant === "success") {
    return <CheckCircle2 className={iconClass} aria-hidden="true" />;
  }
  return <Info className={iconClass} aria-hidden="true" />;
}

function Alert({
  className,
  variant = "info",
  role,
  children,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  const resolvedVariant = variant ?? "info";
  const resolvedRole =
    role ??
    (resolvedVariant === "destructive" || resolvedVariant === "warning"
      ? "alert"
      : "status");
  return (
    <div
      data-slot="alert"
      data-variant={resolvedVariant}
      role={resolvedRole}
      className={cn(alertVariants({ variant: resolvedVariant, className }))}
      {...props}
    >
      <AlertIcon variant={resolvedVariant} />
      <div className="min-w-0 flex-1 space-y-1.5">{children}</div>
    </div>
  );
}

function AlertTitle({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="alert-title"
      className={cn("font-semibold text-foreground", className)}
      {...props}
    />
  );
}

function AlertDescription({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn("text-sm leading-relaxed", className)}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription, alertVariants };
