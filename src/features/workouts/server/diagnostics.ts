import "server-only";
import { failure } from "@/lib/result";
import { logSecurity } from "@/server/logging/security";

export type WorkoutOperation = Extract<
  Parameters<typeof logSecurity>[0]["operation"],
  `workouts.${string}`
>;

function property(error: unknown, key: "code" | "constraint") {
  // Bounded traversal also tolerates circular/unusual adapter error causes.
  for (
    let depth = 0;
    depth < 8 && error && typeof error === "object";
    depth++
  ) {
    const value = error as Record<string, unknown>;
    if (typeof value[key] === "string") return value[key];
    error = value.cause;
  }
  return undefined;
}

/** No exception text, SQLSTATE strings, names or payloads enter the log envelope. */
export function workoutFailure(
  error: unknown,
  operation: WorkoutOperation,
  requestId: string,
) {
  const code = property(error, "code");
  const expected =
    code === "40001"
      ? "serialization"
      : code === "40P01"
        ? "deadlock"
        : code === "55P03"
          ? "lock_unavailable"
          : code === "23505" &&
              property(error, "constraint") === "workout_one_unfinished"
            ? "unfinished_conflict"
            : null;
  const failureKind =
    expected ??
    (code === "23503"
      ? "foreign_key"
      : code === "23505"
        ? "unique"
        : code === "23514"
          ? "check"
          : code === "42501"
            ? "privilege"
            : code?.startsWith("08")
              ? "connection"
              : code && /^[0-9A-Z]{5}$/.test(code)
                ? "database"
                : "unexpected");
  logSecurity({
    requestId,
    operation,
    status: expected ? "denied" : "failed",
    category: failureKind === "unexpected" ? "unexpected" : "dependency",
    failureKind,
  });
  return expected
    ? failure("CONFLICT", { fieldErrors: { sourceUnavailable: ["conflict"] } })
    : failure("DEPENDENCY_UNAVAILABLE");
}
