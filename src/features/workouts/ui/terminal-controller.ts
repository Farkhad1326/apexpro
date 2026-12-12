import type { AppError, Result } from "@/lib/result";
import type {
  DeleteWorkoutResult,
  WorkoutView,
} from "@/features/workouts/domain/contracts";

export type TerminalError =
  | "unauthenticated"
  | "staleSession"
  | "unavailable"
  | "staleVersion"
  | "ticketExpired"
  | "invalidTicket"
  | "activeSession"
  | "generationExhausted"
  | "requestKeyReused"
  | "conflict"
  | "validation"
  | "dependency";

export type TerminalPhase =
  | "ready"
  | "deleting"
  | "revalidating"
  | "uncertain"
  | "deleted"
  | "unavailable"
  | "error";

export type PendingDeleteRetry = Readonly<{
  ticket: string;
  confirmed: true;
  sessionVersion: number;
}>;

export type TerminalState = Readonly<{
  workout: WorkoutView | null;
  phase: TerminalPhase;
  concealed: boolean;
  error: TerminalError | null;
  mustReconcile: boolean;
  pendingDeleteRetry: PendingDeleteRetry | null;
}>;

export type TerminalResult<T> =
  Result<T> | Readonly<{ ok: false; error: { code: "STALE_SESSION" } }>;

export type TerminalDependencies = {
  context: string;
  initialWorkout: WorkoutView;
  issueDelete: (input: {
    context: string;
    sessionId: string;
    sessionVersion: number;
    confirmed: true;
  }) => Promise<TerminalResult<{ ticket: string }>>;
  deleteWorkout: (input: {
    context: string;
    ticket: string;
    confirmed: true;
  }) => Promise<TerminalResult<DeleteWorkoutResult>>;
  loadView: (input: {
    context: string;
    sessionId: string;
  }) => Promise<TerminalResult<WorkoutView>>;
  livenessKey: () => string | null;
  authKey: () => string | null;
  canReveal: () => boolean;
};

export function terminalError(
  error: AppError | { code: "STALE_SESSION" },
): TerminalError {
  if (error.code === "STALE_SESSION") return "staleSession";
  if (error.code === "UNAUTHENTICATED") return "unauthenticated";
  if (error.code === "NOT_FOUND" || error.code === "FORBIDDEN")
    return "unavailable";
  if ("fieldErrors" in error) {
    for (const key of [
      "staleContext",
      "staleVersion",
      "ticketExpired",
      "invalidTicket",
      "activeSession",
      "generationExhausted",
      "requestKeyReused",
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

export function canDeleteWorkout(workout: WorkoutView | null): boolean {
  return (
    workout !== null &&
    (workout.state === "COMPLETED" || workout.state === "CANCELLED")
  );
}

/**
 * Route-local, in-memory controller for terminal workout sessions (COMPLETED / CANCELLED).
 * Shared across SSR-opened terminal pages and editor-transitioned terminal views.
 */
export function createWorkoutTerminalController(deps: TerminalDependencies) {
  let state: TerminalState = {
    workout: deps.initialWorkout,
    phase: "ready",
    concealed: false,
    error: null,
    mustReconcile: false,
    pendingDeleteRetry: null,
  };
  let busy = false;
  let revalidateQueued = false;
  const sessionId = deps.initialWorkout.id;
  const listeners = new Set<() => void>();

  const publish = (next: TerminalState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const current = (key: string) => {
    if (deps.livenessKey() === key) return true;
    publish({
      ...state,
      phase: "error",
      error: "staleSession",
      mustReconcile: true,
      pendingDeleteRetry: null,
    });
    return false;
  };

  const transitionUnavailable = (concealed = false) => {
    publish({
      workout: null,
      phase: "unavailable",
      concealed,
      error: "unavailable",
      mustReconcile: false,
      pendingDeleteRetry: null,
    });
  };

  const transitionDeleted = () => {
    publish({
      workout: null,
      phase: "deleted",
      concealed: false,
      error: null,
      mustReconcile: false,
      pendingDeleteRetry: null,
    });
  };

  const run = async (work: (key: string) => Promise<void>) => {
    if (busy) return;
    const key = deps.livenessKey();
    if (key === null) {
      publish({
        ...state,
        phase: "error",
        error: "staleSession",
        mustReconcile: true,
        pendingDeleteRetry: null,
      });
      return;
    }
    busy = true;
    try {
      await work(key);
    } finally {
      busy = false;
      if (revalidateQueued) {
        revalidateQueued = false;
        void revalidate();
      }
    }
  };

  const handleDeleteFailure = async (
    key: string,
    err: AppError | { code: "STALE_SESSION" },
  ) => {
    const mapped = terminalError(err);
    if (mapped === "unavailable") {
      transitionUnavailable(false);
      return;
    }
    if (
      mapped === "staleVersion" ||
      mapped === "ticketExpired" ||
      mapped === "invalidTicket"
    ) {
      try {
        const refreshed = await deps.loadView({
          context: deps.context,
          sessionId,
        });
        if (!current(key)) return;
        if (!refreshed.ok) {
          if (refreshed.error.code === "NOT_FOUND") {
            transitionUnavailable(false);
            return;
          }
          publish({
            ...state,
            phase: "error",
            error: mapped,
            mustReconcile: true,
            pendingDeleteRetry: null,
          });
          return;
        }
        publish({
          workout: refreshed.data,
          phase: "ready",
          concealed: false,
          error: mapped,
          mustReconcile: false,
          pendingDeleteRetry: null,
        });
      } catch {
        if (current(key)) {
          publish({
            ...state,
            phase: "error",
            error: mapped,
            mustReconcile: true,
            pendingDeleteRetry: null,
          });
        }
      }
      return;
    }
    publish({
      ...state,
      phase: "error",
      error: mapped,
      mustReconcile:
        mapped === "dependency" ||
        mapped === "conflict" ||
        mapped === "staleSession" ||
        mapped === "requestKeyReused",
      pendingDeleteRetry: null,
    });
  };

  const revalidate = async () => {
    if (busy) {
      revalidateQueued = true;
      return;
    }
    if (state.phase === "deleted" || state.phase === "unavailable") return;
    busy = true;
    const auth = deps.authKey();
    publish({
      ...state,
      concealed: true,
      phase: "revalidating",
    });
    try {
      const refreshed = await deps.loadView({
        context: deps.context,
        sessionId,
      });
      if (deps.authKey() !== auth || auth === null) {
        publish({
          ...state,
          concealed: true,
          phase: "error",
          error: "staleSession",
          mustReconcile: true,
          pendingDeleteRetry: null,
        });
        return;
      }
      if (!refreshed.ok) {
        if (refreshed.error.code === "NOT_FOUND") {
          transitionUnavailable(false);
          return;
        }
        publish({
          ...state,
          concealed: true,
          phase: "error",
          error: terminalError(refreshed.error),
          mustReconcile: true,
        });
        return;
      }
      const previousVersion = state.workout?.version ?? null;
      const versionChanged =
        previousVersion !== null && refreshed.data.version !== previousVersion;
      const keptRetry = versionChanged ? null : state.pendingDeleteRetry;
      if (!deps.canReveal()) {
        publish({
          workout: refreshed.data,
          phase: keptRetry ? "uncertain" : "ready",
          concealed: true,
          error: keptRetry ? state.error : null,
          mustReconcile: keptRetry ? state.mustReconcile : false,
          pendingDeleteRetry: keptRetry,
        });
        return;
      }
      publish({
        workout: refreshed.data,
        phase: keptRetry ? "uncertain" : "ready",
        concealed: false,
        error: keptRetry ? state.error : null,
        mustReconcile: keptRetry ? state.mustReconcile : false,
        pendingDeleteRetry: keptRetry,
      });
    } catch {
      publish({
        ...state,
        concealed: true,
        phase: "error",
        error: "dependency",
        mustReconcile: true,
      });
    } finally {
      busy = false;
      if (revalidateQueued) {
        revalidateQueued = false;
        void revalidate();
      }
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

    deleteSession: () =>
      run(async (key) => {
        if (
          state.phase === "deleted" ||
          state.phase === "unavailable" ||
          state.pendingDeleteRetry ||
          state.mustReconcile ||
          !canDeleteWorkout(state.workout)
        )
          return;
        const target = state.workout!;
        publish({ ...state, phase: "deleting", error: null });
        try {
          const issued = await deps.issueDelete({
            context: deps.context,
            sessionId: target.id,
            sessionVersion: target.version,
            confirmed: true,
          });
          if (!current(key)) return;
          if (!issued.ok) {
            await handleDeleteFailure(key, issued.error);
            return;
          }
          const retryPayload: PendingDeleteRetry = {
            ticket: issued.data.ticket,
            confirmed: true,
            sessionVersion: target.version,
          };
          publish({
            ...state,
            phase: "deleting",
            pendingDeleteRetry: retryPayload,
          });
          try {
            const deleted = await deps.deleteWorkout({
              context: deps.context,
              ticket: retryPayload.ticket,
              confirmed: true,
            });
            if (!current(key)) return;
            if (!deleted.ok) {
              if (deleted.error.code === "DEPENDENCY_UNAVAILABLE") {
                publish({
                  ...state,
                  phase: "uncertain",
                  pendingDeleteRetry: retryPayload,
                  error: "dependency",
                  mustReconcile: true,
                });
                return;
              }
              publish({ ...state, pendingDeleteRetry: null });
              await handleDeleteFailure(key, deleted.error);
              return;
            }
            if (deleted.data.deleted) {
              transitionDeleted();
            }
          } catch {
            if (!current(key)) return;
            publish({
              ...state,
              phase: "uncertain",
              pendingDeleteRetry: retryPayload,
              error: "dependency",
              mustReconcile: true,
            });
          }
        } catch {
          if (!current(key)) return;
          publish({
            ...state,
            phase: "error",
            error: "dependency",
            mustReconcile: true,
          });
        }
      }),

    retryPendingDelete: () =>
      run(async (key) => {
        const pending = state.pendingDeleteRetry;
        if (
          !pending ||
          state.phase === "deleted" ||
          state.phase === "unavailable"
        )
          return;
        publish({ ...state, phase: "deleting", error: null });
        try {
          const deleted = await deps.deleteWorkout({
            context: deps.context,
            ticket: pending.ticket,
            confirmed: pending.confirmed,
          });
          if (!current(key)) return;
          if (!deleted.ok) {
            if (deleted.error.code === "DEPENDENCY_UNAVAILABLE") {
              publish({
                ...state,
                phase: "uncertain",
                pendingDeleteRetry: pending,
                error: "dependency",
                mustReconcile: true,
              });
              return;
            }
            publish({ ...state, pendingDeleteRetry: null });
            await handleDeleteFailure(key, deleted.error);
            return;
          }
          if (deleted.data.deleted) {
            transitionDeleted();
          }
        } catch {
          if (!current(key)) return;
          publish({
            ...state,
            phase: "uncertain",
            pendingDeleteRetry: pending,
            error: "dependency",
            mustReconcile: true,
          });
        }
      }),

    reload: () =>
      run(async (key) => {
        if (state.phase === "deleted" || state.phase === "unavailable") return;
        publish({ ...state, phase: "revalidating", error: null });
        try {
          const refreshed = await deps.loadView({
            context: deps.context,
            sessionId,
          });
          if (!current(key)) return;
          if (!refreshed.ok) {
            if (refreshed.error.code === "NOT_FOUND") {
              transitionUnavailable(false);
              return;
            }
            publish({
              ...state,
              phase: "error",
              error: terminalError(refreshed.error),
              mustReconcile: true,
            });
            return;
          }
          publish({
            workout: refreshed.data,
            phase: "ready",
            concealed: false,
            error: null,
            mustReconcile: false,
            pendingDeleteRetry: null,
          });
        } catch {
          if (current(key)) {
            publish({
              ...state,
              phase: "error",
              error: "dependency",
              mustReconcile: true,
            });
          }
        }
      }),

    revalidate,
  };
}
