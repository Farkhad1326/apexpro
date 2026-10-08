import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { SourceLinks } from "@/features/exercises/ui/source-links";

it("renders valid source links while omitting malformed stored values", () => {
  const markup = renderToStaticMarkup(
    createElement(SourceLinks, {
      sources: [
        null,
        "https://",
        "javascript:alert(1)",
        "https://example.com/reference",
      ],
      label: (number) => `Reference ${number}`,
    }),
  );
  expect(markup).toContain('href="https://example.com/reference"');
  expect(markup).toContain("Reference 1 · example.com");
  expect(markup).not.toContain("javascript:");
  expect(markup.match(/<a /g)).toHaveLength(1);
});
