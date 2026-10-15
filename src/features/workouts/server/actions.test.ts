import { randomUUID } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  context: vi.fn(),
  issue: vi.fn(),
  start: vi.fn(),
  resume: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/db/client", () => ({ database: () => "database" }));
vi.mock("@/server/auth/runtime", () => ({ currentActor: mocks.actor }));
vi.mock("@/server/auth/render-context", () => ({
  matchesRenderContext: mocks.context,
}));
vi.mock("@/features/workouts/server/service", () => ({
  issueWorkoutStart: mocks.issue,
  startWorkout: mocks.start,
  workoutResume: mocks.resume,
}));
import {
  issueWorkoutStartTicket,
  startPersonalWorkout,
  getWorkoutResume,
} from "@/features/workouts/server/actions";
const context = "a".repeat(64),
  start = { context, ticket: "opaque-ticket" };
const issue = {
  context,
  programId: randomUUID(),
  dayId: randomUUID(),
  programVersion: 2,
};
beforeEach(() => {
  vi.resetAllMocks();
  mocks.actor.mockResolvedValue({ userId: "owner", sessionId: "auth-session" });
  mocks.context.mockReturnValue(true);
  for (const fn of [mocks.issue, mocks.start, mocks.resume])
    fn.mockResolvedValue({ ok: true, data: null });
});
it("dispatches only the three fixed operations with server-resolved authority", async () => {
  await issueWorkoutStartTicket(issue);
  await startPersonalWorkout(start);
  await getWorkoutResume({ context });
  expect(mocks.issue).toHaveBeenCalledExactlyOnceWith(
    "database",
    { userId: "owner", sessionId: "auth-session" },
    issue,
  );
  expect(mocks.start).toHaveBeenCalledExactlyOnceWith(
    "database",
    { userId: "owner", sessionId: "auth-session" },
    start,
  );
  expect(mocks.resume).toHaveBeenCalledExactlyOnceWith(
    "database",
    { userId: "owner", sessionId: "auth-session" },
    { context },
  );
});
it.each([issueWorkoutStartTicket, startPersonalWorkout, getWorkoutResume])(
  "denies anonymous, forged or account-switched contexts before services",
  async (action) => {
    const input =
      action === issueWorkoutStartTicket
        ? issue
        : action === startPersonalWorkout
          ? start
          : { context };
    mocks.actor.mockResolvedValueOnce(null);
    expect(await action(input)).toEqual({
      ok: false,
      error: { code: "UNAUTHENTICATED" },
    });
    mocks.context.mockReturnValueOnce(false);
    expect(await action(input)).toEqual({
      ok: false,
      error: { code: "STALE_SESSION" },
    });
    expect(mocks.issue).not.toHaveBeenCalled();
    expect(mocks.start).not.toHaveBeenCalled();
    expect(mocks.resume).not.toHaveBeenCalled();
  },
);
it("rejects supplied actors/owners, alternate operations, reserved IDs and excess input", async () => {
  for (const extra of [
    { actor: {} },
    { ownerId: randomUUID() },
    { operation: "DELETE" },
    { sessionId: randomUUID() },
    { expiresAt: 1 },
  ])
    expect(await startPersonalWorkout({ ...start, ...extra })).toEqual({
      ok: false,
      error: { code: "VALIDATION_FAILED" },
    });
  expect(
    await issueWorkoutStartTicket({ ...issue, dayId: "invalid" }),
  ).toMatchObject({ ok: false });
  expect(mocks.start).not.toHaveBeenCalled();
});
it("preserves safe reasons and hides raw exceptions", async () => {
  const failure = {
    ok: false,
    error: {
      code: "CONFLICT",
      fieldErrors: { requestKeyReused: ["conflict"] },
    },
  };
  mocks.start.mockResolvedValueOnce(failure);
  expect(await startPersonalWorkout(start)).toEqual(failure);
  mocks.start.mockRejectedValueOnce(new Error("secret SQL and ticket"));
  expect(await startPersonalWorkout(start)).toEqual({
    ok: false,
    error: { code: "DEPENDENCY_UNAVAILABLE" },
  });
  mocks.start.mockResolvedValueOnce({
    ok: false,
    error: { code: "CONFLICT", fieldErrors: { staleContext: ["conflict"] } },
  });
  expect(await startPersonalWorkout(start)).toEqual({
    ok: false,
    error: { code: "STALE_SESSION" },
  });
});
