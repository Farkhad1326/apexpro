import { createElement } from "react";
import { jsx } from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { expect, it, vi } from "vitest";
import az from "@/i18n/messages/az.json";
import en from "@/i18n/messages/en.json";
vi.mock("@/features/workouts/server/actions", () => ({
  issueWorkoutStartTicket: vi.fn(),
  startPersonalWorkout: vi.fn(),
  getWorkoutResume: vi.fn(),
}));
import { ProgramWorkoutEntry } from "@/features/workouts/ui/program-workout-entry";
import type { Locale } from "@/i18n/locales";

function render(locale: Locale, dirty = false, resume = false) {
  return renderToStaticMarkup(
    jsx(NextIntlClientProvider, {
      locale,
      timeZone: "Asia/Baku",
      messages: { Workouts: (locale === "az" ? az : en).Workouts },
      children: createElement(ProgramWorkoutEntry, {
        locale,
        context: "a".repeat(64),
        dirty,
        program: {
          id: "program",
          version: 3,
          active: true,
          days: [
            { id: "day", name: "Saved day", exerciseCount: 2, eligible: true },
          ],
        },
        initialResume: {
          ok: true,
          data: resume
            ? { id: "workout", version: 1, state: "IN_PROGRESS" }
            : null,
        },
      }),
    }),
  );
}
it.each(["az", "en"] as const)(
  "renders %s eligible saved day with enabled Start when clean and destination is ready",
  (locale) => {
    const html = render(locale);
    const copy = (locale === "az" ? az : en).Workouts.entry;
    expect(html).toContain(copy.start);
    expect(html).toContain("Saved day");
    expect(html).toContain('for="workout-day"');
    expect(html).toContain('type="submit"');
    expect(html).not.toMatch(/<button[^>]*disabled=""/);
    expect(html).not.toContain(copy.destinationUnavailable);
    expect(html).toContain('role="status"');
    expect(html).not.toContain("/my-workouts/");
  },
);
it.each(["az", "en"] as const)(
  "announces %s dirty drafts, disables Start, and preserves the saved selection",
  (locale) => {
    const html = render(locale, true);
    expect(html).toContain((locale === "az" ? az : en).Workouts.entry.dirty);
    expect(html).toMatch(/<select[^>]*disabled=""/);
    expect(html).toMatch(/<button[^>]*disabled=""/);
    expect(html).toContain("Saved day");
  },
);
it.each(["az", "en"] as const)(
  "offers an enabled %s Resume for an existing unfinished workout when clean",
  (locale) => {
    const html = render(locale, false, true);
    const copy = (locale === "az" ? az : en).Workouts.entry;
    expect(html).toContain(copy.resume);
    expect(html).toContain(copy.existing);
    expect(html).not.toContain('type="submit"');
    expect(html).not.toMatch(/<button[^>]*disabled=""/);
    expect(html).not.toContain("href=");
  },
);
