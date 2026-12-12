import type { AppError, Result } from "@/lib/result";
import type {
  ActiveWorkoutSummary,
  WorkoutHistoryItem,
  WorkoutHistoryPage,
} from "@/features/workouts/domain/contracts";

export type HistoryError =
  "unauthenticated" | "staleSession" | "validation" | "dependency";

export type HistoryPhase = "ready" | "loading" | "revalidating" | "error";

export type HistoryState = Readonly<{
  items: ReadonlyArray<WorkoutHistoryItem>;
  nextCursor: string | null;
  activeWorkout: ActiveWorkoutSummary | null;
  /** Route-local in-memory cursor stack; index 0 is null (newest page). */
  cursorStack: ReadonlyArray<string | null>;
  pageIndex: number;
  phase: HistoryPhase;
  concealed: boolean;
  error: HistoryError | null;
}>;

export type HistoryResult<T> =
  Result<T> | Readonly<{ ok: false; error: { code: "STALE_SESSION" } }>;

export type HistoryDependencies = {
  context: string;
  initialPage: WorkoutHistoryPage;
  loadPage: (input: {
    context: string;
    cursor?: string;
  }) => Promise<HistoryResult<WorkoutHistoryPage>>;
  livenessKey: () => string | null;
  authKey: () => string | null;
  canReveal: () => boolean;
};

export function historyError(
  error: AppError | { code: "STALE_SESSION" },
): HistoryError {
  if (error.code === "STALE_SESSION") return "staleSession";
  if (error.code === "UNAUTHENTICATED") return "unauthenticated";
  if (
    "fieldErrors" in error &&
    Object.hasOwn(error.fieldErrors ?? {}, "staleContext")
  )
    return "staleSession";
  return error.code === "VALIDATION_FAILED" ? "validation" : "dependency";
}

/**
 * Route-local, in-memory-only workout history pagination and AC 39 controller.
 * Cursors stay strictly in React memory — never in URL query params or storage.
 */
export function createWorkoutHistoryController(deps: HistoryDependencies) {
  let state: HistoryState = {
    items: deps.initialPage.items,
    nextCursor: deps.initialPage.nextCursor,
    activeWorkout: deps.initialPage.activeWorkout,
    cursorStack: [null],
    pageIndex: 0,
    phase: "ready",
    concealed: false,
    error: null,
  };
  let busy = false;
  let revalidateQueued = false;
  const listeners = new Set<() => void>();

  const publish = (next: HistoryState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const current = (key: string) => {
    if (deps.livenessKey() === key) return true;
    publish({
      ...state,
      phase: "error",
      error: "staleSession",
    });
    return false;
  };

  const fetchCursor = (cursor: string | null) =>
    cursor === null
      ? deps.loadPage({ context: deps.context })
      : deps.loadPage({ context: deps.context, cursor });

  const run = async (work: (key: string) => Promise<void>) => {
    if (busy) return;
    const key = deps.livenessKey();
    if (key === null) {
      publish({
        ...state,
        phase: "error",
        error: "staleSession",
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

  const revalidate = async () => {
    if (busy) {
      revalidateQueued = true;
      return;
    }
    busy = true;
    const auth = deps.authKey();
    publish({
      ...state,
      concealed: true,
      phase: "revalidating",
    });
    try {
      const activeCursor = state.cursorStack[state.pageIndex] ?? null;
      let refreshed = await fetchCursor(activeCursor);
      let nextStack = state.cursorStack;
      let nextIndex = state.pageIndex;

      if (deps.authKey() !== auth || auth === null) {
        publish({
          ...state,
          concealed: true,
          phase: "error",
          error: "staleSession",
        });
        return;
      }
      if (!refreshed.ok) {
        publish({
          ...state,
          concealed: true,
          phase: "error",
          error: historyError(refreshed.error),
        });
        return;
      }
      // If items on a deeper page were deleted elsewhere, fall back to page 0.
      if (refreshed.data.items.length === 0 && nextIndex > 0) {
        const firstPage = await fetchCursor(null);
        if (deps.authKey() !== auth || auth === null) {
          publish({
            ...state,
            concealed: true,
            phase: "error",
            error: "staleSession",
          });
          return;
        }
        if (!firstPage.ok) {
          publish({
            ...state,
            concealed: true,
            phase: "error",
            error: historyError(firstPage.error),
          });
          return;
        }
        refreshed = firstPage;
        nextStack = [null];
        nextIndex = 0;
      }
      if (!deps.canReveal()) {
        publish({
          items: refreshed.data.items,
          nextCursor: refreshed.data.nextCursor,
          activeWorkout: refreshed.data.activeWorkout,
          cursorStack: nextStack,
          pageIndex: nextIndex,
          phase: "ready",
          concealed: true,
          error: null,
        });
        return;
      }
      publish({
        items: refreshed.data.items,
        nextCursor: refreshed.data.nextCursor,
        activeWorkout: refreshed.data.activeWorkout,
        cursorStack: nextStack,
        pageIndex: nextIndex,
        phase: "ready",
        concealed: false,
        error: null,
      });
    } catch {
      publish({
        ...state,
        concealed: true,
        phase: "error",
        error: "dependency",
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

    nextPage: () =>
      run(async (key) => {
        const cursor = state.nextCursor;
        if (!cursor) return;
        publish({ ...state, phase: "loading", error: null });
        try {
          let loaded = await fetchCursor(cursor);
          if (!current(key)) return;
          if (!loaded.ok) {
            publish({
              ...state,
              phase: "error",
              error: historyError(loaded.error),
            });
            return;
          }
          let nextStack: ReadonlyArray<string | null> = [
            ...state.cursorStack.slice(0, state.pageIndex + 1),
            cursor,
          ];
          let nextIndex = state.pageIndex + 1;
          if (loaded.data.items.length === 0) {
            const firstPage = await fetchCursor(null);
            if (!current(key)) return;
            if (!firstPage.ok) {
              publish({
                ...state,
                phase: "error",
                error: historyError(firstPage.error),
              });
              return;
            }
            loaded = firstPage;
            nextStack = [null];
            nextIndex = 0;
          }
          publish({
            items: loaded.data.items,
            nextCursor: loaded.data.nextCursor,
            activeWorkout: loaded.data.activeWorkout,
            cursorStack: nextStack,
            pageIndex: nextIndex,
            phase: "ready",
            concealed: false,
            error: null,
          });
        } catch {
          if (current(key)) {
            publish({
              ...state,
              phase: "error",
              error: "dependency",
            });
          }
        }
      }),

    previousPage: () =>
      run(async (key) => {
        if (state.pageIndex === 0) return;
        const targetIndex = state.pageIndex - 1;
        const targetCursor = state.cursorStack[targetIndex] ?? null;
        publish({ ...state, phase: "loading", error: null });
        try {
          let loaded = await fetchCursor(targetCursor);
          if (!current(key)) return;
          if (!loaded.ok) {
            publish({
              ...state,
              phase: "error",
              error: historyError(loaded.error),
            });
            return;
          }
          let nextStack = state.cursorStack.slice(0, targetIndex + 1);
          let nextIndex = targetIndex;
          if (targetIndex > 0 && loaded.data.items.length === 0) {
            const firstPage = await fetchCursor(null);
            if (!current(key)) return;
            if (!firstPage.ok) {
              publish({
                ...state,
                phase: "error",
                error: historyError(firstPage.error),
              });
              return;
            }
            loaded = firstPage;
            nextStack = [null];
            nextIndex = 0;
          }
          publish({
            items: loaded.data.items,
            nextCursor: loaded.data.nextCursor,
            activeWorkout: loaded.data.activeWorkout,
            cursorStack: nextStack,
            pageIndex: nextIndex,
            phase: "ready",
            concealed: false,
            error: null,
          });
        } catch {
          if (current(key)) {
            publish({
              ...state,
              phase: "error",
              error: "dependency",
            });
          }
        }
      }),

    reload: () =>
      run(async (key) => {
        const activeCursor = state.cursorStack[state.pageIndex] ?? null;
        publish({ ...state, phase: "loading", error: null });
        try {
          let loaded = await fetchCursor(activeCursor);
          let nextStack = state.cursorStack;
          let nextIndex = state.pageIndex;
          if (!current(key)) return;
          if (!loaded.ok) {
            publish({
              ...state,
              phase: "error",
              error: historyError(loaded.error),
            });
            return;
          }
          if (loaded.data.items.length === 0 && nextIndex > 0) {
            const firstPage = await fetchCursor(null);
            if (!current(key)) return;
            if (!firstPage.ok) {
              publish({
                ...state,
                phase: "error",
                error: historyError(firstPage.error),
              });
              return;
            }
            loaded = firstPage;
            nextStack = [null];
            nextIndex = 0;
          }
          publish({
            items: loaded.data.items,
            nextCursor: loaded.data.nextCursor,
            activeWorkout: loaded.data.activeWorkout,
            cursorStack: nextStack,
            pageIndex: nextIndex,
            phase: "ready",
            concealed: false,
            error: null,
          });
        } catch {
          if (current(key)) {
            publish({
              ...state,
              phase: "error",
              error: "dependency",
            });
          }
        }
      }),

    revalidate,
  };
}
