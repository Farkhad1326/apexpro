"use client";

import { useCallback, type MouseEvent } from "react";
import {
  buildFooterLocaleHref,
  FOOTER_SUPPORTED_LOCALES,
} from "@/components/app-shell/footer/footer-config";
import type { FloatingNavVariant } from "@/components/app-shell/nav-config";
import type { Locale } from "@/i18n/locales";
import { cn } from "@/lib/utils";

export type FooterColophonLabels = Readonly<{
  copyright: string;
  languageSwitch: string;
  azShort: string;
  enShort: string;
  backToTop: string;
}>;

export type FooterColophonClientProps = Readonly<{
  locale: Locale;
  path: string;
  navVariant?: FloatingNavVariant;
  labels: FooterColophonLabels;
}>;

const BACK_TO_TOP_CLASS =
  "group inline-flex min-h-11 cursor-pointer items-center gap-2 font-mono text-xs font-medium tracking-[0.12em] whitespace-nowrap text-foreground uppercase tabular-nums transition-[color,transform] duration-(--motion-fast) hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-[0.97] motion-reduce:transition-none motion-reduce:transform-none";

/**
 * Band 3 — Bottom Colophon Bar.
 *
 * Left: quiet `© 2026 APEXPRO` mono stamp.
 * Center: path-preserving `AZ / EN` locale toggle using the exact same
 * `sanitizeShellPath` full-document contract as `FloatingNav`.
 * Right: mechanical return-to-top control (`↑ YUXARI · 01` / `↑ TOP · 01`)
 * respecting `prefers-reduced-motion: reduce`.
 */
export function FooterColophonClient({
  locale,
  path,
  navVariant = "public",
  labels,
}: FooterColophonClientProps) {
  const scrollToTop = useCallback(() => {
    if (typeof window === "undefined") return;
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? "auto" : "smooth",
    });
  }, []);

  const handleAnchorReturn = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      scrollToTop();
    },
    [scrollToTop],
  );

  const returnContent = (
    <>
      <span
        aria-hidden="true"
        className="text-brand transition-transform duration-(--motion-fast) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:-translate-y-0.5 motion-reduce:transform-none"
      >
        ↑
      </span>
      <span>{labels.backToTop}</span>
    </>
  );

  return (
    <div
      data-slot="footer-colophon"
      className="grid grid-cols-2 items-center gap-y-3 py-6 md:grid-cols-3"
    >
      {/* Left (Desktop) / Bottom Row (Mobile): Quiet Copyright Colophon */}
      <p
        data-slot="footer-copyright"
        className="col-span-2 border-t border-foreground/10 pt-4 font-mono text-xs tracking-[0.12em] text-muted-foreground tabular-nums md:order-1 md:col-span-1 md:justify-self-start md:border-t-0 md:pt-0"
      >
        {labels.copyright}
      </p>

      {/* Center (Desktop) / Top-Left (Mobile): Path-Preserving AZ / EN Toggle */}
      <div
        role="group"
        aria-label={labels.languageSwitch}
        data-slot="footer-locale-switcher"
        className="order-first inline-flex items-center gap-1 justify-self-start md:order-2 md:justify-self-center"
      >
        {FOOTER_SUPPORTED_LOCALES.map((entry, index) => {
          const isCurrent = locale === entry;
          const shortText = entry === "az" ? labels.azShort : labels.enShort;
          const href = buildFooterLocaleHref(entry, path);

          return (
            <span key={entry} className="inline-flex items-center">
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className="px-1 font-mono text-xs text-foreground/20 select-none"
                >
                  /
                </span>
              )}
              <a
                href={href}
                lang={entry}
                hrefLang={entry}
                aria-current={isCurrent ? "page" : undefined}
                data-full-document-link="true"
                data-locale-option={entry}
                className={cn(
                  "inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-1.5 px-2 font-mono text-xs tracking-[0.12em] transition-colors duration-(--motion-fast) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand motion-reduce:transition-none",
                  isCurrent
                    ? "font-semibold text-foreground"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    data-slot="footer-locale-active-dot"
                    className="size-[5px] shrink-0 rounded-full bg-brand"
                  />
                )}
                <span>{shortText}</span>
              </a>
            </span>
          );
        })}
      </div>

      {/* Right (Desktop) / Top-Right (Mobile): Mechanical Return-to-Top */}
      <div className="order-first justify-self-end md:order-3">
        {navVariant === "public" ? (
          <button
            type="button"
            data-slot="footer-back-to-top"
            onClick={scrollToTop}
            className={BACK_TO_TOP_CLASS}
          >
            {returnContent}
          </button>
        ) : (
          <a
            href="#main-content"
            data-slot="footer-back-to-top"
            onClick={handleAnchorReturn}
            className={BACK_TO_TOP_CLASS}
          >
            {returnContent}
          </a>
        )}
      </div>
    </div>
  );
}
