import type { ErrorCode } from "@/lib/result";
export type FormState = {
  error?: ErrorCode | "STALE_SESSION";
  fields?: string[];
};
