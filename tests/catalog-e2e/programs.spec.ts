import pg from "pg";
import { assertSafeTestDatabase } from "@/lib/database-safety";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { createOTP } from "@better-auth/utils/otp";
import { base32 } from "@better-auth/utils/base32";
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

async function observeSubmission(page: Page) {
  await page.evaluate(() => {
    document.addEventListener(
      "submit",
      (event) => {
        const button = (event as SubmitEvent)
          .submitter as HTMLButtonElement | null;
        const form = event.target as HTMLFormElement;
        document.documentElement.dataset.submission = JSON.stringify({
          text: button?.textContent?.trim(),
          value: button?.value,
          owner: button?.form === form,
          operation: form.dataset.programOperation,
          buttons: form.querySelectorAll('button[type="submit"]').length,
        });
      },
      true,
    );
  });
}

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
  await expect(page.locator('input[name="title"]')).toHaveCount(1);
  await expect(page.locator('input[name="title"]')).toBeEnabled();
  return page.url();
}
for (const locale of ["az", "en"] as const)
  test(`${locale} forged duplication marker gives only neutral saved-program feedback`, async ({
    page,
  }) => {
    await login(page, locale === "az");
    const url = await create(page, `Forged marker ${randomUUID()}`, locale);
    const before = await sql(
      "SELECT id, status, version FROM training_program ORDER BY id",
    );
    await page.goto(url + "&completed=duplicate");
    await expect(
      page.getByRole("status").filter({
        hasText:
          locale === "en"
            ? "Saved program ready to edit."
            : "Saxlanmış proqram redaktə üçün hazırdır.",
      }),
    ).toBeVisible();
    await expect(page.locator("main")).not.toContainText(
      locale === "en"
        ? "Independent program copy created."
        : "Proqramın müstəqil surəti yaradıldı.",
    );
    expect(
      await sql("SELECT id, status, version FROM training_program ORDER BY id"),
    ).toEqual(before);
  });
for (const locale of ["az", "en"] as const)
  test(`${locale} visible personal action buttons submit their own intent`, async ({
    page,
  }) => {
    await login(page, locale === "az");
    const labels =
      locale === "az"
        ? {
            activate: "Aktivləşdir",
            duplicate: "Surət yarat",
            archive: "Arxivləşdir",
          }
        : { activate: "Activate", duplicate: "Duplicate", archive: "Archive" };
    for (const intent of ["activate", "duplicate", "archive"] as const) {
      await create(page, `Intent routing fixture ${intent}`, locale);
      await page.reload();
      const button = page.getByRole("button", {
        name: labels[intent],
        exact: true,
      });
      const form = button.locator("xpath=ancestor::form");
      await expect(form).toHaveCount(1);
      await expect(form.locator("form")).toHaveCount(0);
      if (intent === "archive")
        await expect(
          form.locator('input[name="confirmArchive"]'),
        ).not.toBeChecked();
      else
        await expect(form.locator('input[name="confirmArchive"]')).toHaveCount(
          0,
        );
      await expect(form.locator('button[type="submit"]')).toHaveCount(1);
      await observeSubmission(page);
      await expect(button).toHaveAttribute("type", "submit");
      await expect(button).toHaveAttribute("name", "intent");
      await expect(button).toHaveAttribute("value", intent);
      const ownership = await button.evaluate((element) => {
        const control = element as HTMLButtonElement;
        return {
          ownForm: control.form === control.closest("form"),
          formActionOverride: control.hasAttribute("formaction"),
        };
      });
      expect(ownership).toEqual({ ownForm: true, formActionOverride: false });

      let safeError: string | null = null;
      let safeReason: string | null = null;
      // Buffer only the disposable action response before browser navigation can
      // discard it. Forward the request unchanged and return the same response.
      await page.route("**/my-programs/**", async (route) => {
        if (!route.request().headers()["next-action"]) {
          await route.continue();
          return;
        }
        const upstream = await route.fetch();
        const payload = await upstream.text();
        safeError = /"error":"([A-Z_]+)"/.exec(payload)?.[1] ?? null;
        safeReason = /"reason":"([a-zA-Z]+)"/.exec(payload)?.[1] ?? null;
        await route.fulfill({ response: upstream });
      });
      const responsePromise = page.waitForResponse((response) => {
        const request = response.request();
        return (
          request.method() === "POST" &&
          !!request.headers()["next-action"] &&
          new URL(request.url()).pathname.includes("/my-programs/")
        );
      });
      await button.click();
      const native = JSON.parse(
        (await page.locator("html").getAttribute("data-submission")) ?? "{}",
      );
      expect(native).toEqual({
        text: labels[intent],
        value: intent,
        owner: true,
        operation: intent,
        buttons: 1,
      });
      const response = await responsePromise;
      await page.unrouteAll({ behavior: "wait" });
      const request = response.request();
      const body = request.postDataBuffer();
      if (!body) throw new Error("Missing action request body");
      const submitted = await new Response(new Uint8Array(body), {
        headers: { "content-type": request.headers()["content-type"] ?? "" },
      }).formData();
      const intents = [...submitted.entries()]
        .filter(([key]) => /(?:^|_)intent$/.test(key))
        .map(([, value]) =>
          typeof value === "string" &&
          ["activate", "duplicate", "archive"].includes(value)
            ? value
            : "unexpected",
        );
      expect(intents).toEqual([intent]);
      expect(
        submitted.has("1_confirmArchive") || submitted.has("_1_confirmArchive"),
      ).toBe(false);
      expect(response.status()).toBe(200);
      expect(safeReason).toBe(
        intent === "archive"
          ? "confirmation"
          : intent === "activate"
            ? "emptyDay"
            : null,
      );
      // The empty fixture cannot activate; unconfirmed archive is rejected by the action.
      expect(safeError).toBe(
        intent === "duplicate" ? null : "VALIDATION_FAILED",
      );
      if (intent === "activate") {
        await form.evaluate((element) => {
          const field = document.createElement("input");
          field.type = "hidden";
          field.name = "intent";
          field.value = "archive";
          element.append(field);
          const consent = document.createElement("input");
          consent.type = "hidden";
          consent.name = "confirmArchive";
          consent.value = "on";
          element.append(consent);
        });
        let tamperedReason: string | null = null;
        await page.route("**/my-programs/**", async (route) => {
          if (!route.request().headers()["next-action"])
            return route.continue();
          const response = await route.fetch();
          tamperedReason =
            /"reason":"([a-zA-Z]+)"/.exec(await response.text())?.[1] ?? null;
          await route.fulfill({ response });
        });
        const tamperedResult = page.waitForResponse(
          (response) => !!response.request().headers()["next-action"],
        );
        await button.click();
        await tamperedResult;
        await page.unrouteAll({ behavior: "wait" });
        expect(tamperedReason).toBe("emptyDay");
        await expect(form.getByRole("alert")).toContainText(
          locale === "en" ? "every training day" : "Hər məşq gününə",
        );
        const id = new URL(page.url()).pathname.split("/").at(-1)!;
        expect(
          await sql(
            "SELECT status, version FROM training_program WHERE id=$1",
            [id],
          ),
        ).toEqual([{ status: "draft", version: 1 }]);
      }
    }
  });
for (const locale of ["az", "en"] as const)
  test(`${locale} activates an ordinary personal Goblet Squat program after three saves`, async ({
    page,
  }) => {
    await login(page, locale === "az");
    const url = await create(page, "APEXPRO PPL — Manual QA", locale);
    await page
      .getByRole("button", {
        name: locale === "en" ? "Activate" : "Aktivləşdir",
        exact: true,
      })
      .click();
    await expect(page.locator("main [role=alert]")).toContainText(
      locale === "en" ? "every training day" : "Hər məşq gününə",
    );
    await page.locator("[data-program-day] input").first().fill("Legs A");
    await page.locator('button[value="save"]').click();
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "Revision 2" : "Versiya 2",
    );
    // Wait for React to retire the pending editor, not merely stream the new header.
    await expect(page.locator('input[name="title"]')).toHaveCount(1);
    await expect(page.locator('input[name="title"]')).toBeEnabled();
    await page
      .locator("select")
      .filter({ has: page.locator('option[value="hypertrophy"]') })
      .selectOption("hypertrophy");
    await page
      .getByLabel(locale === "en" ? "Search" : "Axtar", { exact: true })
      .fill(locale === "en" ? "Goblet" : "Sinə önündə yüklə çömbəlmə");
    await page
      .getByRole("button", {
        name: locale === "en" ? "Search" : "Axtar",
        exact: true,
      })
      .click();
    await page
      .getByRole("button", {
        name: locale === "en" ? "Add exercise" : "Hərəkət əlavə et",
        exact: true,
      })
      .first()
      .click();
    const entry = page.locator("[data-planned-exercise]");
    const inputs = entry.locator('input[type="number"]');
    for (const [index, value] of ["3", "8", "12", "16", "120", "2"].entries())
      await inputs.nth(index).fill(value);
    await entry.locator("select").selectOption("kg");
    await page.locator('button[value="save"]').click();
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "Revision 3" : "Versiya 3",
    );
    await page.reload();
    const id = new URL(url).pathname.split("/").at(-1)!;
    const before = await sql(
      "SELECT p.status, p.version, e.exercise_version, e.tracking, e.sets, e.reps_min, e.reps_max, e.load, e.load_unit, e.rest_seconds, e.target_rir, e.duration_seconds, e.distance_meters, e.assistance FROM training_program p JOIN program_revision r ON r.program_id=p.id AND r.version=p.version JOIN planned_exercise e ON e.revision_id=r.id WHERE p.id=$1",
      [id],
    );
    expect(before).toMatchObject([
      {
        status: "draft",
        version: 3,
        exercise_version: 4,
        tracking: "load_reps",
        duration_seconds: null,
        distance_meters: null,
        assistance: null,
      },
    ]);
    // Native Enter in the editor cannot invoke a lifecycle form.
    await page.locator('input[name="title"]').press("Enter");
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "Draft" : "Qaralama",
    );
    await page.reload();
    await page.locator('button[value="archive"]').click();
    await expect(page.locator("main [role=alert]")).toContainText(
      locale === "en" ? "Confirm that" : "təsdiqləyin",
    );
    await page
      .locator('input[name="title"]')
      .fill("Unsaved title retained across activation");
    await observeSubmission(page);
    const activate = page.getByRole("button", {
      name: locale === "en" ? "Activate" : "Aktivləşdir",
      exact: true,
    });
    const requestPromise = page.waitForRequest(
      (request) =>
        request.method() === "POST" && !!request.headers()["next-action"],
    );
    let release!: () => void;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    let actionResult = "";
    let lifecycleRequests = 0;
    await page.route("**/my-programs/**", async (route) => {
      if (!route.request().headers()["next-action"]) return route.continue();
      lifecycleRequests++;
      await held;
      const response = await route.fetch();
      actionResult = response.headers()["x-action-redirect"] ?? "";
      await route.fulfill({ response });
    });
    if (locale === "en") {
      await activate.focus();
      await activate.press("Space");
    } else await activate.click();
    const activationRequest = await requestPromise;
    for (const operation of ["activate", "duplicate", "archive"])
      await expect(page.locator(`button[value="${operation}"]`)).toBeDisabled();
    // Repeated clicks and keyboard activation during the held request must not
    // queue a second mutation or dispatch a different lifecycle operation.
    await page.locator("[data-program-operation]").evaluateAll((forms) => {
      for (let repeat = 0; repeat < 3; repeat++)
        for (const form of forms)
          form
            .querySelector<HTMLButtonElement>('button[type="submit"]')!
            .click();
    });
    await activate.press("Enter");
    release();
    expect(activationRequest.postData()).toContain("activate");
    expect(activationRequest.postData()).not.toContain("archive");
    const native = JSON.parse(
      (await page.locator("html").getAttribute("data-submission")) ?? "{}",
    );
    expect(native).toMatchObject({
      value: "activate",
      owner: true,
      operation: "activate",
      buttons: 1,
    });
    await expect(page.locator("main [role=alert]")).toHaveCount(0);
    await expect(
      page.getByRole("status").filter({
        hasText:
          locale === "en"
            ? "Program activated successfully."
            : "Proqram uğurla aktivləşdirildi.",
      }),
    ).toBeVisible();
    await page.unrouteAll({ behavior: "wait" });
    expect(lifecycleRequests).toBe(1);
    expect(actionResult).toContain("completed=activate");
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Unsaved title retained across activation",
    );
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "Active" : "Aktiv",
    );
    await page.reload();
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "Revision 4" : "Versiya 4",
    );
    for (const [index, value] of ["3", "8", "12", "16", "120", "2"].entries())
      await expect(inputs.nth(index)).toHaveValue(value);
    expect(page.url()).toBe(url + "&completed=activate");
    const after = await sql(
      "SELECT p.status, p.version, e.exercise_version, e.tracking, e.sets, e.reps_min, e.reps_max, e.load, e.load_unit, e.rest_seconds, e.target_rir, e.duration_seconds, e.distance_meters, e.assistance FROM training_program p JOIN program_revision r ON r.program_id=p.id AND r.version=p.version JOIN planned_exercise e ON e.revision_id=r.id WHERE p.id=$1",
      [id],
    );
    expect(after).toEqual(
      before.map((row) => ({ ...row, status: "active", version: 4 })),
    );
    await test.info().attach("persisted-activation", {
      body: JSON.stringify({
        locale,
        native,
        actionResult,
        lifecycleRequests,
        before,
        after,
      }),
      contentType: "application/json",
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const duplicate = page.getByRole("button", {
      name: locale === "en" ? "Duplicate" : "Surət yarat",
      exact: true,
    });
    await duplicate.focus();
    await duplicate.press("Enter");
    await expect(page).not.toHaveURL(url + "&completed=activate");
    await expect(
      page.getByRole("status").filter({
        hasText:
          locale === "en"
            ? "Saved program ready to edit."
            : "Saxlanmış proqram redaktə üçün hazırdır.",
      }),
    ).toBeVisible();
    const copyId = new URL(page.url()).pathname.split("/").at(-1)!;
    expect(
      await sql("SELECT status, version FROM training_program WHERE id=$1", [
        copyId,
      ]),
    ).toEqual([{ status: "draft", version: 1 }]);
    const consent = page.locator('input[name="confirmArchive"]');
    await consent.focus();
    await consent.press("Enter");
    await expect(page.locator("main [role=alert]")).toHaveCount(0);
    await consent.check();
    await page
      .getByRole("button", {
        name: locale === "en" ? "Archive" : "Arxivləşdir",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("status").filter({
        hasText:
          locale === "en"
            ? "Program archived successfully."
            : "Proqram uğurla arxivləşdirildi.",
      }),
    ).toBeVisible();
    expect(
      await sql("SELECT status, version FROM training_program WHERE id=$1", [
        copyId,
      ]),
    ).toEqual([{ status: "archived", version: 2 }]);
    expect(
      await sql("SELECT status, version FROM training_program WHERE id=$1", [
        id,
      ]),
    ).toEqual([{ status: "active", version: 4 }]);
    // Prepare another activation, then save local edits without reloading.
    await page.goto(url);
    await page
      .locator('input[name="title"]')
      .fill("Before immediate-save activation");
    await page.locator('button[value="save"]').click();
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "Revision 5" : "Versiya 5",
    );
    await expect(page.locator('input[name="title"]')).toHaveCount(1);
    await expect(page.locator('input[name="title"]')).toBeEnabled();
    await page
      .locator('input[name="title"]')
      .fill("Saved without reload after activation");
    await page.locator('button[value="activate"]').click();
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "Revision 6" : "Versiya 6",
    );
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Saved without reload after activation",
    );
    await page.locator('button[value="save"]').click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Saved without reload after activation",
    );
    await expect(page.locator('input[name="title"]')).toHaveCount(1);
    await expect(page.locator('input[name="title"]')).toBeEnabled();
    expect(
      await sql(
        "SELECT p.status, p.version, r.title FROM training_program p JOIN program_revision r ON r.program_id=p.id AND r.version=p.version WHERE p.id=$1",
        [id],
      ),
    ).toEqual([
      {
        status: "draft",
        version: 7,
        title: "Saved without reload after activation",
      },
    ]);
    await page.reload();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Saved without reload after activation",
    );
  });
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
  await stale.getByRole("button", { name: "Activate", exact: true }).click();
  await expect(
    stale.locator('form[data-program-operation="activate"] [role=alert]'),
  ).toContainText("changed or is archived");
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
test("personal activation authority rejects expired and switched sessions; staff cannot view another owner's draft", async ({
  page,
}) => {
  await login(page);
  const url = await create(page, "Lifecycle authority fixture");
  const id = new URL(url).pathname.split("/").at(-1)!;
  const requestPromise = page.waitForRequest(
    (request) => !!request.headers()["next-action"],
  );
  await page.getByRole("button", { name: "Activate", exact: true }).click();
  const request = await requestPromise;
  await expect(page.locator("main [role=alert]")).toContainText(
    "every training day",
  );
  const submission = {
    url: request.url(),
    body: request.postData()!,
    headers: {
      "next-action": request.headers()["next-action"]!,
      "content-type": request.headers()["content-type"]!,
      origin: "https://localhost:3443",
    },
  };
  const f = JSON.parse(
    readFileSync("test-results/catalog-fixture.json", "utf8"),
  ) as {
    memberEmail: string;
    staffEmail: string;
    password: string;
    totpSecret: string;
  };
  await page.goto("/en");
  await sql(
    "UPDATE auth_session SET expires_at=now()-interval '1 minute' WHERE user_id=(SELECT id FROM auth_user WHERE email=$1)",
    [f.memberEmail],
  );
  const replay = async () =>
    (
      await page.request.post(submission.url, {
        data: submission.body,
        headers: submission.headers,
      })
    ).text();
  expect(await replay()).toContain('"error":"STALE_SESSION"');
  await login(page, true);
  expect(await replay()).toContain('"error":"STALE_SESSION"');
  await page.goto(url);
  await expect(page.locator("main [role=alert]")).toHaveText(
    "This program is unavailable.",
  );
  await page.goto("/en");
  const signed = await page.request.post("/api/auth/sign-in/email", {
    data: { email: f.staffEmail, password: f.password },
    headers: { origin: "https://localhost:3443" },
  });
  expect(signed.status()).toBe(200);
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
  await page.goto(url);
  await expect(page.locator("main [role=alert]")).toHaveText(
    "This program is unavailable.",
  );
  expect(
    await sql("SELECT status, version FROM training_program WHERE id=$1", [id]),
  ).toEqual([{ status: "draft", version: 1 }]);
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
  // Reauthenticate from a public document so PrivateBoundary's intentional
  // account-change reload cannot race the next private navigation.
  await page.goto("/en");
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

async function waitForAuthLimit(
  response:
    | import("@playwright/test").APIResponse
    | import("@playwright/test").Response,
) {
  const seconds = Number(response.headers()["x-retry-after"] ?? 10);
  await new Promise((resolve) =>
    setTimeout(resolve, Math.min(60000, Math.max(1000, seconds * 1000))),
  );
}

async function staffLogin(page: Page) {
  test.setTimeout(120000);
  const fixture = JSON.parse(
    readFileSync("test-results/catalog-fixture.json", "utf8"),
  ) as { staffEmail: string; password: string; totpSecret: string };
  for (const path of ["sign-in/email", "two-factor/verify-totp"]) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const code = await createOTP(
        new TextDecoder().decode(base32.decode(fixture.totpSecret)),
      ).totp();
      const response = await page.request.post("/api/auth/" + path, {
        data:
          path === "sign-in/email"
            ? { email: fixture.staffEmail, password: fixture.password }
            : { code },
        headers: { origin: "https://localhost:3443" },
      });
      if (response.status() === 429 && attempt < 2) {
        await waitForAuthLimit(response);
        continue;
      }
      expect(response.status()).toBe(200);
      break;
    }
  }
  return fixture;
}

async function verifyThroughEditor(
  page: Page,
  secret: string,
  invalid = false,
  keyboard = false,
) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const code = await createOTP(
      new TextDecoder().decode(base32.decode(secret)),
    ).totp();
    await page
      .locator('input[name="code"]')
      .fill(invalid ? (code === "000000" ? "000001" : "000000") : code);
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith("/api/auth/two-factor/verify-totp") &&
        response.request().method() === "POST",
    );
    if (keyboard) await page.locator('input[name="code"]').press("Enter");
    else await page.locator('form:has(input[name="code"]) button').click();
    const response = await responsePromise;
    if (response.status() === 429 && attempt < 2) {
      await waitForAuthLimit(response);
      continue;
    }
    expect(response.status()).toBe(invalid ? 401 : 200);
    return;
  }
}

async function expireEditorialMfa(email: string) {
  await sql(
    "UPDATE auth_session SET mfa_verified_at=now()-interval '16 minutes' WHERE user_id=(SELECT id FROM auth_user WHERE email=$1)",
    [email],
  );
}

async function createEditorialRecoveryDraft(
  page: Page,
  locale: "az" | "en",
  ready = false,
) {
  await page.goto(`/${locale}/admin/programs/new`);
  const slug = `editorial-recovery-${randomUUID()}`;
  await page
    .locator('input[name="title"]')
    .fill("Saved editorial recovery draft");
  await page.locator('input[name="slug"]').fill(slug);
  if (ready) {
    await page.locator("select").first().selectOption("hypertrophy");
    await page
      .locator("form textarea")
      .nth(1)
      .fill(
        "ISOLATED RECOVERY TEST ONLY; not a scientific or linguistic editorial approval.",
      );
    for (const language of ["AZ", "EN"]) {
      const fields = page
        .getByRole("group", { name: language, exact: true })
        .locator("textarea");
      const content = [
        `Recovery test template ${language}`,
        "Isolated automated test description for editorial recovery and transactional persistence only.",
        "Disposable automated test accounts only.",
        "No genuine scientific, clinical or linguistic review is represented by this fixture.",
        "ISOLATED TEST ONLY: both languages, exercise references and prescribed targets are reviewed solely for testing the real publication workflow, not real programming suitability.",
      ];
      for (const [index, value] of content.entries())
        await fields.nth(index).fill(value);
    }
    await page
      .locator("button")
      .filter({ hasText: locale === "en" ? /^Add day$/ : /^Gün əlavə et$/ })
      .click();
    await page.locator("[data-program-day] input").nth(0).fill("Legs A");
    await page.locator("[data-program-day] input").nth(1).fill("Ayaqlar A");
    await page
      .locator("section input")
      .fill(locale === "en" ? "Goblet" : "Sinə önündə");
    await page.locator("section button").first().click();
    await page.locator("section li button").first().click();
    const prescription = page.locator("[data-planned-exercise] input");
    await prescription.nth(0).fill("3");
    await prescription.nth(1).fill("6");
    await prescription.nth(2).fill("10");
  }
  await page.locator('button[value="save"]').click();
  await expect(page).toHaveURL(
    new RegExp(`/${locale}/admin/programs/[a-f0-9-]+\\?saved=1`),
  );
  await expect(page.locator('input[name="title"]')).toHaveValue(
    "Saved editorial recovery draft",
  );
  return {
    id: new URL(page.url()).pathname.split("/").at(-1)!,
    slug,
    url: page.url(),
  };
}

async function dismissDirtyUnload(
  page: Page,
  navigate: () => Promise<unknown>,
) {
  const dialogPromise = page.waitForEvent("dialog", { timeout: 5000 });
  const navigation = navigate().catch(() => null);
  const dialog = await dialogPromise;
  expect(dialog.type()).toBe("beforeunload");
  await dialog.dismiss();
  await navigation;
}

for (const locale of ["az", "en"] as const) {
  test(`editorial recovery ${locale}: dirty warnings survive pending real context validation and history`, async ({
    page,
    context,
  }) => {
    await staffLogin(page);
    await page.goto(`/${locale}/admin/programs`);
    await page.goto(`/${locale}/admin/programs/new`);
    await expect(page.locator('input[name="title"]')).toBeVisible();
    let cleanDialogs = 0;
    const cleanDialog = async (dialog: import("@playwright/test").Dialog) => {
      cleanDialogs++;
      await dialog.dismiss();
    };
    page.on("dialog", cleanDialog);
    await page.reload();
    await expect(page.locator('input[name="title"]')).toBeVisible();
    expect(cleanDialogs).toBe(0);
    page.off("dialog", cleanDialog);
    const url = page.url();
    await page
      .locator('input[name="title"]')
      .fill("Dirty bilingual recovery edits");
    await page
      .locator('input[name="slug"]')
      .fill(`dirty-recovery-${randomUUID()}`);
    await page
      .getByRole("group", { name: "AZ", exact: true })
      .locator("textarea")
      .first()
      .fill("Qorunan redaksiya dəyişiklikləri");
    await dismissDirtyUnload(page, () =>
      page.evaluate(() => window.location.reload()),
    );
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Dirty bilingual recovery edits",
    );

    const other = await context.newPage();
    await other.goto(`/${locale}`);
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let requested!: () => void;
    const request = new Promise<void>((resolve) => {
      requested = resolve;
    });
    await page.route("**/api/private-context", async (route) => {
      requested();
      await gate;
      await route.continue();
    });
    try {
      await page.bringToFront();
      // Headless Chromium does not always emit OS focus on bringToFront.
      // Dispatch its DOM event; hold a real server request, not a mocked result.
      await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      await request;
      await expect(page.locator("[data-private-content]")).toBeHidden();
      await expect(page.locator("[data-private-content]")).not.toHaveAttribute(
        "data-private-invalidated",
        "true",
      );
      await dismissDirtyUnload(page, () =>
        page.evaluate(() => window.location.reload()),
      );
      await dismissDirtyUnload(page, () =>
        page.evaluate(() => window.history.back()),
      );
      await expect(page).toHaveURL(url);
    } finally {
      release();
    }
    await expect(page.locator('input[name="title"]')).toBeVisible();
    await page.unroute("**/api/private-context");
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Dirty bilingual recovery edits",
    );
    await expect(
      page
        .getByRole("group", { name: "AZ", exact: true })
        .locator("textarea")
        .first(),
    ).toHaveValue("Qorunan redaksiya dəyişiklikləri");
    await dismissDirtyUnload(page, () =>
      page.evaluate(() => window.location.reload()),
    );
    await other.close();
  });

  test(`editorial recovery ${locale}: validate publish and archive renew MFA without replay`, async ({
    page,
  }) => {
    const fixture = await staffLogin(page);
    const { id, slug, url } = await createEditorialRecoveryDraft(
      page,
      locale,
      true,
    );
    const lifecycle = page.locator('form:has(button[value="validate"])');
    const snapshot = () =>
      sql(
        "SELECT version,status,(SELECT count(*)::int FROM template_publication WHERE program_id=$1) AS publications FROM training_program WHERE id=$1",
        [id],
      );
    let posts = 0;
    page.on("request", (request) => {
      if (request.method() === "POST" && request.headers()["next-action"])
        posts++;
    });
    const blocked = async (intent: "validate" | "publish" | "archive") => {
      await expireEditorialMfa(fixture.staffEmail);
      if (intent !== "validate")
        await lifecycle
          .locator(
            `input[name="${intent === "publish" ? "confirmReview" : "confirmArchive"}"]`,
          )
          .check();
      await lifecycle.locator(`button[value="${intent}"]`).click();
      await expect(lifecycle.getByRole("alert")).toContainText(
        locale === "en" ? "Recent MFA" : "Yeni MFA",
      );
      await expect(page.locator('input[name="code"]')).toBeVisible();
    };
    const renewWithoutReplay = async () => {
      const before = await snapshot();
      const beforePosts = posts;
      await verifyThroughEditor(page, fixture.totpSecret, false, true);
      await expect(
        page.locator('form:has(input[name="code"]) [role=status]'),
      ).toBeVisible();
      expect(posts).toBe(beforePosts);
      expect(await snapshot()).toEqual(before);
      await expect(page).toHaveURL(url);
    };

    await page
      .locator('input[name="title"]')
      .fill("Unsaved lifecycle title retained");
    await page
      .getByRole("group", { name: "EN", exact: true })
      .locator("textarea")
      .first()
      .fill("Unsaved English lifecycle name retained");
    await blocked("validate");
    await verifyThroughEditor(page, fixture.totpSecret, true);
    await expect(
      page.locator('form:has(input[name="code"]) [role=alert]'),
    ).toBeVisible();
    await lifecycle.locator('button[value="validate"]').click();
    await expect(lifecycle.getByRole("alert")).toContainText(
      locale === "en" ? "Recent MFA" : "Yeni MFA",
    );
    // Real rapid failures still encounter the durable production limiter.
    const rapid = await Promise.all(
      Array.from({ length: 4 }, () =>
        page.request.post("/api/auth/two-factor/verify-totp", {
          data: { code: "invalid" },
          headers: { origin: "https://localhost:3443" },
        }),
      ),
    );
    expect(rapid.some((response) => response.status() === 429)).toBe(true);
    expect(await snapshot()).toEqual([
      { version: 1, status: "draft", publications: 0 },
    ]);
    await renewWithoutReplay();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Unsaved lifecycle title retained",
    );
    await expect(
      page
        .getByRole("group", { name: "EN", exact: true })
        .locator("textarea")
        .first(),
    ).toHaveValue("Unsaved English lifecycle name retained");
    await expect(page.locator('input[name="slug"]')).toHaveValue(slug);
    await lifecycle.locator('button[value="validate"]').click();
    await expect(lifecycle.getByRole("status")).toHaveText(
      locale === "en"
        ? "The saved revision meets publication requirements. Editorial review is still required before publication."
        : "Saxlanmış versiya dərc tələblərinə uyğundur. Dərcdən əvvəl redaksiya yoxlaması yenə tələb olunur.",
    );
    expect(await snapshot()).toEqual([
      { version: 1, status: "draft", publications: 0 },
    ]);

    await blocked("publish");
    expect(await snapshot()).toEqual([
      { version: 1, status: "draft", publications: 0 },
    ]);
    await renewWithoutReplay();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Unsaved lifecycle title retained",
    );
    await lifecycle.locator('input[name="confirmReview"]').uncheck();
    await lifecycle.locator('button[value="publish"]').click();
    await expect(lifecycle.getByRole("alert")).toBeVisible();
    expect(await snapshot()).toEqual([
      { version: 1, status: "draft", publications: 0 },
    ]);
    await lifecycle.locator('input[name="confirmReview"]').check();
    await lifecycle.locator('button[value="publish"]').click();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Saved editorial recovery draft",
    );
    expect(await snapshot()).toEqual([
      { version: 2, status: "published", publications: 1 },
    ]);
    await blocked("archive");
    await renewWithoutReplay();
    await lifecycle.locator('input[name="confirmArchive"]').uncheck();
    await lifecycle.locator('button[value="archive"]').click();
    await expect(lifecycle.getByRole("alert")).toBeVisible();
    expect(await snapshot()).toEqual([
      { version: 2, status: "published", publications: 1 },
    ]);
    await lifecycle.locator('input[name="confirmArchive"]').check();
    await lifecycle.locator('button[value="archive"]').click();
    await expect(page.locator('input[name="title"]')).toHaveCount(0);
    expect(await snapshot()).toEqual([
      { version: 3, status: "archived", publications: 1 },
    ]);
    expect(
      await sql(
        "SELECT version,sealed FROM program_revision WHERE program_id=$1 ORDER BY version",
        [id],
      ),
    ).toEqual([
      { version: 1, sealed: true },
      { version: 2, sealed: true },
      { version: 3, sealed: true },
    ]);
  });

  test(`editorial recovery ${locale}: renewed lifecycle authority still rejects a stale saved version`, async ({
    page,
    context,
  }) => {
    const fixture = await staffLogin(page);
    const { id, url, slug } = await createEditorialRecoveryDraft(page, locale);
    await page
      .locator('input[name="title"]')
      .fill("Retained stale lifecycle edits");
    await expireEditorialMfa(fixture.staffEmail);
    await page.locator('button[value="validate"]').click();
    await verifyThroughEditor(page, fixture.totpSecret);
    await expect(
      page.locator('form:has(input[name="code"]) [role=status]'),
    ).toBeVisible();
    const winner = await context.newPage();
    await winner.goto(url);
    await winner
      .locator('input[name="title"]')
      .fill("Winning concurrent editorial save");
    await winner.locator('button[value="save"]').click();
    await expect(winner.getByRole("heading", { level: 1 })).toHaveText(
      "Winning concurrent editorial save",
    );
    await page.bringToFront();
    await expect(page.locator('input[name="title"]')).toBeVisible();
    await page.locator('button[value="validate"]').click();
    await expect(
      page.locator('form:has(button[value="validate"]) [role=alert]'),
    ).toContainText(locale === "en" ? "changed" : "dəyiş");
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Retained stale lifecycle edits",
    );
    await expect(page.locator('input[name="slug"]')).toHaveValue(slug);
    expect(
      await sql("SELECT version,status FROM training_program WHERE id=$1", [
        id,
      ]),
    ).toEqual([{ version: 2, status: "draft" }]);
    await winner.close();
  });

  for (const change of ["expired", "revoked", "identity"] as const) {
    test(`editorial recovery ${locale}: ${change} session discards dirty content and rejects stale actions`, async ({
      page,
    }) => {
      const fixture = await staffLogin(page);
      const { id, url } = await createEditorialRecoveryDraft(page, locale);
      await page
        .locator('input[name="title"]')
        .fill("Private edits must be discarded");
      await expireEditorialMfa(fixture.staffEmail);
      const requestPromise = page.waitForRequest(
        (request) =>
          request.method() === "POST" && !!request.headers()["next-action"],
      );
      await page.locator('button[value="validate"]').click();
      const request = await requestPromise;
      await expect(page.locator('input[name="code"]')).toBeVisible();
      const captured = {
        url: request.url(),
        headers: {
          "next-action": request.headers()["next-action"]!,
          "content-type": request.headers()["content-type"]!,
        },
        body: request.postData()!,
      };
      let dialogs = 0;
      page.on("dialog", async (dialog) => {
        dialogs++;
        await dialog.dismiss();
      });
      if (change === "identity") {
        await page.request.post("/api/auth/sign-out", {
          data: {},
          headers: { origin: "https://localhost:3443" },
        });
        await login(page, true);
      } else {
        await sql(
          change === "revoked"
            ? "DELETE FROM auth_session WHERE user_id=(SELECT id FROM auth_user WHERE email=$1)"
            : "UPDATE auth_session SET expires_at=now()-interval '1 minute' WHERE user_id=(SELECT id FROM auth_user WHERE email=$1)",
          [fixture.staffEmail],
        );
        await page.evaluate(() => window.dispatchEvent(new Event("focus")));
      }
      await expect(page.locator('input[name="title"]')).toHaveCount(0);
      await expect(page.locator("[data-private-content]")).toBeVisible();
      await expect(page).toHaveURL(url);
      expect(dialogs).toBe(0);
      const replay = await page.request.post(captured.url, {
        headers: captured.headers,
        data: captured.body,
      });
      expect(await replay.text()).toContain('"error":"STALE_SESSION"');
      expect(
        await sql("SELECT version,status FROM training_program WHERE id=$1", [
          id,
        ]),
      ).toEqual([{ version: 1, status: "draft" }]);
    });
  }
}

for (const locale of ["az", "en"] as const) {
  test(`editorial ${locale}: repeated saves, duplicate slug and stale versions retain fields`, async ({
    page,
    context,
  }) => {
    await staffLogin(page);
    await page.goto(`/${locale}/admin/programs/new`);
    const slug = `editorial-regression-${randomUUID()}`;
    const save = () => page.locator('button[value="save"]').click();
    await page
      .locator('input[name="title"]')
      .fill("Bilingual editorial regression");
    await page.locator('input[name="slug"]').fill(slug);
    await page
      .locator("form textarea")
      .first()
      .fill("Retained plan description");
    await page
      .locator("form textarea")
      .nth(1)
      .fill("Retained editorial provenance");
    await page.locator("select").first().selectOption("hypertrophy");
    const languages = page.getByRole("group", { name: /^(AZ|EN)$/ });
    for (const index of [0, 1]) {
      const inputs = languages.nth(index).locator("textarea");
      for (const field of [0, 1, 2, 3, 4])
        await inputs
          .nth(field)
          .fill(`Retained bilingual content ${index} ${field}`);
    }
    await page
      .locator("button")
      .filter({ hasText: locale === "en" ? /^Add day$/ : /^Gün əlavə et$/ })
      .click();
    await save();
    await expect(page).toHaveURL(
      new RegExp(`/${locale}/admin/programs/[a-f0-9-]+\\?saved=1`),
    );
    const url = page.url();
    const id = new URL(url).pathname.split("/").at(-1)!;
    await expect(page.locator('input[name="slug"]')).toHaveValue(slug);
    await page.locator("[data-program-day] input").nth(0).fill("Legs A");
    await page.locator("[data-program-day] input").nth(1).fill("Ayaqlar A");
    // Use the section's controls independently of translated search labels.
    await page
      .locator("section input")
      .fill(locale === "en" ? "Goblet" : "Sinə önündə");
    await page.locator("section button").first().click();
    await page.locator("section li button").first().click();
    await page.locator("[data-planned-exercise] input").first().fill("3");
    await save();
    await expect(page.locator("main")).toContainText(
      locale === "en" ? "Revision 2" : "Versiya 2",
    );
    await page.reload();
    await expect(page.locator("[data-program-day] input").nth(0)).toHaveValue(
      "Legs A",
    );
    await expect(page.locator("[data-program-day] input").nth(1)).toHaveValue(
      "Ayaqlar A",
    );
    await expect(page.locator("[data-planned-exercise]")).toHaveCount(1);
    await expect(
      page.locator("[data-planned-exercise] input").first(),
    ).toHaveValue("3");
    expect(
      await sql("SELECT version,slug FROM training_program WHERE id=$1", [id]),
    ).toEqual([{ version: 2, slug }]);
    expect(
      await sql(
        "SELECT count(*)::int AS count FROM program_revision WHERE program_id=$1",
        [id],
      ),
    ).toEqual([{ count: 2 }]);
    const stale = await context.newPage();
    await stale.goto(url);
    await expect(stale.locator('input[name="title"]')).toBeVisible();
    await page.locator('input[name="title"]').fill("Winning saved revision");
    await save();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Winning saved revision",
    );
    await stale.locator('input[name="title"]').fill("Retained stale title");
    await stale
      .locator("[data-program-day] input")
      .first()
      .fill("Retained stale day");
    await stale.locator('button[value="save"]').click();
    await expect(stale.locator("main [role=alert]")).toBeVisible();
    await expect(stale.locator('input[name="title"]')).toHaveValue(
      "Retained stale title",
    );
    await expect(stale.locator('input[name="slug"]')).toHaveValue(slug);
    await expect(stale.locator("[data-program-day] input").first()).toHaveValue(
      "Retained stale day",
    );
    await expect(
      stale.locator("[data-planned-exercise] input").first(),
    ).toHaveValue("3");
    await expect(
      stale
        .getByRole("group", { name: "AZ", exact: true })
        .locator("textarea")
        .first(),
    ).toHaveValue("Retained bilingual content 0 0");
    for (const [index, language] of ["AZ", "EN"].entries()) {
      const inputs = stale
        .getByRole("group", { name: language, exact: true })
        .locator("textarea");
      for (const field of [0, 1, 2, 3, 4])
        await expect(inputs.nth(field)).toHaveValue(
          `Retained bilingual content ${index} ${field}`,
        );
    }
    await expect(stale.locator("form textarea").first()).toHaveValue(
      "Retained plan description",
    );
    await expect(stale.locator("form textarea").nth(1)).toHaveValue(
      "Retained editorial provenance",
    );
    // A rejected save remains dirty. Reload must prompt before discarding it.
    const leaving = stale.waitForEvent("dialog");
    const reload = stale.evaluate(() => window.location.reload());
    const dialog = await leaving;
    expect(dialog.type()).toBe("beforeunload");
    await dialog.dismiss();
    await reload;
    await expect(stale.locator('input[name="title"]')).toHaveValue(
      "Retained stale title",
    );
    await stale.close();
    await page.goto(`/${locale}/admin/programs/new`);
    await page
      .locator('input[name="title"]')
      .fill("Rejected duplicate creation");
    await page.locator('input[name="slug"]').fill(slug);
    await save();
    await expect(page.locator("main [role=alert]")).toContainText(
      locale === "en" ? "already belongs" : "artıq saxlanılmış",
    );
    await expect(page.locator('input[name="slug"]')).toHaveValue(slug);
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Rejected duplicate creation",
    );
    expect(
      await sql(
        "SELECT count(*)::int AS count FROM training_program WHERE slug=$1",
        [slug],
      ),
    ).toEqual([{ count: 1 }]);
    expect(
      await sql("SELECT version FROM training_program WHERE id=$1", [id]),
    ).toEqual([{ version: 3 }]);
  });

  test(`editorial ${locale}: MFA expiry renews in place and reload returns to the exact saved editor`, async ({
    page,
  }) => {
    const fixture = await staffLogin(page);
    await page.goto(`/${locale}/admin/programs/new`);
    const slug = `mfa-editorial-${randomUUID()}`;
    await page.locator('input[name="title"]').fill("Persisted MFA draft");
    await page.locator('input[name="slug"]').fill(slug);
    await page.locator('button[value="save"]').click();
    await expect(page).toHaveURL(/admin\/programs\/[a-f0-9-]+\?saved=1/);
    const url = page.url();
    const id = new URL(url).pathname.split("/").at(-1)!;
    const expire = () =>
      sql(
        "UPDATE auth_session SET mfa_verified_at=now()-interval '16 minutes' WHERE user_id=(SELECT id FROM auth_user WHERE email=$1)",
        [fixture.staffEmail],
      );
    const renew = () => verifyThroughEditor(page, fixture.totpSecret);
    await page
      .locator('input[name="title"]')
      .fill("Unsaved MFA edits retained");
    await page
      .getByRole("group", { name: "EN", exact: true })
      .locator("textarea")
      .first()
      .fill("English content retained across MFA");
    await expire();
    await page.locator('button[value="save"]').click();
    await expect(page.locator('input[name="code"]')).toBeVisible();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Unsaved MFA edits retained",
    );
    expect(
      await sql("SELECT version FROM training_program WHERE id=$1", [id]),
    ).toEqual([{ version: 1 }]);
    // Invalid codes cannot restore mutation authority and must not reset editor fields.
    await verifyThroughEditor(page, fixture.totpSecret, true);
    await expect(
      page.locator('form:has(input[name="code"]) [role=alert]'),
    ).toBeVisible();
    await expect(page.locator('input[name="slug"]')).toHaveValue(slug);
    await renew();
    await expect(
      page.locator('form:has(input[name="code"]) [role=status]'),
    ).toBeVisible();
    await expect(page).toHaveURL(url);
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Unsaved MFA edits retained",
    );
    await expect(
      page
        .getByRole("group", { name: "EN", exact: true })
        .locator("textarea")
        .first(),
    ).toHaveValue("English content retained across MFA");
    expect(
      await sql("SELECT version FROM training_program WHERE id=$1", [id]),
    ).toEqual([{ version: 1 }]);
    await page.locator('button[value="save"]').click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Unsaved MFA edits retained",
    );
    expect(
      await sql("SELECT version FROM training_program WHERE id=$1", [id]),
    ).toEqual([{ version: 2 }]);
    await expire();
    await page.reload();
    await expect(page.locator('input[name="title"]')).toHaveCount(0);
    await expect(page.locator('input[name="code"]')).toBeVisible();
    await renew();
    await expect(page.locator('input[name="title"]')).toHaveValue(
      "Unsaved MFA edits retained",
    );
    await expect(page.locator('input[name="slug"]')).toHaveValue(slug);
    await expect(page).toHaveURL(url);
    expect(
      await sql("SELECT version FROM training_program WHERE id=$1", [id]),
    ).toEqual([{ version: 2 }]);
  });
}
