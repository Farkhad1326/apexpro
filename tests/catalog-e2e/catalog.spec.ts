import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { createOTP } from "@better-auth/utils/otp";
import { base32 } from "@better-auth/utils/base32";
import { expect, test, type Page } from "@playwright/test";

const fixture = () =>
  JSON.parse(readFileSync("test-results/catalog-fixture.json", "utf8")) as {
    staffEmail: string;
    memberEmail: string;
    password: string;
    totpSecret: string;
  };
async function login(page: Page, staff: boolean) {
  const f = fixture();
  const response = await page.request.post("/api/auth/sign-in/email", {
    data: { email: staff ? f.staffEmail : f.memberEmail, password: f.password },
    headers: { origin: "https://localhost:3443" },
  });
  expect(response.status()).toBe(200);
  if (staff) {
    expect(await response.json()).toMatchObject({ twoFactorRedirect: true });
    const code = await createOTP(
      new TextDecoder().decode(base32.decode(f.totpSecret)),
    ).totp();
    expect(
      (
        await page.request.post("/api/auth/two-factor/verify-totp", {
          data: { code },
          headers: { origin: "https://localhost:3443" },
        })
      ).status(),
    ).toBe(200);
  }
}
for (const [locale, title, name] of [
  ["en", "Exercise library", "Goblet squat"],
  ["az", "Hərəkət kitabxanası", "Sinə önündə yüklə çömbəlmə"],
] as const) {
  test(`${locale} browses, filters and opens real localized exercise content`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/exercises`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    if (locale === "en")
      await page.screenshot({
        path: "test-results/catalog-desktop.png",
        fullPage: true,
      });
    await page.locator('select[name="equipment"]').selectOption("kettlebell");
    await page.getByRole("button").click();
    await expect(page).toHaveURL(/equipment=kettlebell/);
    await expect(page.getByRole("heading", { level: 2 })).toHaveCount(1);
    await page
      .getByRole("heading", { level: 2 })
      .getByRole("link", { name, exact: true })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name);
    await expect(page.locator("article ol li")).toHaveCount(3);
    await expect(page.locator("article img")).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
  });
}
test("search, combined filters, empty and invalid query states are shareable", async ({
  page,
}) => {
  await page.goto("/en/exercises");
  await page.getByLabel("Exercise name", { exact: true }).fill("Push");
  await page.locator('select[name="muscle"]').selectOption("pectoralis-major");
  await page.locator('select[name="tracking"]').selectOption("reps");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Push-up");
  await page.reload();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Push-up");
  await page.goto("/en/exercises?q=does-not-exist");
  await expect(
    page.getByRole("heading", { name: "No exercises found" }),
  ).toBeVisible();
  await page.goto("/az/exercises?page=-1");
  await expect(page.getByRole("main").getByRole("alert")).toBeVisible();
});
test("pagination keeps bounded results and the query across navigation", async ({
  page,
}) => {
  await page.goto("/en/exercises?q=Page+exercise");
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(12);
  await page.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByRole("heading", { level: 2 })).toHaveCount(2);
  await expect(page.getByLabel("Exercise name", { exact: true })).toHaveValue(
    "Page exercise",
  );
});
test("drafts and archives remain unavailable through direct public URLs", async ({
  page,
}) => {
  for (const locale of ["az", "en"])
    for (const slug of ["hidden-draft", "hidden-archive"]) {
      const response = await page.goto(`/${locale}/exercises/${slug}`);
      expect(response?.status()).toBe(404);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        locale === "en" ? "Page not found" : "Səhifə tapılmadı",
      );
    }
});
test("anonymous and ordinary users cannot access management content", async ({
  page,
}) => {
  await page.goto("/en/admin/exercises");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Sign in",
  );
  // Leave the private document before login so its account-change reload
  // cannot race the following navigation to the permission-denied page.
  await page.goto("/en");
  await login(page, false);
  await page.goto("/en/admin/exercises/new");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "permission",
  );
  await expect(page.locator('input[name="code"]')).toHaveCount(0);
});
test("MFA administrator creates, edits, validates, publishes and archives through the UI", async ({
  page,
  browser,
}) => {
  await login(page, true);
  await page.goto("/en/admin/exercises/new");
  const code = `browser-${randomUUID()}`;
  await page.getByLabel("Stable exercise code", { exact: true }).fill(code);
  await page.getByLabel("Canonical slug", { exact: true }).fill(code);
  for (const [locale, name] of [
    ["az", "Sınaq çömbəlməsi"],
    ["en", "Browser squat"],
  ]) {
    await page.locator(`input[name="${locale}.name"]`).fill(name!);
    await page
      .locator(`textarea[name="${locale}.description"]`)
      .fill(
        locale === "az"
          ? "İzolyasiya edilmiş brauzer sınağı üçün hərəkət."
          : "Isolated browser workflow fixture.",
      );
    await page
      .locator(`textarea[name="${locale}.instructions"]`)
      .fill(
        locale === "az"
          ? "Rahat duruş seçin.\nNəzarətlə çömbəlib qalxın."
          : "Choose a comfortable stance.\nSquat and return with control.",
      );
    await page
      .locator(`textarea[name="${locale}.cautions"]`)
      .fill(
        locale === "az" ? "Ağrı hiss etsəniz dayanın." : "Stop if pain occurs.",
      );
    await page.locator(`input[name="${locale}.approved"]`).check();
  }
  await page
    .locator('select[name="muscle.quadriceps"]')
    .selectOption("primary");
  await page
    .getByLabel("Provenance and review notes")
    .fill(
      "Automated isolated test fixture approval only; no clinical or production editorial review claimed.",
    );
  await page
    .locator('textarea[name="sources"]')
    .fill(
      "https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/",
    );
  await page.locator('input[name="editorialApproved"]').check();
  await page.getByRole("button", { name: "Save draft changes" }).click();
  await expect(page.getByText("Changes saved.", { exact: true })).toBeVisible();
  const adminUrl = page.url();
  await page.locator('input[name="en.name"]').fill("Browser squat reviewed");
  await page.getByRole("button", { name: "Save draft changes" }).click();
  await expect(page.locator('input[name="en.name"]')).toHaveValue(
    "Browser squat reviewed",
  );
  await page.getByRole("button", { name: "Validate saved content" }).click();
  await expect(
    page.getByText("Saved content meets publication requirements."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Publish saved content" }).click();
  await expect(
    page.getByRole("button", { name: "Archive exercise" }),
  ).toBeVisible();
  const context = await browser.newContext({ ignoreHTTPSErrors: true });
  const publicPage = await context.newPage();
  await publicPage.goto(`https://localhost:3443/en/exercises/${code}`);
  await expect(publicPage.getByRole("heading", { level: 1 })).toHaveText(
    "Browser squat reviewed",
  );
  await publicPage.goto(`https://localhost:3443/az/exercises/${code}`);
  await expect(publicPage.getByRole("heading", { level: 1 })).toHaveText(
    "Sınaq çömbəlməsi",
  );
  await page.goto(adminUrl);
  await page.getByRole("button", { name: "Archive exercise" }).click();
  await expect(
    page.getByRole("button", { name: "Archive exercise" }),
  ).toHaveCount(0);
  await expect(page.getByText(/^Archived · Version/)).toBeVisible();
  await publicPage.reload();
  await expect(publicPage.getByRole("heading", { level: 1 })).toHaveText(
    "Səhifə tapılmadı",
  );
  await context.close();
});
test("catalog remains usable at phone width and without browser JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({
    ignoreHTTPSErrors: true,
    javaScriptEnabled: false,
    viewport: { width: 375, height: 812 },
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto("https://localhost:3443/en/exercises");
  await page.screenshot({
    path: "test-results/catalog-mobile.png",
    fullPage: true,
  });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Exercise library",
  );
  await page.getByLabel("Exercise name", { exact: true }).fill("Push");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Push-up");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await context.close();
});
