"use client";
import { useState } from "react";

/** Native GET navigation remains functional with JavaScript disabled. */
export function SearchForm({
  children,
  loadingLabel,
}: {
  children: React.ReactNode;
  loadingLabel: string;
}) {
  const [pending, setPending] = useState(false);
  return (
    <form
      method="get"
      aria-busy={pending}
      onSubmit={() => setPending(true)}
      className="my-9 grid gap-4 rounded-lg border bg-surface p-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      {children}
      {pending && (
        <p role="status" className="sm:col-span-2 lg:col-span-4">
          {loadingLabel}
        </p>
      )}
    </form>
  );
}
