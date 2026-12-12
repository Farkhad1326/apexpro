import "server-only";
/** An allowlisted envelope; raw errors, headers, bodies and URLs are never accepted. */
export function logSecurity(event: {
  requestId: string;
  operation:
    | "auth.request"
    | "email.send"
    | "db.connection"
    | `workouts.${"start.issue" | "start" | "resume" | "read" | "active" | "history" | "save.issue" | "save" | "complete.issue" | "complete" | "cancel.issue" | "cancel" | "delete.issue" | "delete" | "cleanup"}`;
  status: "ok" | "denied" | "failed";
  category?: "dependency" | "unexpected";
  durationMs?: number;
  failureKind?:
    | "serialization"
    | "deadlock"
    | "lock_unavailable"
    | "unfinished_conflict"
    | "foreign_key"
    | "unique"
    | "check"
    | "privilege"
    | "connection"
    | "database"
    | "unexpected";
}) {
  console.info(
    JSON.stringify({
      requestId: event.requestId,
      operation: event.operation,
      status: event.status,
      ...(event.category ? { category: event.category } : {}),
      ...(event.failureKind ? { failureKind: event.failureKind } : {}),
      ...(event.durationMs === undefined
        ? {}
        : { durationMs: event.durationMs }),
    }),
  );
}
