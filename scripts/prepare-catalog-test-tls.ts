import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import pg from "pg";
import { env } from "@/server/config/env";
import { assertSafeTestDatabase } from "@/lib/database-safety";

// Explicit operational test setup, never called by application runtime or migrations.
const base = assertSafeTestDatabase(
  env.DATABASE_TEST_URL,
  env.DATABASE_URL,
  env.DATABASE_DIRECT_URL,
);
if (!process.argv.includes("--configure-test-cluster"))
  throw new Error(
    "Explicit --configure-test-cluster is required; only use a disposable local test cluster.",
  );
const dir = resolve(".stage2-local/tls");
mkdirSync(dir, { recursive: true });
const cert = resolve(dir, "server.crt");
const key = resolve(dir, "server.key");
if (!process.argv.includes("--reuse-certificate"))
  execFileSync(
    "openssl",
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-days",
      "7",
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=DNS:localhost,IP:127.0.0.1",
      "-keyout",
      key,
      "-out",
      cert,
    ],
    { stdio: "ignore", windowsHide: true },
  );
const pool = new pg.Pool({ connectionString: base, max: 1 });
const literal = (s: string) => `'${s.replaceAll("'", "''")}'`;
try {
  const directory = await pool.query<{ data_directory: string }>(
    "SHOW data_directory",
  );
  const pgDir = directory.rows[0]?.data_directory;
  if (!pgDir) throw new Error("Missing test data directory");
  for (const [source, filename] of [
    [cert, "apexpro-catalog-test.crt"],
    [key, "apexpro-catalog-test.key"],
  ]) {
    const pem = readFileSync(source!, "utf8").replaceAll("\r", "");
    const dest = `${pgDir.replaceAll("\\", "/")}/${filename}`;
    // PostgreSQL COPY creates files owned by the test server with mode 0600.
    await pool.query(
      `COPY (SELECT unnest(string_to_array(${literal(pem)}, E'\\n'))) TO ${literal(dest)}`,
    );
    await pool.query(
      `ALTER SYSTEM SET ${filename!.endsWith("crt") ? "ssl_cert_file" : "ssl_key_file"} = ${literal(dest)}`,
    );
  }
  await pool.query("ALTER SYSTEM SET ssl = on");
  await pool.query("SELECT pg_reload_conf()");
  console.log(
    "Disposable PostgreSQL test TLS configured. Set CATALOG_TEST_CERT and CATALOG_TEST_KEY to .stage2-local/tls/server.crt and server.key (absolute paths).",
  );
} finally {
  await pool.end();
}
