import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import type {
  ActiveWorkoutSummary,
  WorkoutHistoryItem,
  WorkoutHistoryPage,
} from "@/features/workouts/domain/contracts";
import {
  createWorkoutHistoryController,
  type HistoryDependencies,
  type HistoryResult,
} from "@/features/workouts/ui/history-controller";

function makeItem(
  state: WorkoutHistoryItem["state"] = "COMPLETED",
  title = "Strength Block",
): WorkoutHistoryItem {
  return {
    id: randomUUID(),
    state,
    startedAt: "2026-10-25T10:00:00.123456Z",
    endedAt: state === "IN_PROGRESS" ? null : "2026-10-25T10:40:00.000000Z",
    programTitle: title,
    dayName: "Upper Day",
    dayNameAz: "Yuxarı Gün",
    completedSetsCount: 4,
    skippedSetsCount: 1,
    pendingSetsCount: 0,
    totalSetsCount: 5,
  };
}

function makeActive(): ActiveWorkoutSummary {
  return {
    id: randomUUID(),
    version: 1,
    state: "IN_PROGRESS",
    startedAt: "2026-10-26T09:00:00.000000Z",
    programTitle: "Active Program",
    dayName: "Push Day",
    dayNameAz: "İtələmə Günü",
    completedSetsCount: 1,
    skippedSetsCount: 0,
    pendingSetsCount: 3,
    totalSetsCount: 4,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

function fixture(overrides: Partial<HistoryDependencies> = {}) {
  const initialPage: WorkoutHistoryPage = overrides.initialPage ?? {
    items: [makeItem("COMPLETED", "Page 1 Workout")],
    nextCursor: "cursor-page-2-opaque",
    activeWorkout: makeActive(),
  };
  const deps: HistoryDependencies = {
    context: "a".repeat(64),
    initialPage,
    loadPage: vi.fn<HistoryDependencies["loadPage"]>(async () => ({
      ok: true,
      data: initialPage,
    })),
    livenessKey: () => "auth-1",
    authKey: () => "auth-1",
    canReveal: () => true,
    ...overrides,
  };
  return {
    deps,
    controller: createWorkoutHistoryController(deps),
  };
}

describe("workout history controller", () => {
  it("paginates forward and backward using an in-memory cursor stack without mutating URLs", async () => {
    const page1: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Page 1")],
      nextCursor: "cursor-to-p2-opaque",
      activeWorkout: null,
    };
    const page2: WorkoutHistoryPage = {
      items: [makeItem("CANCELLED", "Page 2")],
      nextCursor: "cursor-to-p3-opaque",
      activeWorkout: null,
    };
    const page3: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Page 3")],
      nextCursor: null,
      activeWorkout: null,
    };
    const loadPage = vi
      .fn<HistoryDependencies["loadPage"]>()
      .mockResolvedValueOnce({ ok: true, data: page2 })
      .mockResolvedValueOnce({ ok: true, data: page3 })
      .mockResolvedValueOnce({ ok: true, data: page2 })
      .mockResolvedValueOnce({ ok: true, data: page1 });

    const { controller } = fixture({ initialPage: page1, loadPage });
    expect(controller.getSnapshot().pageIndex).toBe(0);
    expect(controller.getSnapshot().cursorStack).toEqual([null]);

    await controller.nextPage();
    expect(loadPage).toHaveBeenNthCalledWith(1, {
      context: "a".repeat(64),
      cursor: "cursor-to-p2-opaque",
    });
    expect(controller.getSnapshot().pageIndex).toBe(1);
    expect(controller.getSnapshot().items[0]?.programTitle).toBe("Page 2");

    await controller.nextPage();
    expect(loadPage).toHaveBeenNthCalledWith(2, {
      context: "a".repeat(64),
      cursor: "cursor-to-p3-opaque",
    });
    expect(controller.getSnapshot().pageIndex).toBe(2);
    expect(controller.getSnapshot().nextCursor).toBeNull();

    // No-op when nextCursor is null
    await controller.nextPage();
    expect(loadPage).toHaveBeenCalledTimes(2);

    await controller.previousPage();
    expect(loadPage).toHaveBeenNthCalledWith(3, {
      context: "a".repeat(64),
      cursor: "cursor-to-p2-opaque",
    });
    expect(controller.getSnapshot().pageIndex).toBe(1);

    await controller.previousPage();
    expect(loadPage).toHaveBeenNthCalledWith(4, {
      context: "a".repeat(64),
    });
    expect(controller.getSnapshot().pageIndex).toBe(0);
    expect(controller.getSnapshot().cursorStack).toEqual([null]);
  });

  it("enforces synchronous single-flight busy lock across pagination and queued revalidation", async () => {
    const gate = deferred<HistoryResult<WorkoutHistoryPage>>();
    const page2: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Page 2")],
      nextCursor: null,
      activeWorkout: null,
    };
    const loadPage = vi
      .fn<HistoryDependencies["loadPage"]>()
      .mockReturnValueOnce(gate.promise)
      .mockResolvedValueOnce({ ok: true, data: page2 });
    const { controller } = fixture({ loadPage });

    const p1 = controller.nextPage();
    const p2 = controller.nextPage();
    const reval = controller.revalidate();
    gate.resolve({ ok: true, data: page2 });
    await Promise.all([p1, p2, reval]);

    // 1 for nextPage + 1 for queued revalidate (second nextPage was blocked by busy)
    expect(loadPage).toHaveBeenCalledTimes(2);
    expect(controller.getSnapshot().pageIndex).toBe(1);
  });

  it("enforces AC 39 liveness: conceals during check, falls back to page 0 if page becomes empty, and fails closed on auth mismatch", async () => {
    const page1: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Page 1")],
      nextCursor: "cursor-to-p2-opaque",
      activeWorkout: makeActive(),
    };
    const page2: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Page 2")],
      nextCursor: null,
      activeWorkout: null,
    };
    const refreshedPage1: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Refreshed Page 1")],
      nextCursor: null,
      activeWorkout: null,
    };
    const loadPage = vi
      .fn<HistoryDependencies["loadPage"]>()
      .mockResolvedValueOnce({ ok: true, data: page2 })
      .mockResolvedValueOnce({
        ok: true,
        data: { items: [], nextCursor: null, activeWorkout: null },
      })
      .mockResolvedValueOnce({ ok: true, data: refreshedPage1 });

    const { controller } = fixture({ initialPage: page1, loadPage });
    await controller.nextPage();
    expect(controller.getSnapshot().pageIndex).toBe(1);

    // Revalidate finds page 2 empty after cross-tab delete -> falls back to page 0
    await controller.revalidate();
    expect(controller.getSnapshot().pageIndex).toBe(0);
    expect(controller.getSnapshot().cursorStack).toEqual([null]);
    expect(controller.getSnapshot().items[0]?.programTitle).toBe(
      "Refreshed Page 1",
    );
    expect(controller.getSnapshot().concealed).toBe(false);

    // Auth mismatch during revalidate fails closed with concealed: true
    const gate = deferred<HistoryResult<WorkoutHistoryPage>>();
    let epoch = "auth-1";
    const { controller: c2 } = fixture({
      loadPage: vi.fn(() => gate.promise),
      authKey: () => epoch,
    });
    const check = c2.revalidate();
    expect(c2.getSnapshot().concealed).toBe(true);
    epoch = "auth-2";
    gate.resolve({ ok: true, data: refreshedPage1 });
    await check;
    expect(c2.getSnapshot().concealed).toBe(true);
    expect(c2.getSnapshot().error).toBe("staleSession");
  });

  it("handles unauthenticated and empty states cleanly", async () => {
    const emptyPage: WorkoutHistoryPage = {
      items: [],
      nextCursor: null,
      activeWorkout: null,
    };
    const { controller } = fixture({
      initialPage: emptyPage,
      loadPage: vi.fn(async () => ({
        ok: false as const,
        error: { code: "UNAUTHENTICATED" as const },
      })),
    });
    expect(controller.getSnapshot().items).toEqual([]);
    expect(controller.getSnapshot().activeWorkout).toBeNull();

    await controller.reload();
    expect(controller.getSnapshot().phase).toBe("error");
    expect(controller.getSnapshot().error).toBe("unauthenticated");
  });

  it("falls back cleanly to page 0 in nextPage() and previousPage() when a deeper page returns empty items after cross-tab deletion", async () => {
    const page1: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Page 1")],
      nextCursor: "cursor-to-p2-opaque",
      activeWorkout: null,
    };
    const refreshedPage0: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Refreshed Page 0")],
      nextCursor: null,
      activeWorkout: null,
    };
    const emptyPage: WorkoutHistoryPage = {
      items: [],
      nextCursor: null,
      activeWorkout: null,
    };

    // nextPage() empty fallback to page 0
    const nextLoadPage = vi
      .fn<HistoryDependencies["loadPage"]>()
      .mockResolvedValueOnce({ ok: true, data: emptyPage })
      .mockResolvedValueOnce({ ok: true, data: refreshedPage0 });
    const { controller: cNext } = fixture({
      initialPage: page1,
      loadPage: nextLoadPage,
    });

    await cNext.nextPage();
    expect(nextLoadPage).toHaveBeenNthCalledWith(1, {
      context: "a".repeat(64),
      cursor: "cursor-to-p2-opaque",
    });
    expect(nextLoadPage).toHaveBeenNthCalledWith(2, {
      context: "a".repeat(64),
    });
    expect(cNext.getSnapshot().pageIndex).toBe(0);
    expect(cNext.getSnapshot().cursorStack).toEqual([null]);
    expect(cNext.getSnapshot().items[0]?.programTitle).toBe("Refreshed Page 0");
    expect(cNext.getSnapshot().phase).toBe("ready");

    // previousPage() (targetIndex > 0) empty fallback to page 0
    const page2: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Page 2")],
      nextCursor: "cursor-to-p3-opaque",
      activeWorkout: null,
    };
    const page3: WorkoutHistoryPage = {
      items: [makeItem("COMPLETED", "Page 3")],
      nextCursor: null,
      activeWorkout: null,
    };
    const prevLoadPage = vi
      .fn<HistoryDependencies["loadPage"]>()
      .mockResolvedValueOnce({ ok: true, data: page2 })
      .mockResolvedValueOnce({ ok: true, data: page3 })
      .mockResolvedValueOnce({ ok: true, data: emptyPage })
      .mockResolvedValueOnce({ ok: true, data: refreshedPage0 });
    const { controller: cPrev } = fixture({
      initialPage: page1,
      loadPage: prevLoadPage,
    });

    await cPrev.nextPage();
    await cPrev.nextPage();
    expect(cPrev.getSnapshot().pageIndex).toBe(2);

    await cPrev.previousPage();
    expect(prevLoadPage).toHaveBeenNthCalledWith(3, {
      context: "a".repeat(64),
      cursor: "cursor-to-p2-opaque",
    });
    expect(prevLoadPage).toHaveBeenNthCalledWith(4, {
      context: "a".repeat(64),
    });
    expect(cPrev.getSnapshot().pageIndex).toBe(0);
    expect(cPrev.getSnapshot().cursorStack).toEqual([null]);
    expect(cPrev.getSnapshot().items[0]?.programTitle).toBe("Refreshed Page 0");
    expect(cPrev.getSnapshot().phase).toBe("ready");
  });
});
