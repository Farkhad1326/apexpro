import { describe, expect, it, vi } from "vitest";
import {
  createEntryController,
  entryError,
  type EntryDependencies,
  type EntryResult,
} from "@/features/workouts/ui/entry-controller";
import {
  workoutDestinationReady,
  workoutDocumentHref,
  savedWorkoutProgram,
} from "@/features/workouts/domain/entry";
import {
  emptyPlan,
  emptyPrescription,
  type StoredPlan,
} from "@/features/programs/domain/contracts";
import type {
  StartTicketResult,
  WorkoutTarget,
} from "@/features/workouts/domain/contracts";

const session: WorkoutTarget = {
  id: "a9c18009-13fc-4ed1-ac94-f5ba46278b95",
  version: 1,
  state: "IN_PROGRESS",
};
function fixture(overrides: Partial<EntryDependencies> = {}) {
  const deps: EntryDependencies = {
    context: "a".repeat(64),
    program: {
      id: "saved-program",
      version: 7,
      active: true,
      days: [
        { id: "saved-day", name: "Day A", exerciseCount: 1, eligible: true },
      ],
    },
    destinationReady: true,
    initialResume: { ok: true, data: null },
    issue: vi.fn<EntryDependencies["issue"]>(async () => ({
      ok: true,
      data: { kind: "ticket", ticket: "bound-ticket" },
    })),
    start: vi.fn<EntryDependencies["start"]>(async () => ({
      ok: true,
      data: { kind: "started", session, replayed: false },
    })),
    resume: vi.fn<EntryDependencies["resume"]>(async () => ({
      ok: true,
      data: null,
    })),
    navigate: vi.fn(),
    livenessKey: () => "auth-epoch",
    ...overrides,
  };
  return { deps, controller: createEntryController(deps) };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
describe("saved workout entry", () => {
  it("issues exact saved identity/version, then starts with only context and ticket", async () => {
    const { controller, deps } = fixture();
    await controller.start("saved-day", false);
    expect(deps.issue).toHaveBeenCalledExactlyOnceWith({
      context: deps.context,
      programId: "saved-program",
      programVersion: 7,
      dayId: "saved-day",
    });
    expect(deps.start).toHaveBeenCalledExactlyOnceWith({
      context: deps.context,
      ticket: "bound-ticket",
    });
    expect(deps.navigate).toHaveBeenCalledExactlyOnceWith(session);
  });
  it("blocks dirty drafts without invoking any backend operation", async () => {
    const { controller, deps } = fixture();
    await controller.start("saved-day", true);
    await controller.resume(true);
    expect(controller.getSnapshot().error).toBe("dirty");
    expect(deps.issue).not.toHaveBeenCalled();
    expect(deps.resume).not.toHaveBeenCalled();
    expect(deps.navigate).not.toHaveBeenCalled();
  });
  it.each(["foreign-day", "", "unsaved-day"])(
    "rejects day %s outside saved eligible choices",
    async (day) => {
      const { controller, deps } = fixture();
      await controller.start(day, false);
      expect(controller.getSnapshot().error).toBe("incompleteDay");
      expect(deps.issue).not.toHaveBeenCalled();
    },
  );
  it("blocks inactive programs", async () => {
    const { controller, deps } = fixture({
      program: { ...fixture().deps.program, active: false },
    });
    await controller.start("saved-day", false);
    expect(controller.getSnapshot().error).toBe("ineligibleProgram");
    expect(deps.issue).not.toHaveBeenCalled();
  });
  it("honors Resume returned at issuance without Start or misleading automatic navigation", async () => {
    const other = { ...session, id: "another-program-workout" };
    const { controller, deps } = fixture({
      issue: vi.fn<EntryDependencies["issue"]>(async () => ({
        ok: true,
        data: { kind: "resume", session: other },
      })),
      resume: vi.fn<EntryDependencies["resume"]>(async () => ({
        ok: true,
        data: other,
      })),
    });
    await controller.start("saved-day", false);
    expect(controller.getSnapshot().target).toEqual(other);
    expect(deps.start).not.toHaveBeenCalled();
    expect(deps.navigate).not.toHaveBeenCalled();
    await controller.resume(false);
    expect(deps.navigate).toHaveBeenCalledExactlyOnceWith(other);
  });
  it("honors Resume returned by execution after an issuance race", async () => {
    const other = { ...session, id: "competing-workout" };
    const { controller, deps } = fixture({
      start: vi.fn<EntryDependencies["start"]>(async () => ({
        ok: true,
        data: { kind: "resume", session: other },
      })),
    });
    await controller.start("saved-day", false);
    expect(controller.getSnapshot().target).toEqual(other);
    expect(deps.navigate).not.toHaveBeenCalled();
  });
  it("never replaces an already known unfinished workout", async () => {
    const { controller, deps } = fixture({
      initialResume: { ok: true, data: session },
    });
    await controller.start("saved-day", false);
    expect(deps.issue).not.toHaveBeenCalled();
    expect(controller.getSnapshot().target).toEqual(session);
  });
  it("prevents overlapping rapid submissions and navigation before persistence", async () => {
    const issue = deferred<EntryResult<StartTicketResult>>();
    const { controller, deps } = fixture({
      issue: vi.fn<EntryDependencies["issue"]>(() => issue.promise),
    });
    const first = controller.start("saved-day", false);
    await controller.start("saved-day", false);
    await controller.resume(false);
    expect(deps.issue).toHaveBeenCalledTimes(1);
    expect(deps.start).not.toHaveBeenCalled();
    expect(deps.navigate).not.toHaveBeenCalled();
    issue.resolve({ ok: true, data: { kind: "ticket", ticket: "ticket" } });
    await first;
    expect(deps.start).toHaveBeenCalledTimes(1);
  });
  it.each([
    "staleProgram",
    "invalidTicket",
    "ticketExpired",
    "ineligibleProgram",
    "incompleteDay",
    "sourceUnavailable",
  ] as const)(
    "preserves safe reason %s and requires reconciliation",
    async (reason) => {
      const { controller, deps } = fixture({
        start: vi.fn<EntryDependencies["start"]>(async () => ({
          ok: false,
          error: {
            code: reason === "invalidTicket" ? "VALIDATION_FAILED" : "CONFLICT",
            fieldErrors: { [reason]: ["conflict"] },
          },
        })),
      });
      await controller.start("saved-day", false);
      expect(controller.getSnapshot()).toMatchObject({
        error: reason,
        mustReconcile: true,
      });
      expect(deps.navigate).not.toHaveBeenCalled();
      await controller.start("saved-day", false);
      expect(deps.issue).toHaveBeenCalledTimes(1);
      expect(deps.resume).toHaveBeenCalledTimes(1);
    },
  );
  it("reconciles lost Start response through Resume without minting replacement authority", async () => {
    const { controller, deps } = fixture({
      start: vi.fn<EntryDependencies["start"]>(async () => {
        throw new Error("lost response with private details");
      }),
      resume: vi.fn<EntryDependencies["resume"]>(async () => ({
        ok: true,
        data: session,
      })),
    });
    await controller.start("saved-day", false);
    expect(deps.issue).toHaveBeenCalledTimes(1);
    expect(deps.start).toHaveBeenCalledTimes(1);
    expect(deps.resume).toHaveBeenCalledExactlyOnceWith({
      context: deps.context,
    });
    expect(controller.getSnapshot()).toMatchObject({
      phase: "ready",
      target: session,
    });
    expect(deps.navigate).not.toHaveBeenCalled();
  });
  it("failed reconciliation blocks replacement Start until an authoritative lookup succeeds", async () => {
    const { controller, deps } = fixture({
      start: vi.fn<EntryDependencies["start"]>(async () => {
        throw new Error("network");
      }),
      resume: vi.fn<EntryDependencies["resume"]>(async () => {
        throw new Error("offline");
      }),
    });
    await controller.start("saved-day", false);
    expect(controller.getSnapshot()).toMatchObject({
      phase: "uncertain",
      mustReconcile: true,
      error: "dependency",
    });
    await controller.start("saved-day", false);
    expect(deps.start).toHaveBeenCalledTimes(1);
    expect(deps.issue).toHaveBeenCalledTimes(1);
  });
  it("a successful empty reconciliation permits only a subsequent intentional Start", async () => {
    const { controller, deps } = fixture({
      initialResume: { ok: false, error: { code: "DEPENDENCY_UNAVAILABLE" } },
    });
    await controller.start("saved-day", false);
    expect(deps.issue).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toMatchObject({
      phase: "idle",
      mustReconcile: false,
    });
    await controller.start("saved-day", false);
    expect(deps.issue).toHaveBeenCalledTimes(1);
  });
  it.each(["UNAUTHENTICATED", "STALE_SESSION", "NOT_FOUND"] as const)(
    "does not navigate after %s",
    async (code) => {
      const { controller, deps } = fixture({
        issue: vi.fn<EntryDependencies["issue"]>(async () => {
          if (code === "STALE_SESSION") return { ok: false, error: { code } };
          return { ok: false, error: { code } };
        }),
      });
      await controller.start("saved-day", false);
      expect(deps.start).not.toHaveBeenCalled();
      expect(deps.navigate).not.toHaveBeenCalled();
      expect(controller.getSnapshot().target).toBeNull();
    },
  );
  it("discards a late result after account-context transition", async () => {
    const issue = deferred<EntryResult<StartTicketResult>>();
    let key: string | null = "old";
    const { controller, deps } = fixture({
      issue: () => issue.promise,
      livenessKey: () => key,
    });
    const pending = controller.start("saved-day", false);
    key = null;
    issue.resolve({ ok: true, data: { kind: "ticket", ticket: "old-ticket" } });
    await pending;
    expect(controller.getSnapshot().error).toBe("staleSession");
    expect(deps.start).not.toHaveBeenCalled();
    expect(deps.navigate).not.toHaveBeenCalled();
  });
  it("revalidates Resume instead of navigating a stale initial target", async () => {
    const { controller, deps } = fixture({
      initialResume: { ok: true, data: session },
    });
    await controller.resume(false);
    expect(controller.getSnapshot().target).toBeNull();
    expect(deps.navigate).not.toHaveBeenCalled();
  });
  it("does not send an old terminal Start replay to the unimplemented terminal journey", async () => {
    const { controller, deps } = fixture({
      start: vi.fn<EntryDependencies["start"]>(async () => ({
        ok: true,
        data: {
          kind: "started",
          session: { ...session, state: "COMPLETED" },
          replayed: true,
        },
      })),
    });
    await controller.start("saved-day", false);
    expect(deps.resume).toHaveBeenCalledTimes(1);
    expect(deps.navigate).not.toHaveBeenCalled();
  });
  it("enables the workout destination in F3 while still guarding destinationReady=false", async () => {
    expect(workoutDestinationReady).toBe(true);
    const { controller, deps } = fixture({
      destinationReady: false,
    });
    await controller.start("saved-day", false);
    await controller.resume(false);
    expect(controller.getSnapshot().error).toBe("destination");
    expect(deps.issue).not.toHaveBeenCalled();
    expect(deps.start).not.toHaveBeenCalled();
    expect(deps.navigate).not.toHaveBeenCalled();
  });
  it("builds localized document destinations only from returned targets", () => {
    expect(workoutDocumentHref("az", session)).toBe(
      `/az/my-workouts/${session.id}`,
    );
    expect(workoutDocumentHref("en", session)).toBe(
      `/en/my-workouts/${session.id}`,
    );
  });
  it("maps foreign and missing resources identically and never copies diagnostics", () => {
    expect(entryError({ code: "NOT_FOUND" })).toBe("unavailable");
    expect(entryError({ code: "FORBIDDEN" })).toBe("unavailable");
    expect(
      entryError({
        code: "CONFLICT",
        fieldErrors: { requestKeyReused: ["private"] },
      }),
    ).toBe("conflict");
  });
  it("derives day availability from saved targets/snapshots rather than draft authority", () => {
    const plan: StoredPlan = {
      ...emptyPlan(),
      snapshots: {},
      availability: {},
      days: [
        {
          id: "day",
          name: "Personal name",
          nameAz: "",
          exercises: [
            {
              id: "entry",
              exerciseId: "exercise",
              prescription: {
                ...emptyPrescription(),
                sets: 3,
                repsMin: 8,
                repsMax: 10,
              },
            },
          ],
        },
      ],
    };
    expect(
      savedWorkoutProgram("program", 4, "active", plan).days[0]?.eligible,
    ).toBe(false);
    plan.snapshots.entry = {
      exerciseId: "exercise",
      version: 2,
      tracking: "reps",
      names: { az: "AZ", en: "EN" },
    };
    plan.availability.entry = true;
    expect(savedWorkoutProgram("program", 4, "active", plan)).toMatchObject({
      version: 4,
      active: true,
      days: [{ name: "Personal name", eligible: true }],
    });
    plan.days[0]!.exercises[0]!.prescription.sets = null;
    expect(
      savedWorkoutProgram("program", 4, "active", plan).days[0]?.eligible,
    ).toBe(false);
    plan.days[0]!.exercises = [];
    expect(
      savedWorkoutProgram("program", 4, "active", plan).days[0]?.eligible,
    ).toBe(false);
  });
});
