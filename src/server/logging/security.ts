import "server-only";
/** An allowlisted envelope; raw errors, headers, bodies and URLs are never accepted. */
export function logSecurity(event: {
  requestId: string;
  operation:
    "auth.request" | "email.send" | "db.connection" | "workouts.transaction";
  status: "ok" | "denied" | "failed";
  category?: "dependency" | "unexpected";
  durationMs?: number;
}) {
  console.info(
    JSON.stringify({
      requestId: event.requestId,
      operation: event.operation,
      status: event.status,
      ...(event.category ? { category: event.category } : {}),
      ...(event.durationMs === undefined
        ? {}
        : { durationMs: event.durationMs }),
    }),
  );
}
