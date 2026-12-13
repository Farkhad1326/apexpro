import { readFileSync } from "node:fs";
import pg from "pg";
import { expect, test, type Page } from "@playwright/test";
import { assertSafeTestDatabase } from "@/lib/database-safety";

const fixtures = () =>
  JSON.parse(readFileSync("test-results/catalog-fixture.json", "utf8")) as {
    memberEmail: string;
    secondMemberEmail: string;
    password: string;
  };
async function sql<T extends pg.QueryResultRow>(
  query: string,
  values: unknown[] = [],
) {
  const { name } = JSON.parse(
    readFileSync("test-results/catalog-database.json", "utf8"),
  ) as { name: string };
  if (!/^apexpro_test_[a-f0-9]{32}$/.test(name))
    throw new Error("Not a disposable child database");
  const url = new URL(assertSafeTestDatabase(process.env.DATABASE_TEST_URL));
  url.pathname = `/${name}`;
  const pool = new pg.Pool({
    connectionString: assertSafeTestDatabase(url.href),
    max: 1,
  });
  try {
    return (await pool.query<T>(query, values)).rows;
  } finally {
    await pool.end();
  }
}
async function auth(page: Page, second?: boolean) {
  // Actual browser fetch, same BrowserContext cookie jar; no auth fixtures/mocks.
  // Run auth in the public tab so private-page invalidation cannot interrupt
  // its own fetch evaluation while the shared cookie jar changes.
  await page.goto("/en");
  const f = fixtures();
  const result = await page.evaluate(
    async ({ second, f }) => {
      const response = await fetch(
        `/api/auth/${second === undefined ? "sign-out" : "sign-in/email"}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(
            second === undefined
              ? {}
              : {
                  email: second ? f.secondMemberEmail : f.memberEmail,
                  password: f.password,
                },
          ),
        },
      );
      return {
        status: response.status,
        retry: response.headers.get("x-retry-after"),
      };
    },
    { second, f },
  );
  if (result.status === 429) {
    // Honor real production throttling rather than modifying limits or auth rows.
    await new Promise((resolve) =>
      setTimeout(resolve, (Number(result.retry ?? 60) + 1) * 1000),
    );
    return auth(page, second);
  }
  expect(result.status).toBe(200);
}
async function snapshot() {
  return {
    profiles: await sql("SELECT * FROM fitness_profile ORDER BY user_id"),
    observations: await sql(
      "SELECT * FROM anthropometric_observation ORDER BY id",
    ),
    equipment: await sql(
      "SELECT * FROM profile_equipment ORDER BY user_id, equipment_code",
    ),
  };
}
async function add(page: Page, value: string, time = "2020-01-01T10:00") {
  await page.goto("/en/profile/measurements/new");
  await page.locator('[name="value"]').fill(value);
  // Playwright fill itself rejects Chromium's normalized fractional value.
  // Assign through the native control and exercise its real normalization.
  await page.locator('[name="observedAt"]').evaluate((element, value) => {
    const input = element as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, time);
  await page.locator('button[value="save"]').click();
  await expect(page).toHaveURL(/measurements\?saved=1/);
  await expect(page.locator("main li")).not.toHaveCount(0);
}
type Submission = {
  url: string;
  headers: Record<string, string>;
  body: string;
};
async function capture(page: Page, selector: string): Promise<Submission> {
  // Capture the real rendered form's action request without applying it. Replay
  // after switching cookies tests the server independently of UI invalidation.
  let resolve!: (value: Submission) => void;
  const captured = new Promise<Submission>((done) => {
    resolve = done;
  });
  await page.route("**/en/profile**", async (route) => {
    const request = route.request();
    if (request.method() !== "POST" || !request.headers()["next-action"])
      return route.continue();
    resolve({
      url: request.url(),
      headers: {
        "next-action": request.headers()["next-action"]!,
        "content-type": request.headers()["content-type"]!,
      },
      body: request.postData()!,
    });
    await route.fulfill({
      status: 200,
      contentType: "text/x-component",
      body: '0:{"a":{"error":"VALIDATION_FAILED"},"f":[]}\n',
    });
  });
  await page.locator(selector).click();
  const result = await captured;
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await page.unroute("**/en/profile**");
  return result;
}
async function replay(page: Page, submission: Submission) {
  return page.evaluate(async (s) => {
    const response = await fetch(s.url, {
      method: "POST",
      headers: s.headers,
      body: s.body,
    });
    return response.text();
  }, submission);
}
test.beforeEach(async () => {
  test.setTimeout(180_000);
  await sql("DELETE FROM anthropometric_observation");
  await sql("DELETE FROM fitness_profile");
});
test.afterEach(async () => {
  await sql("DELETE FROM anthropometric_observation");
  await sql("DELETE FROM fitness_profile");
});
test.afterAll(async () => {
  test.setTimeout(90_000);
  // These additional real logins share the production ingress bucket with
  // older suites. Respect its window; never reset rows or relax auth limits.
  const rows = await sql(
    "SELECT last_request FROM auth_rate_limit WHERE key=$1",
    ["127.0.0.1|/sign-in/email"],
  );
  const remaining = Math.max(
    0,
    Number(rows[0]?.last_request ?? 0) + 61_000 - Date.now(),
  );
  if (remaining) await new Promise((resolve) => setTimeout(resolve, remaining));
});

test("originating forms reject account changes, reauthentication and tampering before writes", async ({
  page,
  context,
}) => {
  await page.goto("/en");
  await auth(page, false);
  await page.goto("/en/profile");
  await page.locator('[name="sessionMinutes"]').fill("137");
  const createProfile = await capture(page, 'form button[type="submit"]');
  await page.goto("/en/profile");
  await page.locator('[name="sessionMinutes"]').fill("45");
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByRole("status")).toBeVisible();
  await page.locator('[name="sessionMinutes"]').fill("137");
  const updateProfile = await capture(page, 'form button[type="submit"]');
  await page.goto("/en/profile/measurements/new");
  await page.locator('[name="value"]').fill("123.456");
  await page.locator('[name="observedAt"]').fill("2020-01-01T10:00");
  const createMeasurement = await capture(page, 'button[value="save"]');
  await add(page, "98.765");
  await page.locator("main li a").click();
  const editUrl = page.url();
  await page.locator('[name="value"]').fill("99.999");
  const correction = await capture(page, 'button[value="save"]');
  await page.goto(editUrl);
  await page.locator('[name="confirm"]').check();
  const deletion = await capture(page, 'button[value="delete"]');
  const other = await context.newPage();
  await other.goto("/en");
  await auth(other);
  await auth(other, true);
  const beforeCreate = await snapshot();
  expect(await replay(other, createProfile)).toContain(
    '"error":"STALE_SESSION"',
  );
  expect(await replay(other, createMeasurement)).toContain(
    '"error":"STALE_SESSION"',
  );
  expect(await snapshot()).toEqual(beforeCreate);
  await other.goto("/en/profile");
  await other.locator('[name="sessionMinutes"]').fill("30");
  await other.locator('form button[type="submit"]').click();
  await expect(other.getByRole("status")).toBeVisible();
  await add(other, "67.89");
  const before = await snapshot();
  for (const submission of [
    updateProfile,
    createMeasurement,
    correction,
    deletion,
  ]) {
    expect(await replay(other, submission)).toContain(
      '"error":"STALE_SESSION"',
    );
    expect(await snapshot()).toEqual(before);
  }
  await other.goto("/en/profile");
  await expect(other.locator('[name="sessionMinutes"]')).toHaveValue("30");
  await other.goto("/en/profile/measurements");
  await expect(other.locator("main li")).toHaveCount(1);
  await expect(other.locator("main li")).toContainText("67.89 kg");
  await auth(other);
  expect(await replay(other, createMeasurement)).toContain(
    '"error":"STALE_SESSION"',
  );
  await auth(other, false);
  expect(await replay(other, updateProfile)).toContain(
    '"error":"STALE_SESSION"',
  );
  expect(await snapshot()).toEqual(before);
  await other.goto("/en/profile");
  await other.locator('[name="sessionMinutes"]').fill("46");
  const current = await capture(other, 'form button[type="submit"]');
  const tampered = {
    ...current,
    body: current.body.replace(/[a-f0-9]{64}/g, "0".repeat(64)),
  };
  expect(tampered.body).not.toBe(current.body);
  expect(await replay(other, tampered)).toContain('"error":"STALE_SESSION"');
  expect(await snapshot()).toEqual(before);
  expect(await replay(other, current)).not.toContain('"error":"STALE_SESSION"');
  expect(
    (
      await sql(
        "SELECT session_minutes FROM fitness_profile WHERE user_id = (SELECT id FROM auth_user WHERE email=$1)",
        [fixtures().memberEmail],
      )
    )[0]?.session_minutes,
  ).toBe(46);
});

test("Back, Forward, resumed tabs and sign-out conceal previous account values", async ({
  page,
  context,
}) => {
  await page.goto("/en");
  await auth(page, false);
  await add(page, "98.765");
  await expect(page.locator("main li")).toContainText("98.765 kg");
  const inactive = await context.newPage();
  await inactive.goto("/en/profile/measurements");
  await expect(inactive.locator("main li")).toContainText("98.765 kg");
  const frozen = await context.newCDPSession(inactive);
  await frozen.send("Page.setWebLifecycleState", { state: "frozen" });
  await page
    .getByRole("navigation", { name: "Profile navigation" })
    .getByRole("link", { name: "Fitness profile", exact: true })
    .click();
  await expect(page.locator('[name="sessionMinutes"]')).toBeVisible();
  const other = await context.newPage();
  await other.goto("/en");
  await auth(other);
  await auth(other, true);
  await add(other, "67.89");
  await page.goBack();
  await expect(page.locator("main li")).toContainText("67.89 kg");
  await expect(page.getByText("98.765 kg", { exact: true })).not.toBeVisible();
  await page.goForward();
  await expect(page.locator('[name="sessionMinutes"]')).toBeVisible();
  await page.goBack();
  await expect(page.locator("main li")).toContainText("67.89 kg");
  await frozen.send("Page.setWebLifecycleState", { state: "active" });
  await inactive.bringToFront();
  await expect(inactive.getByRole("main")).toBeVisible();
  await expect(
    inactive.getByText("98.765 kg", { exact: true }),
  ).not.toBeVisible();
  await inactive
    .getByRole("navigation", { name: "Profile navigation" })
    .getByRole("link", { name: "Measurement history", exact: true })
    .click();
  await expect(inactive.locator("main li")).toContainText("67.89 kg");
  // Exercise the persisted page-restoration event even when Chromium elects
  // not to use BFCache for this no-store response.
  await inactive.evaluate(() =>
    dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
  );
  await expect(inactive.locator("main li")).toContainText("67.89 kg");
  await page
    .getByRole("navigation", { name: "Profile navigation" })
    .getByRole("link", { name: "Fitness profile", exact: true })
    .click();
  await expect(page.locator('[name="sessionMinutes"]')).toBeVisible();
  await auth(other);
  await page.goBack();
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
  await expect(page.locator("main li")).toHaveCount(0);
  await inactive.bringToFront();
  await expect(inactive.getByRole("main").getByRole("alert")).toBeVisible();
  await auth(other, false);
  await inactive.reload();
  await expect(inactive.locator("main li")).toContainText("98.765 kg");
  expect((await snapshot()).observations).toHaveLength(2);
  await page.goto("/en/exercises");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("[data-private-content]")).toHaveCount(0);
  await frozen.detach();
});

test("browser fractional seconds survive creation and unchanged correction exactly", async ({
  page,
}) => {
  await page.goto("/en");
  await auth(page, false);
  for (const fraction of ["100", "120", "123"]) {
    const instant = `2020-01-01T10:00:59.${fraction}Z`;
    await add(page, "80.123456", instant.slice(0, -1));
    const link = page
      .locator("main li")
      .filter({ has: page.locator(`time[datetime="${instant}"]`) })
      .getByRole("link");
    await link.click();
    const input = page.locator('[name="observedAt"]');
    await expect(input).toHaveValue(instant.slice(0, -1).replace(/0+$/, ""));
    await page.locator('button[value="save"]').click();
    await expect(page).toHaveURL(/measurements\?saved=1/);
    const rows = await sql(
      "SELECT value, observed_at, version FROM anthropometric_observation WHERE observed_at=$1",
      [instant],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.value).toBe("80.123456");
    expect((rows[0]?.observed_at as Date).toISOString()).toBe(instant);
    expect(rows[0]?.version).toBe(2);
  }
});
