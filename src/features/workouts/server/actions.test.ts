import { randomUUID } from "node:crypto";
import { beforeEach, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  actor: vi.fn(),
  context: vi.fn(),
  issue: vi.fn(),
  start: vi.fn(),
  resume: vi.fn(),
  active: vi.fn(),
  read: vi.fn(),
  readView: vi.fn(),
  readHistory: vi.fn(),
  saveIssue: vi.fn(),
  save: vi.fn(),
  completeIssue: vi.fn(),
  cancelIssue: vi.fn(),
  deleteIssue: vi.fn(),
  complete: vi.fn(),
  cancel: vi.fn(),
  delete: vi.fn(),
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
  activeWorkout: mocks.active,
  readWorkout: mocks.read,
  readWorkoutView: mocks.readView,
  readWorkoutHistory: mocks.readHistory,
  issueWorkoutSave: mocks.saveIssue,
  saveWorkoutExercise: mocks.save,
  issueWorkoutComplete: mocks.completeIssue,
  issueWorkoutCancel: mocks.cancelIssue,
  issueWorkoutDelete: mocks.deleteIssue,
  completeWorkout: mocks.complete,
  cancelWorkout: mocks.cancel,
  deleteWorkout: mocks.delete,
}));
import {
  issueWorkoutStartTicket,
  startPersonalWorkout,
  getWorkoutResume,
  getActiveWorkout,
  getPersonalWorkout,
  getWorkoutView,
  getWorkoutHistory,
  issueWorkoutSaveTicket,
  savePersonalWorkoutExercise,
  issueWorkoutCompleteTicket,
  issueWorkoutCancelTicket,
  issueWorkoutDeleteTicket,
  completePersonalWorkout,
  cancelPersonalWorkout,
  deletePersonalWorkout,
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
  for (const fn of [
    mocks.issue,
    mocks.start,
    mocks.resume,
    mocks.active,
    mocks.read,
    mocks.readView,
    mocks.readHistory,
    mocks.saveIssue,
    mocks.save,
    mocks.completeIssue,
    mocks.cancelIssue,
    mocks.deleteIssue,
    mocks.complete,
    mocks.cancel,
    mocks.delete,
  ])
    fn.mockResolvedValue({ ok: true, data: null });
});
it("routes owner read and SAVE endpoints through fresh server authority and strict inputs", async () => {
  const sessionId = randomUUID(),
    plannedEntryId = randomUUID();
  const cases = [
    [
      issueWorkoutCompleteTicket,
      mocks.completeIssue,
      { context, sessionId, sessionVersion: 1, skippedSetsAcknowledged: false },
    ],
    [
      issueWorkoutCancelTicket,
      mocks.cancelIssue,
      { context, sessionId, sessionVersion: 1, confirmed: true },
    ],
    [
      issueWorkoutDeleteTicket,
      mocks.deleteIssue,
      { context, sessionId, sessionVersion: 1, confirmed: true },
    ],
    [
      completePersonalWorkout,
      mocks.complete,
      { context, ticket: "opaque", skippedSetsAcknowledged: false },
    ],
    [
      cancelPersonalWorkout,
      mocks.cancel,
      { context, ticket: "opaque", confirmed: true },
    ],
    [
      deletePersonalWorkout,
      mocks.delete,
      { context, ticket: "opaque", confirmed: true },
    ],
    [getActiveWorkout, mocks.active, { context }],
    [getPersonalWorkout, mocks.read, { context, sessionId }],
    [getWorkoutView, mocks.readView, { context, sessionId }],
    [getWorkoutHistory, mocks.readHistory, { context }],
    [
      issueWorkoutSaveTicket,
      mocks.saveIssue,
      { context, sessionId, plannedEntryId, sessionVersion: 1 },
    ],
    [
      savePersonalWorkoutExercise,
      mocks.save,
      {
        context,
        ticket: "opaque",
        sets: [
          {
            setOrdinal: 1,
            status: "PENDING",
            reps: null,
            load: null,
            assistance: null,
            loadUnit: null,
            durationSeconds: null,
            distanceMeters: null,
          },
        ],
      },
    ],
  ] as const;
  for (const [action, service, input] of cases) {
    await action(input);
    expect(service).toHaveBeenCalledExactlyOnceWith(
      "database",
      { userId: "owner", sessionId: "auth-session" },
      input,
    );
    service.mockClear();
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
    for (const extra of [
      { ownerId: randomUUID() },
      { actor: {} },
      { operation: "CANCEL" },
      { requestId: randomUUID() },
    ])
      expect(await action({ ...input, ...extra })).toEqual({
        ok: false,
        error: { code: "VALIDATION_FAILED" },
      });
    expect(service).not.toHaveBeenCalled();
    service.mockRejectedValueOnce(new Error("private SQL payload"));
    expect(await action(input)).toEqual({
      ok: false,
      error: { code: "DEPENDENCY_UNAVAILABLE" },
    });
  }
});
it("validates getWorkoutHistory cursor format and rejects unbounded limit inputs", async () => {
  const validCursor =
    "eyJzIjoiMjAyNi0xMC0yNVQxMDowMDowMC4xMjM0NTZaIiwiaSI6IjhiNzBjNjlhLTI5ZmQtNGY3Yy1iMGQ0LTYxN2Y1M2EyYTEyMSJ9";
  await getWorkoutHistory({ context, cursor: validCursor });
  expect(mocks.readHistory).toHaveBeenCalledExactlyOnceWith(
    "database",
    { userId: "owner", sessionId: "auth-session" },
    { context, cursor: validCursor },
  );
  mocks.readHistory.mockClear();

  for (const invalid of [
    { context, cursor: "bad" },
    { context, cursor: "not!base64url!valid" },
    { context, limit: 100 },
  ]) {
    expect(await getWorkoutHistory(invalid)).toEqual({
      ok: false,
      error: { code: "VALIDATION_FAILED" },
    });
  }
  expect(mocks.readHistory).not.toHaveBeenCalled();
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
