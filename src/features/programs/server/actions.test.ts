import { beforeEach, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  context: vi.fn(),
  transition: vi.fn(),
  copy: vi.fn(),
  save: vi.fn(),
  redirect: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/db/client", () => ({ database: () => "isolated-mock" }));
vi.mock("@/server/auth/runtime", () => ({ currentActor: mocks.actor }));
vi.mock("@/server/auth/render-context", () => ({
  matchesRenderContext: mocks.context,
}));
vi.mock("@/features/programs/server/service", () => ({
  transitionProgram: mocks.transition,
  copyProgram: mocks.copy,
  saveProgram: mocks.save,
}));
vi.mock("@/features/exercises/server/service", () => ({
  publicExercises: vi.fn(),
}));
import {
  activatePersonalProgram,
  archivePersonalProgram,
  duplicatePersonalProgram,
  submitProgram,
} from "@/features/programs/server/actions";
const target = { id: "11111111-1111-4111-8111-111111111111", version: 3 };
beforeEach(() => {
  vi.resetAllMocks();
  mocks.actor.mockResolvedValue({ userId: "owner", sessionId: "session" });
  mocks.context.mockReturnValue(true);
  mocks.transition.mockResolvedValue({
    ok: true,
    data: { ...target, version: 4 },
  });
  mocks.copy.mockResolvedValue({ ok: true, data: { ...target, version: 1 } });
  mocks.redirect.mockImplementation(() => {
    throw new Error("redirect");
  });
});
it.each(["archive", "duplicate", "publish", "activate"])(
  "activation ignores tampered %s intent and duplicate fields",
  async (intent) => {
    const form = new FormData();
    form.append("intent", intent);
    form.append("intent", "archive");
    await expect(
      activatePersonalProgram("az", "proof", target, {}, form),
    ).rejects.toThrow("redirect");
    expect(mocks.transition).toHaveBeenCalledExactlyOnceWith(
      "isolated-mock",
      { userId: "owner", sessionId: "session" },
      target,
      "activate",
      false,
    );
    expect(mocks.copy).not.toHaveBeenCalled();
    expect(mocks.redirect).toHaveBeenCalledWith(
      `/az/my-programs/${target.id}?saved=1&completed=activate`,
    );
  },
);
it("requires exact archive consent even with a tampered activation intent", async () => {
  for (const consent of [null, "false", "true", "off"]) {
    const form = new FormData();
    form.set("intent", "activate");
    if (consent) form.set("confirmArchive", consent);
    expect(
      await archivePersonalProgram("en", "proof", target, {}, form),
    ).toEqual({ error: "VALIDATION_FAILED", reason: "confirmation" });
  }
  expect(mocks.transition).not.toHaveBeenCalled();
  const form = new FormData();
  form.set("confirmArchive", "on");
  await expect(
    archivePersonalProgram("en", "proof", target, {}, form),
  ).rejects.toThrow("redirect");
  expect(mocks.transition.mock.calls[0]?.slice(2)).toEqual([
    target,
    "archive",
    false,
  ]);
});
it("duplication cannot be turned into a transition", async () => {
  const form = new FormData();
  form.set("intent", "archive");
  form.set("confirmArchive", "on");
  await expect(
    duplicatePersonalProgram("en", "proof", target, {}, form),
  ).rejects.toThrow("redirect");
  expect(mocks.copy).toHaveBeenCalledOnce();
  expect(mocks.transition).not.toHaveBeenCalled();
});
it.each([
  activatePersonalProgram,
  archivePersonalProgram,
  duplicatePersonalProgram,
])(
  "rejects missing sessions and changed render contexts before service access",
  async (action) => {
    mocks.actor.mockResolvedValueOnce(null);
    expect(await action("en", "proof", target, {}, new FormData())).toEqual({
      error: "STALE_SESSION",
    });
    mocks.context.mockReturnValueOnce(false);
    expect(await action("en", "proof", target, {}, new FormData())).toEqual({
      error: "STALE_SESSION",
    });
    expect(mocks.transition).not.toHaveBeenCalled();
    expect(mocks.copy).not.toHaveBeenCalled();
  },
);
it("rejects the obsolete shared personal lifecycle entry point", async () => {
  const form = new FormData();
  form.set("intent", "activate");
  expect(await submitProgram("en", "proof", target, false, {}, form)).toEqual({
    error: "VALIDATION_FAILED",
  });
  expect(mocks.transition).not.toHaveBeenCalled();
});
it("preserves conflict semantics and conceals unexpected exceptions", async () => {
  mocks.transition.mockResolvedValueOnce({
    ok: false,
    error: { code: "CONFLICT" },
  });
  expect(
    await activatePersonalProgram("en", "proof", target, {}, new FormData()),
  ).toMatchObject({ error: "CONFLICT" });
  mocks.transition.mockRejectedValueOnce(new Error("secret SQL details"));
  expect(
    await activatePersonalProgram("en", "proof", target, {}, new FormData()),
  ).toEqual({ error: "DEPENDENCY_UNAVAILABLE" });
  expect(mocks.redirect).not.toHaveBeenCalled();
});

it("binds editorial saves to the displayed ID/version and redirects to that editor", async () => {
  mocks.actor.mockResolvedValue({
    userId: "staff",
    sessionId: "session",
    permissions: ["programs.write"],
    mfaVerifiedAt: new Date(),
  });
  mocks.save.mockResolvedValue({ ok: true, data: { ...target, version: 4 } });
  const form = new FormData();
  form.set("intent", "save");
  form.set("plan", JSON.stringify({ title: "Bilingual edits" }));
  form.set("slug", "persisted-slug");
  await expect(
    submitProgram("az", "proof", target, true, {}, form),
  ).rejects.toThrow("redirect");
  expect(mocks.save.mock.calls[0]?.slice(2)).toEqual([
    target,
    { title: "Bilingual edits" },
    true,
    "persisted-slug",
  ]);
  expect(mocks.redirect).toHaveBeenCalledWith(
    `/az/admin/programs/${target.id}?saved=1`,
  );
});

it("reports expired staff MFA without saving or navigating", async () => {
  mocks.actor.mockResolvedValue({
    userId: "staff",
    sessionId: "session",
    permissions: ["programs.write"],
    mfaVerifiedAt: new Date(Date.now() - 16 * 60 * 1000),
  });
  const form = new FormData();
  form.set("intent", "save");
  expect(await submitProgram("en", "proof", target, true, {}, form)).toEqual({
    error: "FORBIDDEN",
    reason: "mfaRequired",
  });
  expect(mocks.save).not.toHaveBeenCalled();
  expect(mocks.redirect).not.toHaveBeenCalled();
});

it("keeps the duplicate-slug conflict distinct from a version conflict", async () => {
  mocks.actor.mockResolvedValue({
    userId: "staff",
    sessionId: "session",
    permissions: ["programs.write"],
    mfaVerifiedAt: new Date(),
  });
  mocks.save.mockResolvedValue({
    ok: false,
    error: { code: "CONFLICT", fieldErrors: { slugTaken: ["duplicate"] } },
  });
  const form = new FormData();
  form.set("intent", "save");
  form.set("plan", "{}");
  expect(await submitProgram("en", "proof", null, true, {}, form)).toEqual({
    error: "CONFLICT",
    reason: "slugTaken",
    fields: [],
  });
  expect(mocks.redirect).not.toHaveBeenCalled();
});

it.each(["validate", "publish", "archive"])(
  "requires renewed MFA before editorial %s and never replays it",
  async (intent) => {
    mocks.actor.mockResolvedValue({
      userId: "staff",
      sessionId: "session",
      permissions: ["programs.write"],
      mfaVerifiedAt: new Date(Date.now() - 16 * 60 * 1000),
    });
    const form = new FormData();
    form.set("intent", intent);
    form.set("confirmReview", "on");
    form.set("confirmArchive", "on");
    expect(await submitProgram("az", "proof", target, true, {}, form)).toEqual({
      error: "FORBIDDEN",
      reason: "mfaRequired",
    });
    expect(mocks.transition).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  },
);
