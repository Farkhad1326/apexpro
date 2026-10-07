"use client";

import { useSyncExternalStore } from "react";
import { resolveLocale } from "@/i18n/locales";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
import "@/styles/globals.css";

const subscribe = () => () => {};

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // This boundary replaces the root layout, so no providers can be assumed.
  const locale = useSyncExternalStore(
    subscribe,
    () => resolveLocale(document.documentElement.lang),
    () => "az" as const,
  );
  const messages = (locale === "en" ? en : az).Error;
  return (
    <html lang={locale}>
      <body>
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto max-w-3xl px-6 py-16"
        >
          <h1 className="text-3xl font-bold">{messages.title}</h1>
          <p role="alert" className="mt-4">
            {messages.description}
          </p>
          <button
            onClick={reset}
            className="mt-6 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground"
          >
            {messages.retry}
          </button>
        </main>
      </body>
    </html>
  );
}
