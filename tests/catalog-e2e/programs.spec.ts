import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { createOTP } from "@better-auth/utils/otp";
import { base32 } from "@better-auth/utils/base32";
async function login(page: Page, second = false) {
  test.setTimeout(120000);
  const f = JSON.parse(
    readFileSync("test-results/catalog-fixture.json", "utf8"),
  ) as { memberEmail: string; secondMemberEmail: string; password: string };
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = await page.request.post("/api/auth/sign-in/email", {
      data: {
        email: second ? f.secondMemberEmail : f.memberEmail,
        password: f.password,
      },
      headers: { origin: "https://localhost:3443" },
    });
    if (r.status() === 429 && attempt < 2) {
      // Honor the real limiter's window. Never change auth limits or delete its rows.
      const wait = Math.min(
        60000,
        Math.max(1000, Number(r.headers()["x-retry-after"] ?? 60) * 1000),
      );
      await new Promise((resolve) => setTimeout(resolve, wait));
      continue;
    }
    expect(r.status()).toBe(200);
    return;
  }
}
async function create(page: Page, title: string, locale = "en") {
  await page.goto(`/${locale}/my-programs/new`);
  await page.locator('input[name="title"]').fill(title);
  await page
    .getByRole("button", {
      name: locale === "en" ? "Add day" : "Gün əlavə et",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", {
      name: locale === "en" ? "Save draft" : "Qaralamanı saxla",
      exact: true,
    })
    .click();
  await expect(page).toHaveURL(
    new RegExp(`/${locale}/my-programs/[a-f0-9-]+\\?saved=1`),
  );
  return page.url();
}
test("anonymous program library is public, empty search is honest, private routes deny access", async ({
  page,
}) => {
  await page.goto("/en/programs");
  await expect(
    page.getByRole("link", { name: "Isolated routine template" }),
  ).toBeVisible();
  await page.goto("/az/programs?q=no-matching-fixture");
  await expect(page.locator("main")).toContainText(
    "Uyğun dərc edilmiş proqram yoxdur",
  );
  await page.goto("/en/programs/isolated-routine-template");
  await expect(page.locator("main")).toContainText("AUTOMATED FIXTURE ONLY");
  await expect(page.locator("main")).toContainText(
    "Sign in with a verified account",
  );
  for (const path of [
    "/en/my-programs",
    "/az/my-programs/new",
    "/en/admin/programs",
  ]) {
    await page.goto(path);
    await expect(page.locator("main [role=alert]")).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
  }
});
for (const locale of ["en", "az"] as const)
  test(`${locale} creates, organizes, saves and reloads a persisted personal routine`, async ({
    page,
  }) => {
    await login(page, locale === "az");
    const url = await create(page, `Program ${randomUUID()}`, locale);
    const label = (en: string, az: string) => (locale === "en" ? en : az);
    await page
      .getByRole("button", {
        name: label("Add day", "Gün əlavə et"),
        exact: true,
      })
      .click();
    const days = page.locator("[data-program-day]");
    await days.nth(0).locator("input").first().fill("Upper A");
    await days.nth(1).locator("input").first().fill("Lower A");
    await days
      .nth(1)
      .getByRole("button", {
        name: label("Move up", "Yuxarı keçir"),
        exact: true,
      })
      .click();
    await page
      .getByRole("button", { name: label("Search", "Axtar"), exact: true })
      .click();
    await page
      .getByRole("button", {
        name: label("Add exercise", "Hərəkət əlavə et"),
        exact: true,
      })
      .first()
      .click();
    const entry = page.locator("[data-planned-exercise]").first();
    await entry
      .getByLabel(
        label("Planned sets (1–50)", "Planlaşdırılmış setlər (1–50)"),
        { exact: true },
      )
      .fill("3");
    await entry
      .getByLabel(
        label(
          "Target repetitions: minimum (1–1000)",
          "Hədəf təkrarlar: minimum (1–1000)",
        ),
        { exact: true },
      )
      .fill("6");
    await entry
      .getByLabel(
        label(
          "Target repetitions: maximum (1–1000)",
          "Hədəf təkrarlar: maksimum (1–1000)",
        ),
        { exact: true },
      )
      .fill("10");
    const originalName = await entry.locator("legend").textContent();
    await page
      .getByRole("button", {
        name: label("Add exercise", "Hərəkət əlavə et"),
        exact: true,
      })
      .nth(1)
      .click();
    const secondEntry = page.locator("[data-planned-exercise]").nth(1);
    const secondName = await secondEntry.locator("legend").textContent();
    expect(secondName).not.toBe(originalName);
    await secondEntry
      .getByLabel(
        label("Planned sets (1–50)", "Planlaşdırılmış setlər (1–50)"),
        { exact: true },
      )
      .fill("4");
    const moveUp = secondEntry.getByRole("button", {
      name: label("Move up", "Yuxarı keçir"),
      exact: true,
    });
    await moveUp.focus();
    await moveUp.press("Space");
    await page
      .getByRole("button", {
        name: label("Save draft", "Qaralamanı saxla"),
        exact: true,
      })
      .click();
    await expect(page.locator("[data-planned-exercise]")).toHaveCount(2);
    await page.reload();
    await expect(
      page.locator("[data-planned-exercise]").first().locator("legend"),
    ).toHaveText(secondName!);
    await expect(
      page.locator("[data-planned-exercise] input").first(),
    ).toHaveValue("4");
    await page
      .locator("[data-planned-exercise]")
      .first()
      .getByRole("button", {
        name: label("Remove exercise", "Hərəkəti sil"),
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: label("Save draft", "Qaralamanı saxla"),
        exact: true,
      })
      .click();
    await page.reload();
    await expect(page.locator("[data-planned-exercise]")).toHaveCount(1);
    await expect(days.nth(0).locator("input").first()).toHaveValue("Lower A");
    await expect(
      page.locator("[data-planned-exercise] input").first(),
    ).toHaveValue("3");
    await page
      .getByRole("button", {
        name: label("Duplicate", "Surət yarat"),
        exact: true,
      })
      .click();
    await expect(page).not.toHaveURL(url);
    await page.locator('input[name="title"]').fill("Independent copy");
    await page
      .getByRole("button", {
        name: label("Save draft", "Qaralamanı saxla"),
        exact: true,
      })
      .click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Independent copy",
    );
    await page.goto(url);
    await expect(page.locator('input[name="title"]')).not.toHaveValue(
      "Independent copy",
    );
    page.once("dialog", (dialog) => dialog.dismiss());
    await days
      .nth(1)
      .getByRole("button", {
        name: label("Remove day", "Günü sil"),
        exact: true,
      })
      .click();
    await expect(days).toHaveCount(2);
    page.once("dialog", (dialog) => dialog.accept());
    await days
      .nth(1)
      .getByRole("button", {
        name: label("Remove day", "Günü sil"),
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: label("Save draft", "Qaralamanı saxla"),
        exact: true,
      })
      .click();
    await page.reload();
    await expect(days).toHaveCount(1);
  });
test("adopts a published revision and edits a copy independently", async ({
  page,
}) => {
  await login(page);
  await page.goto("/en/programs/isolated-routine-template");
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Copy to my programs", exact: true })
    .click();
  await expect(page).toHaveURL(/my-programs\/[a-f0-9-]+\?saved=1/);
  await expect(
    page.locator("[data-planned-exercise] input").first(),
  ).toHaveValue("3");
  await expect(page.locator("main")).toContainText(
    "Independent copy from published template revision",
  );
  await page.locator('input[name="title"]').fill("My adopted copy");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await page.reload();
  await expect(page.locator('input[name="title"]')).toHaveValue(
    "My adopted copy",
  );
  await page.getByRole("button", { name: "Activate", exact: true }).click();
  await expect(page.locator("main")).toContainText("Active");
  await page.getByRole("checkbox", { name: /I intend to archive/ }).check();
  await page.getByRole("button", { name: "Archive", exact: true }).click();
  await page.reload();
  await expect(page.locator('input[name="title"]')).toHaveCount(0);
  await expect(page.locator("main")).toContainText("Archived");
  await page.getByRole("button", { name: "Duplicate", exact: true }).click();
  await expect(page.locator('input[name="title"]')).toHaveValue(
    "My adopted copy",
  );
  await page.goto("/en/programs/isolated-routine-template");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Isolated routine template",
  );
});
test("concurrent stale saves preserve winning changes", async ({
  page,
  context,
}) => {
  await login(page);
  const url = await create(page, "Concurrent original");
  const stale = await context.newPage();
  await stale.goto(url);
  await expect(stale.locator('input[name="title"]')).toBeVisible();
  await page.locator('input[name="title"]').fill("Winning title");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Winning title",
  );
  await stale.locator('input[name="title"]').fill("Lost title");
  await stale.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(stale.locator("main [role=alert]")).toContainText(
    "changed or is archived",
  );
  await stale.reload();
  await expect(stale.locator('input[name="title"]')).toHaveValue(
    "Winning title",
  );
});
test("foreign program URLs cannot be read by another authenticated user", async ({
  page,
  browser,
}) => {
  await login(page);
  const url = await create(page, "Private owner program");
  const c = await browser.newContext({ ignoreHTTPSErrors: true });
  const other = await c.newPage();
  await login(other, true);
  await other.goto(url);
  await expect(other.locator("main [role=alert]")).toHaveText(
    "This program is unavailable.",
  );
  await expect(other.locator('input[name="title"]')).toHaveCount(0);
  await c.close();
});
test("account switching conceals a stale private editor and rejects its form authority", async ({
  page,
}) => {
  await login(page);
  const url = await create(page, "Account A private draft");
  await page
    .locator('input[name="title"]')
    .fill("Must not be saved for account B");
  type Submission = {
    url: string;
    headers: Record<string, string>;
    body: string;
  };
  let captured!: (submission: Submission) => void;
  const submission = new Promise<Submission>((resolve) => {
    captured = resolve;
  });
  await page.route("**/en/my-programs/**", async (route) => {
    const request = route.request();
    if (request.method() !== "POST" || !request.headers()["next-action"])
      return route.continue();
    captured({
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
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  const stale = await submission;
  await expect(page.locator("main [role=alert]")).toBeVisible();
  await page.unroute("**/en/my-programs/**");
  await page.goto("/en");
  await page.request.post("/api/auth/sign-out", {
    data: {},
    headers: { origin: "https://localhost:3443" },
  });
  await login(page, true);
  // Replay the real captured action under the changed cookie jar, independently
  // of PrivateBoundary's successful concealment/reload of stale editor controls.
  const result = await page.evaluate(
    async (s) =>
      (
        await fetch(s.url, { method: "POST", headers: s.headers, body: s.body })
      ).text(),
    stale,
  );
  expect(result).toContain('"error":"STALE_SESSION"');
  await page.goto(url);
  await expect(page.locator('input[name="title"]')).toHaveCount(0);
  await login(page);
  await page.goto(url);
  await expect(page.locator('input[name="title"]')).toHaveValue(
    "Account A private draft",
  );
});
test("MFA staff authors, validates and publishes a bilingual template through the real interface", async ({
  page,
}) => {
  const f = JSON.parse(
    readFileSync("test-results/catalog-fixture.json", "utf8"),
  ) as { staffEmail: string; password: string; totpSecret: string };
  const signed = await page.request.post("/api/auth/sign-in/email", {
    data: { email: f.staffEmail, password: f.password },
    headers: { origin: "https://localhost:3443" },
  });
  expect(signed.status()).toBe(200);
  const code = await createOTP(
    new TextDecoder().decode(base32.decode(f.totpSecret)),
  ).totp();
  const mfa = await page.request.post("/api/auth/two-factor/verify-totp", {
    data: { code },
    headers: { origin: "https://localhost:3443" },
  });
  expect(mfa.status()).toBe(200);
  await page.goto("/en/admin/programs/new");
  // A saved incomplete template returns actionable publication failures while
  // preserving unsaved editor values. Check both existing localized contracts.
  await page.locator('input[name="title"]').fill("Readiness feedback fixture");
  await page.locator('input[name="slug"]').fill(`feedback-${randomUUID()}`);
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page).toHaveURL(/admin\/programs\/[a-f0-9-]+\?saved=1/);
  const feedbackUrl = page.url();
  for (const locale of ["en", "az"] as const) {
    await page.goto(feedbackUrl.replace("/en/", `/${locale}/`));
    await page.locator('input[name="title"]').fill("Unsaved retained title");
    await page.locator('input[name="confirmReview"]').check();
    await page.locator('button[value="publish"]').click();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Unsaved retained title",
    );
    await expect(page.locator("main [role=alert]")).toBeVisible();
    await expect(
      page.locator("main [role=status]").filter({
        hasText:
          locale === "en"
            ? "Add nonempty training days"
            : "boş olmayan məşq günləri əlavə edin",
      }),
    ).toBeVisible();
    await expect(page.locator("main")).toContainText(
      locale === "en"
        ? "Complete both languages including audience"
        : "hər iki dili tamamlayın",
    );
  }
  await page.goto("/en/admin/programs/new");
  await page.locator('input[name="title"]').fill("Staff authored program");
  const slug = `browser-${randomUUID()}`;
  await page.locator('input[name="slug"]').fill(slug);
  await page
    .getByRole("combobox", { name: "Declared objective", exact: true })
    .selectOption("general_fitness");
  await page
    .getByLabel("Editorial attribution and content provenance", { exact: true })
    .fill(
      "ISOLATED BROWSER TEST ONLY; no real editorial or scientific approval is claimed.",
    );
  for (const language of ["AZ", "EN"]) {
    const group = page.getByRole("group", { name: language, exact: true });
    await group
      .getByLabel("Public name", { exact: true })
      .fill(`Browser reviewed fixture ${language}`);
    await group
      .getByLabel("Description", { exact: true })
      .fill(
        "Isolated test description for browser authoring and database persistence only.",
      );
    await group
      .getByLabel("Intended audience", { exact: true })
      .fill("Disposable test accounts only.");
    await group
      .getByLabel("Limitations", { exact: true })
      .fill(
        "No real medical advice or programming suitability is claimed by these fixtures.",
      );
    await group
      .getByLabel(
        "Review notes (language, exercise references and programming claims)",
        { exact: true },
      )
      .fill(
        "AUTOMATED TEST ONLY: both languages, canonical exercise identities, target semantics and claims checked for test workflow purposes; not actual editorial approval.",
      );
  }
  await page.getByRole("button", { name: "Add day", exact: true }).click();
  await page
    .getByLabel("Azerbaijani day name", { exact: true })
    .fill("Bütün bədən");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page
    .getByRole("button", { name: "Add exercise", exact: true })
    .first()
    .click();
  const entry = page.locator("[data-planned-exercise]");
  await entry.getByLabel("Planned sets (1–50)", { exact: true }).fill("3");
  await entry
    .getByLabel("Target repetitions: minimum (1–1000)", { exact: true })
    .fill("6");
  await entry
    .getByLabel("Target repetitions: maximum (1–1000)", { exact: true })
    .fill("10");
  await page.getByRole("button", { name: "Save draft", exact: true }).click();
  await expect(page).toHaveURL(/admin\/programs\/[a-f0-9-]+\?saved=1/);
  await page
    .getByRole("button", { name: "Validate readiness", exact: true })
    .click();
  await expect(page.locator("main")).toContainText(
    "meets publication requirements",
  );
  await page
    .getByRole("checkbox", { name: /I have reviewed both languages/ })
    .check();
  await page
    .getByRole("button", { name: "Publish reviewed revision", exact: true })
    .click();
  await expect(page.locator("main")).toContainText("Published");
  await page.goto(`/en/programs/${slug}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Browser reviewed fixture EN",
  );
});
test("program details and editor fit phone layouts, and public content works without JavaScript", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await page.goto("/en/programs/isolated-routine-template");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.getByRole("checkbox").check();
  await page
    .getByRole("button", { name: "Copy to my programs", exact: true })
    .click();
  await expect(page.locator('input[name="title"]')).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/program-builder-phone.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({
    path: "test-results/program-builder-desktop.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
  const context = await browser.newContext({
    javaScriptEnabled: false,
    ignoreHTTPSErrors: true,
  });
  const publicPage = await context.newPage();
  await publicPage.goto(
    "https://localhost:3443/az/programs/isolated-routine-template",
  );
  await expect(publicPage.getByRole("heading", { level: 1 })).toHaveText(
    "Təcrid edilmiş rutin şablonu",
  );
  await context.close();
});
