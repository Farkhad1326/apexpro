import { expect, test } from "@playwright/test";

test("local QA access is unavailable in the production server", async ({
  request,
}) => {
  for (const locale of ["az", "en"]) {
    const response = await request.get(`/${locale}/qa`);
    expect(response.status()).toBe(404);
  }
});

test("root defaults to AZ, even with an English Accept-Language", async ({
  page,
}) => {
  await page.setExtraHTTPHeaders({ "Accept-Language": "en" });
  await page.goto("/");
  await expect(page).toHaveURL(/\/az$/);
});

test("root honors only a valid remembered locale", async ({
  context,
  page,
}) => {
  await context.addCookies([
    { name: "APEXPRO_LOCALE", value: "en", url: "http://127.0.0.1:3000" },
  ]);
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await context.addCookies([
    { name: "APEXPRO_LOCALE", value: "fr", url: "http://127.0.0.1:3000" },
  ]);
  await page.goto("/");
  await expect(page).toHaveURL(/\/az$/);
});

for (const [locale, metaTitle, headline, subhead] of [
  [
    "az",
    "Kinetik güc və telemetriya",
    "YÜK ALTINDA TAM DƏQİQLİK.",
    "Strukturlaşdırılmış baza güc blokları, dəqiq yük proqressiyası və canlı Epley 1RM telemetriyası.",
  ],
  [
    "en",
    "Kinetic strength & telemetry",
    "PRECISION UNDER LOAD.",
    "Structured heavy compound blocks, calibrated load progression, and live Epley 1RM telemetry.",
  ],
] as const) {
  test(`${locale} renders localized HTML and metadata without browser errors`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    const response = await page.goto(`/${locale}`);
    expect(response?.status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(headline);
    await expect(page.locator('[data-slot="hero-subhead"]')).toHaveText(
      subhead,
    );
    await expect(page).toHaveTitle(`APEXPRO | ${metaTitle}`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `http://localhost:3000/${locale}`,
    );
    await expect(page.locator('link[hreflang="az"]')).toHaveAttribute(
      "href",
      "http://localhost:3000/az",
    );
    await expect(page.locator('link[hreflang="en"]')).toHaveAttribute(
      "href",
      "http://localhost:3000/en",
    );
    await page
      .getByRole("link", {
        name: locale === "az" ? "English" : "Azərbaycan dili",
        exact: true,
      })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`/${locale === "az" ? "en" : "az"}$`),
    );
    await expect(page.locator('[data-slot="hero-subhead"]')).toHaveText(
      locale === "az"
        ? "Structured heavy compound blocks, calibrated load progression, and live Epley 1RM telemetry."
        : "Strukturlaşdırılmış baza güc blokları, dəqiq yük proqressiyası və canlı Epley 1RM telemetriyası.",
    );
    await page.goto("/");
    await expect(page).toHaveURL(
      new RegExp(`/${locale === "az" ? "en" : "az"}$`),
    );
    expect(errors).toEqual([]);
  });
}

for (const path of [
  "/fr",
  "/fr/exercises",
  "/az/unknown",
  "/en/unknown",
  "/unknown.txt",
]) {
  test(`${path} returns 404`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page).toHaveURL(new RegExp(`${path.replaceAll(".", "\\.")}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      path.startsWith("/en/") ? "Page not found" : "Səhifə tapılmadı",
    );
    await expect(
      page.getByRole("link", { name: /Return home|Ana səhifəyə qayıt/ }),
    ).toBeVisible();
    expect(errors).toEqual([]);
    await page
      .getByRole("link", { name: /Return home|Ana səhifəyə qayıt/ })
      .click();
    await expect(page).toHaveURL(path.startsWith("/en/") ? /\/en$/ : /\/az$/);
  });
}

test("keyboard skip link and reduced-motion baseline work", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/az");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Əsas məzmuna keç" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await expect(page.getByRole("main")).toHaveCSS(
    "--motion-standard",
    /^0(?:ms|s)$/,
  );
});

for (const locale of ["az", "en"] as const) {
  test(`${locale} dotted unknown path preserves the localized 404`, async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const response = await page.goto(`/${locale}/missing.txt`);
    expect(response?.status()).toBe(404);
    await expect(page).toHaveURL(new RegExp(`/${locale}/missing\\.txt$`));
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      locale === "en" ? "Page not found" : "Səhifə tapılmadı",
    );
    await page
      .getByRole("link", { name: /Return home|Ana səhifəyə qayıt/ })
      .click();
    await expect(page).toHaveURL(new RegExp(`/${locale}$`));
    expect(errors).toEqual([]);
  });
}

test("framework static assets bypass locale routing", async ({
  page,
  request,
}) => {
  await page.goto("/en");
  const assetPath = await page
    .locator('script[src^="/_next/static/"]')
    .first()
    .getAttribute("src");
  if (!assetPath) throw new Error("Expected a Next.js static script");
  const response = await request.get(assetPath, { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toMatch(/javascript/);
  expect(response.headers()["location"]).toBeUndefined();
  expect(response.headers()["link"]).toBeUndefined();
});

test("localized content remains available without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3000/en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "PRECISION UNDER LOAD.",
  );
  await expect(page.locator('[data-slot="hero-subhead"]')).toHaveText(
    "Structured heavy compound blocks, calibrated load progression, and live Epley 1RM telemetry.",
  );
  await page
    .getByRole("link", { name: "Azərbaycan dili", exact: true })
    .click();
  await expect(page.locator('[data-slot="hero-subhead"]')).toHaveText(
    "Strukturlaşdırılmış baza güc blokları, dəqiq yük proqressiyası və canlı Epley 1RM telemetriyası.",
  );
  await context.close();
});

test("SEO endpoints list public launch pages and exclude management", async ({
  request,
}) => {
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["location"]).toBeUndefined();
  expect(sitemap.headers()["link"]).toBeUndefined();
  const xml = await sitemap.text();
  expect(xml).toContain("http://localhost:3000/az");
  expect(xml).toContain("http://localhost:3000/en");
  expect(xml).toContain("http://localhost:3000/az/exercises");
  expect(xml).toContain("http://localhost:3000/en/exercises");
  expect(xml).toContain("http://localhost:3000/az/programs");
  expect(xml).toContain("http://localhost:3000/en/programs");
  expect(xml).not.toContain("admin");
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(robots.headers()["location"]).toBeUndefined();
  expect(robots.headers()["link"]).toBeUndefined();
  expect(await robots.text()).toContain(
    "Sitemap: http://localhost:3000/sitemap.xml",
  );
});
