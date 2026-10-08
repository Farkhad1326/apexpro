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
    <ul className="mt-3 space-y-2">
      {references.map((source, i) => (
        <li key={source.href}>
          <a
            href={source.href}
            rel="noreferrer"
            className="break-all underline underline-offset-4"
          >
            {label(i + 1)} · {source.hostname}
          </a>
        </li>
      ))}
    </ul>
  );
}
