"use client";

import { useSyncExternalStore } from "react";
import type { Locale } from "@/i18n/locales";

const emptySubscribe = () => () => {};

function useHydrated(): boolean {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

function intlLocale(locale: Locale): string {
  return locale === "az" ? "az-AZ" : "en-US";
}

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

/**
 * Pure, ICU-independent UTC formatter (`YYYY-MM-DD HH:mm UTC`) used prior to
 * client mount so SSR HTML and initial browser hydration match across ICU versions.
 */
export function formatWorkoutTimestampUtc(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = pad2(date.getUTCMonth() + 1);
  const day = pad2(date.getUTCDate());
  const hours = pad2(date.getUTCHours());
  const minutes = pad2(date.getUTCMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes} UTC`;
}

/**
 * Localized timestamp formatter using `Intl.DateTimeFormat`.
 * Passing an explicit `timeZone` formats for that zone; omitting it after mount
 * formats in the user's browser timezone with an explicit zone label.
 */
export function formatWorkoutTimestamp(
  iso: string,
  locale: Locale,
  timeZone?: string,
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    const options: Intl.DateTimeFormatOptions = {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
      ...(timeZone ? { timeZone } : {}),
    };
    return new Intl.DateTimeFormat(intlLocale(locale), options).format(date);
  } catch {
    return formatWorkoutTimestampUtc(iso);
  }
}

export function WorkoutTimestamp({
  iso,
  locale,
  className,
}: Readonly<{
  iso: string;
  locale: Locale;
  className?: string;
}>) {
  const hydrated = useHydrated();
  const formatted = hydrated
    ? formatWorkoutTimestamp(iso, locale)
    : formatWorkoutTimestampUtc(iso);
  return (
    <time dateTime={iso} className={className} suppressHydrationWarning>
      {formatted}
    </time>
  );
}
