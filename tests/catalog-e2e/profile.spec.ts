import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
const fixture = () =>
  JSON.parse(readFileSync("test-results/catalog-fixture.json", "utf8")) as {
    memberEmail: string;
    secondMemberEmail: string;
    password: string;
  };
async function login(page: Page, second = false) {
  const f = fixture();
  const response = await page.request.post("/api/auth/sign-in/email", {
    data: {
      email: second ? f.secondMemberEmail : f.memberEmail,
      password: f.password,
    },
    headers: { origin: "https://localhost:3443" },
  });
  expect(response.status()).toBe(200);
}
test("private profile routes deny anonymous reads and production QA remains unavailable", async ({
  page,
}) => {
  for (const path of [
    "/en/profile",
    "/az/profile/measurements",
    "/en/profile/measurements/new",
  ]) {
    await page.goto(path);
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
  }
  expect((await page.goto("/en/qa"))?.status()).toBe(404);
});
for (const locale of ["en", "az"] as const) {
  test(`${locale} ordinary user saves preferences and manages persisted observations`, async ({
    page,
  }) => {
    await login(page, locale === "az");
    const response = await page.goto(`/${locale}/profile`);
    expect(response?.headers()["cache-control"]).toContain("no-store");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      locale === "en" ? "Fitness profile" : "Fitnes profili",
    );
    await expect(
      page.getByRole("button", {
        name: locale === "en" ? "Save preferences" : "Seçimləri saxla",
        exact: true,
      }),
    ).toBeVisible();
    await expect(page.getByRole("main")).not.toContainText("Profile.");
    // Skipping stores no fabricated preferences and still allows measurements.
    await page
      .getByRole("link", {
        name:
          locale === "en"
            ? "Continue to measurements / skip setup"
            : "Ölçmələrə keç / quraşdırmanı ötür",
      })
      .click();
    await expect(page.locator("main li")).toHaveCount(0);
    await page.goto(`/${locale}/profile`);
    await page.locator('select[name="objective"]').selectOption("strength");
    await page.locator('input[name="equipment"][value="dumbbell"]').check();
    await page.locator('input[name="weeklyFrequency"]').fill("3");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByRole("status")).toBeVisible();
    await page.reload();
    await expect(page.locator('select[name="objective"]')).toHaveValue(
      "strength",
    );
    await expect(page.locator('input[value="dumbbell"]')).toBeChecked();
    await expect(page.locator('select[name="experience"]')).toHaveValue("");
    if (locale === "en")
      await page.screenshot({
        path: "test-results/profile-desktop.png",
        fullPage: true,
      });
    for (const [type, value, unit, time] of [
      ["weight", "100", "lb", "2020-01-02T10:00"],
      ["waist", "32", "in", "2020-01-02T10:00"],
    ]) {
      await page.goto(`/${locale}/profile/measurements/new`);
      await page.locator('select[name="type"]').selectOption(type!);
      await page.locator('input[name="value"]').fill(value!);
      await page.locator('select[name="unit"]').selectOption(unit!);
      await page.locator('input[name="observedAt"]').fill(time!);
      await page.locator('button[value="save"]').click();
      await expect(page).toHaveURL(
        new RegExp(`/${locale}/profile/measurements\\?saved=1`),
      );
    }
    await page.reload();
    await expect(page.locator("main li")).toHaveCount(2);
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "45.359 kg" : "45,359 kg",
    );
    const link = page
      .locator("main li")
      .filter({ hasText: locale === "en" ? "Body weight" : "Bədən çəkisi" })
      .getByRole("link");
    const href = await link.getAttribute("href");
    await link.click();
    await expect(page.locator('input[name="value"]')).toHaveValue("45.359237");
    await expect(page.locator('select[name="unit"]')).toHaveValue("kg");
    await page.locator('input[name="value"]').fill("46.123456");
    await page.locator('button[value="save"]').click();
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "46.123 kg" : "46,123 kg",
    );
    await page.goto(`/${locale}/profile`);
    await page.locator('select[name="units"]').selectOption("imperial");
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByRole("status")).toBeVisible();
    await page.goto(`/${locale}/profile/measurements`);
    await expect(page.locator("main")).toContainText("32 in");
    await page.goto(href!);
    // Display-unit changes do not mutate canonical storage or edit inputs.
    await expect(page.locator('input[name="value"]')).toHaveValue("46.123456");
    await page.locator('button[value="delete"]').click();
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
    await page.locator('input[name="confirm"]').check();
    await page.locator('button[value="delete"]').click();
    await expect(page).toHaveURL(/measurements\?saved=1/);
    await page.reload();
    await expect(page.locator("main li")).toHaveCount(1);
    await expect(page.locator("main")).not.toContainText(
      locale === "en" ? "Body weight" : "Bədən çəkisi",
    );
  });
}
test("two ordinary users cannot read another user's valid measurement URL", async ({
  page,
  browser,
}) => {
  await login(page);
  await page.goto("/en/profile/measurements");
  const href = await page
    .locator("main li")
    .first()
    .getByRole("link")
    .getAttribute("href");
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const other = await context.newPage();
  await login(other, true);
  await other.goto(`https://localhost:3443${href}`);
  await expect(other.getByRole("main").getByRole("alert")).toHaveText(
    "This observation is unavailable.",
  );
  await expect(other.locator('input[name="value"]')).toHaveCount(0);
  await page.goto(href!);
  await expect(page.locator('input[name="value"]')).toHaveValue("81.280000");
  await context.close();
});
test("profile and observation edits in stale tabs show conflicts and preserve the winning changes", async ({
  page,
  context,
}) => {
  await login(page);
  const stale = await context.newPage();
  await page.goto("/en/profile");
  await stale.goto("/en/profile");
  await page.locator('input[name="sessionMinutes"]').fill("45");
  await page.locator('form button[type="submit"]').click();
  await expect(page.getByRole("status")).toBeVisible();
  await stale.locator('input[name="sessionMinutes"]').fill("60");
  await stale.locator('form button[type="submit"]').click();
  await expect(stale.getByRole("main").getByRole("alert")).toContainText(
    "another tab",
  );
  await stale.reload();
  await expect(stale.locator('input[name="sessionMinutes"]')).toHaveValue("45");
  await page.goto("/en/profile/measurements");
  await page.locator("main li").first().getByRole("link").click();
  await expect(page.locator('input[name="value"]')).toHaveValue("81.280000");
  await stale.goto(page.url());
  await expect(stale.locator('input[name="value"]')).toHaveValue("81.280000");
  await page.locator('input[name="value"]').fill("82");
  await page.locator('button[value="save"]').click();
  await expect(page).toHaveURL(/measurements\?saved=1/);
  await stale.locator('input[name="confirm"]').check();
  await stale.locator('button[value="delete"]').click();
  await expect(stale.getByRole("main").getByRole("alert")).toContainText(
    "another tab",
  );
  await stale.reload();
  await expect(stale.locator('input[name="value"]')).toHaveValue("82.000000");
});
test("profile forms support phone layout, keyboard access and focusable server validation", async ({
  page,
}) => {
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/en/profile/measurements/new");
  await page.locator('input[name="value"]').fill("9999");
  await page.locator('input[name="observedAt"]').fill("2020-01-01T10:00");
  await page.locator('button[value="save"]').focus();
  await page.keyboard.press("Enter");
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toBeFocused();
  await expect(page.locator('input[name="value"]')).toHaveValue("9999");
  await expect(page.locator('input[name="observedAt"]')).toHaveValue(
    "2020-01-01T10:00",
  );
  await alert.getByRole("link").first().click();
  await expect(page.locator('input[name="value"]')).toBeFocused();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/profile-phone.png",
    fullPage: true,
  });
});
