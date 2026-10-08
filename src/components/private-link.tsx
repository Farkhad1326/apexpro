import { getLocale } from "next-intl/server";
import type { ComponentProps } from "react";

/** Document navigation keeps private pages out of client router history reuse. */
export async function PrivateLink({
  href,
  locale,
  ...props
}: Omit<ComponentProps<"a">, "href"> & { href: string; locale?: string }) {
  const language = locale ?? (await getLocale());
  return <a {...props} href={`/${language}${href === "/" ? "" : href}`} />;
}
