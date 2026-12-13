import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "@radix-ui/react-slot";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,transform] duration-(--motion-fast) active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-focus disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary font-semibold text-primary-foreground hover:bg-primary/90",
        primary:
          "bg-primary font-semibold text-primary-foreground hover:bg-primary/90",
        secondary:
          "border border-border-strong bg-surface-raised text-foreground hover:bg-surface-overlay",
        outline:
          "border border-border-strong bg-transparent text-foreground hover:bg-surface-raised",
        ghost:
          "text-muted-foreground hover:bg-surface-raised hover:text-foreground",
        destructive:
          "border border-destructive/45 bg-destructive/10 font-semibold text-destructive-text hover:bg-destructive/20",
        link: "text-foreground underline underline-offset-4 hover:text-primary",
      },
      size: {
        default: "min-h-11 px-4 py-2.5 has-[>svg]:px-3.5",
        xs: "h-7 gap-1 rounded-md px-2.5 text-xs has-[>svg]:px-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "min-h-9 gap-1.5 rounded-md px-3.5 py-2 has-[>svg]:px-3",
        lg: "min-h-12 rounded-md px-6 py-3 text-[0.9375rem] font-semibold has-[>svg]:px-5",
        icon: "size-11",
        "icon-xs": "size-7 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-9",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
