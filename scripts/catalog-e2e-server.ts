import { randomBytes, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createServer } from "node:https";
import { request as httpRequest } from "node:http";
import { spawn } from "node:child_process";
import pg from "pg";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { eq } from "drizzle-orm";
import { createOTP } from "@better-auth/utils/otp";
import { base32 } from "@better-auth/utils/base32";
import { createDatabase } from "@/db/client";
import { user, userRole } from "@/db/schema/identity";
import { exercise } from "@/db/schema/exercises";
import { assertSafeTestDatabase } from "@/lib/database-safety";
import { env } from "@/server/config/env";
import { createIdentityAuth } from "@/server/auth/create-auth";
import { resolveActor } from "@/server/auth/actor";
import {
  createDraft,
  editExercise,
  transitionExercise,
} from "@/features/exercises/server/service";
import { initialExercises } from "@/features/exercises/domain/initial-content";
import type { IdentityEmail } from "@/server/email/delivery";
import {
  emptyPlan,
  emptyPrescription,
} from "@/features/programs/domain/contracts";
import {
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";

// Test-only process: real production build, real TLS, fresh local PostgreSQL DB,
// and real Better Auth verification/MFA. No runtime auth bypass is installed.
const base = assertSafeTestDatabase(
  env.DATABASE_TEST_URL,
  env.DATABASE_URL,
  env.DATABASE_DIRECT_URL,
);
const certPath = process.env.CATALOG_TEST_CERT;
const keyPath = process.env.CATALOG_TEST_KEY;
if (!certPath || !keyPath)
  throw new Error(
    "Generate local TLS fixtures and set CATALOG_TEST_CERT / CATALOG_TEST_KEY. See Stage 3 guide.",
  );
const name = `apexpro_test_${randomUUID().replaceAll("-", "")}`;
const url = new URL(base);
url.pathname = `/${name}`;
const admin = new pg.Pool({ connectionString: base, max: 1 });
await admin.query(`CREATE DATABASE "${name}"`);
mkdirSync("test-results", { recursive: true });
writeFileSync("test-results/catalog-database.json", JSON.stringify({ name }));
const { db, pool } = createDatabase(assertSafeTestDatabase(url.href));
const origin = "https://localhost:3443";
const secret = randomBytes(48).toString("base64url");
let child: ReturnType<typeof spawn> | undefined;
let server: ReturnType<typeof createServer> | undefined;
let closing = false;
async function close() {
  if (closing) return;
  closing = true;
  server?.closeAllConnections();
  server?.close();
  if (child && child.exitCode === null) {
    child.kill();
    await new Promise<void>((resolve) => {
      child!.once("exit", () => resolve());
      setTimeout(resolve, 5000).unref();
    });
  }
  await pool.end();
  await admin.query(`DROP DATABASE IF EXISTS "${name}" WITH (FORCE)`);
  for (const suffix of ["wd", "wc"])
    await admin.query(`DROP ROLE IF EXISTS "${name}_${suffix}"`);
  await admin.end();
}
process.on("SIGINT", () => {
  void close().then(() => process.exit());
});
process.on("SIGTERM", () => {
  void close().then(() => process.exit());
});
try {
  // Database-only Stage 6 prerequisite; isolated fixture roles, never runtime owners.
  for (const suffix of ["wd", "wc"]) {
    await admin.query(
      `CREATE ROLE "${name}_${suffix}" NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS`,
    );
  }
  await admin.query(
    `ALTER DATABASE "${name}" SET apexpro.workout_owner_role TO '${name}_wd'`,
  );
  await admin.query(
    `ALTER DATABASE "${name}" SET apexpro.workout_cleanup_owner_role TO '${name}_wc'`,
  );
  await migrate(db, { migrationsFolder: "./drizzle" });
  const mail: IdentityEmail[] = [];
  const tasks: (() => Promise<void>)[] = [];
  const auth = createIdentityAuth({
    db,
    origin,
    secret,
    secureCookies: true,
    ipHeader: "x-real-ip",
    email: {
      send: async (message) => {
        mail.push(message);
      },
    },
    deferEmail: (task) => {
      tasks.push(task);
    },
  });
  let ip = 1;
  async function authRequest(path: string, body?: object, cookie = "") {
    const response = await auth.handler(
      new Request(
        path.startsWith("https:") ? path : `${origin}/api/auth${path}`,
        {
          method: body ? "POST" : "GET",
          headers: {
            origin,
            "content-type": "application/json",
            "x-real-ip": `192.0.2.${ip++}`,
            cookie,
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        },
      ),
    );
    for (const task of tasks.splice(0)) await task();
    if (response.status >= 400)
      throw new Error(`Fixture auth failed: ${response.status}`);
    const bodyText = await response.text();
    const data =
      bodyText &&
      response.headers.get("content-type")?.includes("application/json")
        ? (JSON.parse(bodyText) as Record<string, unknown>)
        : {};
    return {
      data,
      cookie: response.headers
        .getSetCookie()
        .map((c) => c.split(";")[0])
        .join("; "),
    };
  }
  const password = `Test-only-${randomUUID()}!`;
  const staffEmail = `staff-${randomUUID()}@example.com`;
  const memberEmail = `member-${randomUUID()}@example.com`;
  const secondMemberEmail = `second-member-${randomUUID()}@example.com`;
  for (const email of [staffEmail, memberEmail, secondMemberEmail]) {
    await authRequest("/sign-up/email", {
      email,
      password,
      name: "Isolated browser fixture",
    });
    const verification = mail.findLast(
      (m) => m.to === email && m.kind === "verification",
    );
    if (!verification) throw new Error("No verification email");
    await authRequest(verification.url);
  }
  const [record] = await db
    .select()
    .from(user)
    .where(eq(user.email, staffEmail));
  if (!record) throw new Error("No fixture user");
  await db.insert(userRole).values({ userId: record.id, role: "ADMIN" });
  const signed = await authRequest("/sign-in/email", {
    email: staffEmail,
    password,
  });
  const enrollment = await authRequest(
    "/two-factor/enable",
    { password },
    signed.cookie,
  );
  const totpSecret = new URL(String(enrollment.data.totpURI)).searchParams.get(
    "secret",
  );
  if (!totpSecret) throw new Error("No MFA enrollment secret");
  const code = await createOTP(
    new TextDecoder().decode(base32.decode(totpSecret)),
  ).totp();
  const completed = await authRequest(
    "/two-factor/verify-totp",
    { code },
    signed.cookie,
  );
  const actor = await resolveActor(db, async () => {
    const current = await auth.api.getSession({
      headers: new Headers({ cookie: completed.cookie || signed.cookie }),
      query: { disableCookieCache: true },
    });
    return current
      ? { userId: current.user.id, sessionId: current.session.id }
      : null;
  });
  if (!actor) throw new Error("No MFA Actor");
  for (const input of initialExercises) {
    const reviewed = structuredClone(input);
    reviewed.editorialApproved =
      reviewed.translations.az.approved =
      reviewed.translations.en.approved =
        true;
    reviewed.provenance +=
      " ISOLATED AUTOMATED TEST APPROVAL; not a production editorial review.";
    const created = await createDraft(db, actor, reviewed);
    if (created.ok && reviewed.slug === "goblet-squat") {
      for (const version of [1, 2]) {
        const edited = await editExercise(
          db,
          actor,
          { id: created.data.id, version },
          reviewed,
        );
        if (!edited.ok) throw new Error("Goblet version-four fixture failed");
      }
    }
    if (
      !created.ok ||
      !(
        await transitionExercise(
          db,
          actor,
          {
            id: created.data.id,
            version: reviewed.slug === "goblet-squat" ? 3 : 1,
          },
          "publish",
        )
      ).ok
    )
      throw new Error("Fixture publication failed");
  }
  for (const slug of ["hidden-draft", "hidden-archive"]) {
    const input = structuredClone(initialExercises[0]!);
    input.code = input.slug = slug;
    input.editorialApproved =
      input.translations.az.approved =
      input.translations.en.approved =
        true;
    const result = await createDraft(db, actor, input);
    if (!result.ok) throw new Error("Hidden fixture failed");
    if (slug === "hidden-archive") {
      const published = await transitionExercise(
        db,
        actor,
        { id: result.data.id, version: 1 },
        "publish",
      );
      if (!published.ok) throw new Error("Archive fixture publication failed");
      const archived = await transitionExercise(
        db,
        actor,
        { id: result.data.id, version: 2 },
        "archive",
      );
      if (!archived.ok) throw new Error("Archive fixture archival failed");
      const [stored] = await db
        .select({ status: exercise.status })
        .from(exercise)
        .where(eq(exercise.id, result.data.id));
      if (stored?.status !== "archived")
        throw new Error("Archive fixture is not archived in PostgreSQL");
    }
  }
  for (let i = 0; i < 14; i++) {
    const input = structuredClone(initialExercises[0]!);
    input.code = input.slug = `pagination-${i}`;
    input.translations.en.name = `Page exercise ${String(i).padStart(2, "0")}`;
    input.translations.az.name = `Səhifə hərəkəti ${String(i).padStart(2, "0")}`;
    input.editorialApproved =
      input.translations.az.approved =
      input.translations.en.approved =
        true;
    const created = await createDraft(db, actor, input);
    if (
      !created.ok ||
      !(
        await transitionExercise(
          db,
          actor,
          { id: created.data.id, version: 1 },
          "publish",
        )
      ).ok
    )
      throw new Error("Pagination fixture failed");
  }
  mkdirSync("test-results", { recursive: true });
  const [programExercise] = await db
    .select()
    .from(exercise)
    .where(eq(exercise.code, initialExercises[0]!.code));
  if (!programExercise) throw new Error("Missing program fixture exercise");
  const programInput = {
    ...emptyPlan(),
    title: "Isolated program fixture",
    objective: "general_fitness" as const,
    provenance:
      "ISOLATED AUTOMATED TEST FIXTURE; not a real scientific or linguistic editorial approval.",
    days: [
      {
        id: randomUUID(),
        name: "Full body",
        nameAz: "Bütün bədən",
        exercises: [
          {
            id: randomUUID(),
            exerciseId: programExercise.id,
            prescription: {
              ...emptyPrescription(),
              sets: 3,
              repsMin: 6,
              repsMax: 10,
            },
          },
        ],
      },
    ],
  };
  for (const locale of ["az", "en"] as const)
    programInput.translations[locale] = {
      name:
        locale === "en"
          ? "Isolated routine template"
          : "Təcrid edilmiş rutin şablonu",
      description:
        "Isolated browser fixture describing a general routine for automated persistence testing only.",
      audience: "Disposable automated browser test accounts only.",
      limitations:
        "No real scientific approval, medical assessment or exercise suitability review is represented.",
      reviewNotes:
        "AUTOMATED FIXTURE ONLY: both language fields, canonical references and tracking contracts are validated for testing; this does not represent real editorial approval.",
    };
  const template = await saveProgram(
    db,
    actor,
    null,
    programInput,
    true,
    "isolated-routine-template",
  );
  if (
    !template.ok ||
    !(await transitionProgram(db, actor, template.data, "publish", true)).ok
  )
    throw new Error("Program template fixture failed");
  writeFileSync(
    "test-results/catalog-fixture.json",
    JSON.stringify({
      staffEmail,
      memberEmail,
      secondMemberEmail,
      password,
      totpSecret,
    }),
  );
  const runtimeUrl = new URL(url);
  runtimeUrl.searchParams.set("sslmode", "verify-full");
  runtimeUrl.searchParams.set("sslrootcert", certPath);
  // Prove TLS before starting the application. Failure never falls back to plaintext.
  const tlsPool = new pg.Pool({ connectionString: runtimeUrl.href, max: 1 });
  try {
    const ssl = await tlsPool.query(
      "SELECT ssl FROM pg_stat_ssl WHERE pid = pg_backend_pid()",
    );
    if (ssl.rows[0]?.ssl !== true)
      throw new Error("PostgreSQL test TLS required");
  } finally {
    await tlsPool.end();
  }
  child = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3001",
    ],
    {
      stdio: "inherit",
      env: {
        ...process.env,
        NODE_ENV: "production",
        DATABASE_URL: runtimeUrl.href,
        DATABASE_DIRECT_URL: undefined,
        AUTH_SECRET: secret,
        PUBLIC_SITE_URL: origin,
        EMAIL_FROM: "fixture@example.com",
        RESEND_API_KEY: "test-unused-no-delivery",
        AUTH_IP_HEADER: "x-real-ip",
      },
      windowsHide: true,
    },
  );
  child.once("exit", () => {
    if (!closing) void close().then(() => process.exit(1));
  });
  server = createServer(
    { cert: readFileSync(certPath), key: readFileSync(keyPath) },
    (request, response) => {
      const upstream = httpRequest(
        {
          hostname: "127.0.0.1",
          port: 3001,
          path: request.url,
          method: request.method,
          headers: {
            ...request.headers,
            "x-real-ip": "127.0.0.1",
            "x-forwarded-proto": "https",
          },
        },
        (incoming) => {
          response.writeHead(incoming.statusCode ?? 502, incoming.headers);
          incoming.pipe(response);
        },
      );
      upstream.on("error", () => {
        response.writeHead(503);
        response.end();
      });
      request.pipe(upstream);
    },
  );
  server.listen(3443, "127.0.0.1");
} catch (error) {
  await close();
  throw error;
}
