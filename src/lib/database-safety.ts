/** Intentionally local-only. Remote test databases require a reviewed future policy. */
export function assertSafeTestDatabase(
  testUrl: string | undefined,
  runtimeUrl?: string,
  directUrl?: string,
): string {
  if (!testUrl || !URL.canParse(testUrl))
    throw new Error("An isolated DATABASE_TEST_URL is required.");
  const url = new URL(testUrl);
  if (
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !["localhost", "127.0.0.1", "[::1]", "postgres"].includes(url.hostname) ||
    !/^apexpro_test(?:_[a-z0-9]+)?$/.test(url.pathname.slice(1)) ||
    url.search ||
    url.hash ||
    [runtimeUrl, directUrl].some((candidate) => {
      if (!candidate || !URL.canParse(candidate)) return false;
      const other = new URL(candidate);
      const localHost = (host: string) =>
        ["localhost", "127.0.0.1", "[::1]"].includes(host) ? "loopback" : host;
      return (
        localHost(other.hostname) === localHost(url.hostname) &&
        (other.port || "5432") === (url.port || "5432") &&
        other.pathname === url.pathname
      );
    })
  )
    throw new Error("Unsafe test database target refused.");
  return testUrl;
}
