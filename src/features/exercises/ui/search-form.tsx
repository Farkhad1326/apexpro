"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Native GET navigation remains functional with JavaScript disabled. */
export function SearchForm({
  children,
  loadingLabel,
  className,
}: {
  children: React.ReactNode;
  loadingLabel: string;
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <form
      method="get"
      aria-busy={pending}
      onSubmit={() => setPending(true)}
      className={cn(
        "my-8 grid gap-4 rounded-xl border border-border bg-surface p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4",
        className,
      )}
    >
      {children}
      {pending && (
        <p
          role="status"
          className="font-mono text-xs text-muted-foreground sm:col-span-2 lg:col-span-4"
        >
          {loadingLabel}
        </p>
      )}
    </form>
  );
}
