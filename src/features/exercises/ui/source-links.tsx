import { ExternalLink } from "lucide-react";
import { safeSourceReference } from "@/features/exercises/domain/source-reference";

export function SourceLinks({
  sources,
  label,
}: {
  sources: readonly unknown[];
  label: (number: number) => string;
}) {
  const references = sources
    .map(safeSourceReference)
    .filter((source) => source !== null);
  return (
    <ul className="mt-4 space-y-2.5">
      {references.map((source, i) => (
        <li key={source.href}>
          <a
            href={source.href}
            rel="noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-surface-raised px-3 py-1.5 font-mono text-xs break-all text-foreground transition-colors duration-(--motion-fast) hover:border-border-strong hover:text-primary"
          >
            <span>
              {label(i + 1)} · {source.hostname}
            </span>
            <ExternalLink
              className="size-3.5 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
