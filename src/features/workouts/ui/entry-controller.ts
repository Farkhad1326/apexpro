import type { Result, AppError } from "@/lib/result";
import type {
  StartTicketResult,
  StartWorkoutResult,
  WorkoutTarget,
} from "@/features/workouts/domain/contracts";
import type { SavedWorkoutProgram } from "@/features/workouts/domain/entry";

export type EntryError =
  | "unauthenticated"
  | "staleSession"
  | "invalidTicket"
  | "ticketExpired"
  | "staleProgram"
  | "ineligibleProgram"
  | "incompleteDay"
  | "sourceUnavailable"
  | "unavailable"
  | "conflict"
  | "validation"
  | "dependency"
  | "dirty"
  | "destination";
export type EntryState = Readonly<{
  phase:
    | "idle"
    | "checking"
    | "issuing"
    | "starting"
    | "ready"
    | "error"
    | "uncertain";
  target: WorkoutTarget | null;
  error: EntryError | null;
  mustReconcile: boolean;
}>;
export type EntryResult<T> =
  Result<T> | Readonly<{ ok: false; error: { code: "STALE_SESSION" } }>;
export type EntryDependencies = {
  context: string;
  program: SavedWorkoutProgram;
  destinationReady: boolean;
  initialResume: Result<WorkoutTarget | null>;
  issue: (input: {
    context: string;
    programId: string;
    dayId: string;
    programVersion: number;
  }) => Promise<EntryResult<StartTicketResult>>;
  start: (input: {
    context: string;
    ticket: string;
  }) => Promise<EntryResult<StartWorkoutResult>>;
  resume: (input: {
    context: string;
  }) => Promise<EntryResult<WorkoutTarget | null>>;
  navigate: (target: WorkoutTarget) => void;
  /** Local liveness hint only; server authentication remains authoritative. */
  livenessKey: () => string | null;
};
export function entryError(
  error: AppError | { code: "STALE_SESSION" },
): EntryError {
  if (error.code === "STALE_SESSION") return "staleSession";
  if (error.code === "UNAUTHENTICATED") return "unauthenticated";
  if (error.code === "NOT_FOUND" || error.code === "FORBIDDEN")
    return "unavailable";
  if ("fieldErrors" in error) {
    for (const key of [
      "staleContext",
      "invalidTicket",
      "ticketExpired",
      "staleProgram",
      "ineligibleProgram",
      "incompleteDay",
      "sourceUnavailable",
    ] as const) {
      if (Object.hasOwn(error.fieldErrors ?? {}, key))
        return key === "staleContext" ? "staleSession" : key;
    }
  }
  return error.code === "CONFLICT"
    ? "conflict"
    : error.code === "VALIDATION_FAILED"
      ? "validation"
      : "dependency";
}

/** One route-local instance, no storage, authorization state, automatic mutation retry or queue. */
export function createEntryController(deps: EntryDependencies) {
  const initial = deps.initialResume;
  let state: EntryState = {
    phase: initial.ok ? (initial.data ? "ready" : "idle") : "error",
    target: initial.ok ? initial.data : null,
    error: initial.ok ? null : entryError(initial.error),
    mustReconcile: !initial.ok,
  };
  let busy = false;
  const listeners = new Set<() => void>();
  const publish = (next: EntryState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const fail = (error: EntryError, mustReconcile = state.mustReconcile) =>
    publish({ phase: "error", target: null, error, mustReconcile });
  const run = async (work: (key: string) => Promise<void>) => {
    if (busy) return;
    const key = deps.livenessKey();
    if (key === null) {
      fail("staleSession", true);
      return;
    }
    busy = true;
    try {
      await work(key);
    } finally {
      busy = false;
    }
  };
  const current = (key: string) => {
    if (deps.livenessKey() === key) return true;
    fail("staleSession", true);
    return false;
  };
  const lookup = async (key: string, navigate: boolean) => {
    publish({ ...state, phase: "checking", target: null, error: null });
    try {
      const result = await deps.resume({ context: deps.context });
      if (!current(key)) return;
      if (!result.ok) {
        fail(entryError(result.error), true);
        return;
      }
      const target = result.data;
      publish({
        phase: target ? "ready" : "idle",
        target,
        error: null,
        mustReconcile: false,
      });
      if (target && navigate && deps.destinationReady) deps.navigate(target);
    } catch {
      if (current(key))
        publish({
          phase: "uncertain",
          target: null,
          error: "dependency",
          mustReconcile: true,
        });
    }
  };
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => state,
    check: () => run((key) => lookup(key, false)),
    resume: (dirty: boolean) =>
      run(async (key) => {
        if (dirty) {
          fail("dirty");
          return;
        }
        if (!deps.destinationReady) {
          fail("destination");
          return;
        }
        await lookup(key, true);
      }),
    start: (dayId: string, dirty: boolean) =>
      run(async (key) => {
        if (dirty) {
          fail("dirty");
          return;
        }
        if (!deps.destinationReady) {
          fail("destination");
          return;
        }
        // A lost result is reconciled in a separate user action, never replaced by another Start.
        if (state.mustReconcile) {
          await lookup(key, false);
          return;
        }
        if (state.target) {
          publish({ ...state, phase: "ready", error: null });
          return;
        }
        if (!deps.program.active) {
          fail("ineligibleProgram");
          return;
        }
        if (
          !deps.program.days.some((day) => day.id === dayId && day.eligible)
        ) {
          fail("incompleteDay");
          return;
        }
        publish({
          phase: "issuing",
          target: null,
          error: null,
          mustReconcile: false,
        });
        try {
          const issued = await deps.issue({
            context: deps.context,
            programId: deps.program.id,
            programVersion: deps.program.version,
            dayId,
          });
          if (!current(key)) return;
          if (!issued.ok) {
            fail(entryError(issued.error), true);
            return;
          }
          if (issued.data.kind === "resume") {
            publish({
              phase: "ready",
              target: issued.data.session,
              error: null,
              mustReconcile: false,
            });
            return;
          }
          publish({ ...state, phase: "starting" });
          const result = await deps.start({
            context: deps.context,
            ticket: issued.data.ticket,
          });
          if (!current(key)) return;
          if (!result.ok) {
            fail(entryError(result.error), true);
            return;
          }
          publish({
            phase: "ready",
            target: result.data.session,
            error: null,
            mustReconcile: false,
          });
          if (result.data.kind === "started") {
            // Old replay may now refer to a terminal session; F2 only navigates unfinished work.
            if (result.data.session.state === "IN_PROGRESS")
              deps.navigate(result.data.session);
            else await lookup(key, false);
          }
        } catch {
          if (!current(key)) return;
          publish({
            phase: "uncertain",
            target: null,
            error: "dependency",
            mustReconcile: true,
          });
          await lookup(key, false);
        }
      }),
  };
}
