import { FooterColophonClient } from "@/components/app-shell/footer/footer-colophon-client";
import {
  FOOTER_COLUMNS,
  resolveFooterHref,
  type FooterLabels,
} from "@/components/app-shell/footer/footer-config";
import { FooterWordmarkClient } from "@/components/app-shell/footer/footer-wordmark-client";
import type { FloatingNavVariant } from "@/components/app-shell/nav-config";
import type { Locale } from "@/i18n/locales";

export type SiteFooterProps = Readonly<{
  locale: Locale;
  path?: string;
  navVariant?: FloatingNavVariant;
  labels: FooterLabels;
}>;

/**
 * Pure Server Component for the Global Footer ("The Chassis Backplate").
 *
 * - 100% public & DB-free (no session/DB reads, no browser storage, no WebGL).
 * - 3 borderless horizontal bands on pure matte `#090A0C` Obsidian Carbon.
 * - Zero cards, zero glassmorphism, zero newsletter inputs, zero social rows,
 *   zero dead links.
 */
export function SiteFooter({
  locale,
  path = "/",
  navVariant = "public",
  labels,
}: SiteFooterProps) {
  return (
    <footer
      data-slot="app-footer"
      className="relative w-full overflow-x-clip border-t border-foreground/10 bg-background pb-24 text-foreground md:pb-0"
    >
      <div className="mx-auto w-full max-w-[1380px] px-6 lg:px-10">
        {/* Band 1 — Upper Navigation Matrix (~38% Editorial Stamp / ~62% 3 Borderless Columns) */}
        <div
          data-slot="footer-matrix"
          className="grid grid-cols-1 gap-10 border-b border-foreground/10 py-12 md:py-14 lg:grid-cols-[minmax(0,38fr)_minmax(0,62fr)] lg:items-start lg:gap-12"
        >
          {/* Left (~38%): Two-Line Editorial Statement + Quiet Chassis Spec Stamp */}
          <div className="flex flex-col gap-4">
            <p
              data-slot="footer-statement"
              className="max-w-[26ch] font-display text-[clamp(1.2rem,1.8vw,1.55rem)] leading-[1.2] font-semibold tracking-[-0.025em] text-balance text-foreground"
            >
              {labels.statement}
            </p>
            <p
              data-slot="footer-chassis-stamp"
              className="font-mono text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase tabular-nums"
            >
              {labels.chassisStamp}
            </p>
          </div>

          {/* Right (~62%): 3 Borderless Columns of Verified Live Routes & Homepage Anchors */}
          <nav
            aria-label={labels.navigationLabel}
            data-slot="footer-nav"
            className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:gap-x-10"
          >
            {FOOTER_COLUMNS.map((column) => (
              <div
                key={column.id}
                data-slot={`footer-column-${column.id}`}
                className="flex flex-col gap-3"
              >
                <p className="font-mono text-[11px] font-medium tracking-[0.16em] text-muted-foreground uppercase tabular-nums">
                  {labels.columns[column.headingKey]}
                </p>
                <ul className="m-0 flex list-none flex-col p-0">
                  {column.items.map((item) => {
                    const href = resolveFooterHref(locale, item);
                    return (
                      <li key={item.id}>
                        <a
                          href={href}
                          data-full-document-link="true"
                          data-private-route={
                            item.isPrivate ? "true" : undefined
                          }
                          data-footer-link={item.id}
                          className="group relative inline-flex min-h-11 w-full cursor-pointer items-center text-sm font-medium text-foreground/65 transition-colors duration-(--motion-fast) hover:text-foreground focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand motion-reduce:transition-none"
                        >
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute top-1/2 left-0 h-3.5 w-[2px] -translate-y-1/2 scale-y-50 bg-brand opacity-0 transition-[opacity,transform] duration-(--motion-fast) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-y-100 group-hover:opacity-100 group-focus-visible:scale-y-100 group-focus-visible:opacity-100 motion-reduce:transition-none motion-reduce:transform-none"
                          />
                          <span className="transition-transform duration-(--motion-fast) ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:translate-x-2.5 group-focus-visible:translate-x-2.5 motion-reduce:transition-none motion-reduce:transform-none">
                            {labels.links[item.labelKey]}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Band 2 — Center Monument: Machined Stealth Titanium APEXPRO Wordmark */}
        <FooterWordmarkClient brand={labels.brand} />

        {/* Band 3 — Bottom Colophon Bar */}
        <FooterColophonClient
          locale={locale}
          path={path}
          navVariant={navVariant}
          labels={{
            copyright: labels.copyright,
            languageSwitch: labels.languageSwitch,
            azShort: labels.azShort,
            enShort: labels.enShort,
            backToTop: labels.backToTop,
          }}
        />
      </div>
    </footer>
  );
}
