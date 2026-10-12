"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { matchesRenderContext } from "@/server/auth/render-context";
import { isLocale } from "@/i18n/locales";
import { requireStaffMfa } from "@/lib/authorization";
import type { FormState } from "@/features/profile/domain/form-state";
import {
  copyProgram,
  saveProgram,
  transitionProgram,
} from "@/features/programs/server/service";
import { publicExercises } from "@/features/exercises/server/service";
export type ProgramFormState = FormState & {
  issues?: string[];
  valid?: boolean;
  reason?:
    | "mfaRequired"
    | "slugTaken"
    | "confirmation"
    | "noDays"
    | "emptyDay"
    | "incompleteTargets"
    | "unavailable"
    | "incompatible"
    | "invalidState"
    | undefined;
};

export async function submitProgram(
  locale: string,
  context: string,
  target: { id: string; version: number } | null,
  editorial: boolean,
  _state: ProgramFormState,
  form: FormData,
): Promise<ProgramFormState> {
  // Personal lifecycle operations are available only through their fixed entry points.
  if (
    !editorial &&
    ["activate", "duplicate", "archive"].includes(String(form.get("intent")))
  )
    return { error: "VALIDATION_FAILED" };
  return executeProgram(locale, context, target, editorial, form);
}

async function executeProgram(
  locale: string,
  context: string,
  target: { id: string; version: number } | null,
  editorial: boolean,
  form: FormData,
): Promise<ProgramFormState> {
  if (!isLocale(locale)) return { error: "VALIDATION_FAILED" };
  let id: string;
  const operation = form.get("intent");
  try {
    const actor = await currentActor(await headers());
    if (!actor || !matchesRenderContext(context, actor))
      return { error: "STALE_SESSION" };
    if (
      editorial &&
      actor.permissions.includes("programs.write") &&
      !requireStaffMfa(actor).ok
    )
      return { error: "FORBIDDEN", reason: "mfaRequired" };
    const intent = form.get("intent");
    if (intent === "archive" && form.get("confirmArchive") !== "on")
      return { error: "VALIDATION_FAILED", reason: "confirmation" };
    if (intent === "publish" && form.get("confirmReview") !== "on")
      return { error: "VALIDATION_FAILED" };
    if (intent === "adopt" && form.get("confirmAdopt") !== "on")
      return { error: "VALIDATION_FAILED" };
    const content = form.get("plan");
    let input: unknown = null;
    if (intent === "save") {
      if (typeof content !== "string" || content.length > 150000)
        return { error: "VALIDATION_FAILED" };
      try {
        input = JSON.parse(content) as unknown;
      } catch {
        return { error: "VALIDATION_FAILED" };
      }
    }
    const result =
      intent === "save"
        ? await saveProgram(
            database(),
            actor,
            target,
            input,
            editorial,
            form.get("slug"),
          )
        : intent === "duplicate" || intent === "adopt"
          ? await copyProgram(database(), actor, target, intent === "adopt")
          : intent === "activate" ||
              intent === "archive" ||
              intent === "publish" ||
              intent === "validate"
            ? await transitionProgram(
                database(),
                actor,
                target,
                intent,
                editorial,
              )
            : null;
    if (!result) return { error: "VALIDATION_FAILED" };
    if (!result.ok)
      return {
        error: result.error.code,
        fields: Object.keys(result.error.fieldErrors ?? {}).filter((field) =>
          [
            "metadata",
            "translations",
            "days",
            "exercises",
            "catalogChanged",
          ].includes(field),
        ),
        reason: (
          [
            "slugTaken",
            "noDays",
            "emptyDay",
            "incompleteTargets",
            "unavailable",
            "incompatible",
            "invalidState",
          ] as const
        ).find((reason) =>
          Object.hasOwn(result.error.fieldErrors ?? {}, reason),
        ),
        ...(intent === "publish"
          ? {
              issues: Object.keys(result.error.fieldErrors ?? {}).filter(
                (key) =>
                  [
                    "metadata",
                    "translations",
                    "days",
                    "exercises",
                    "catalogChanged",
                  ].includes(key),
              ),
            }
          : {}),
      };
    if (
      intent === "validate" &&
      "issues" in result.data &&
      Array.isArray(result.data.issues)
    ) {
      const issues = result.data.issues.filter(
        (value): value is string => typeof value === "string",
      );
      return { issues, valid: issues.length === 0 };
    }
    id = result.data.id;
    if (intent === "duplicate" || intent === "adopt") editorial = false;
  } catch {
    return { error: "DEPENDENCY_UNAVAILABLE" };
  }
  const path = `/${locale}/${editorial ? "admin/programs" : "my-programs"}`;
  revalidatePath(path);
  revalidatePath(`/${locale}/programs`);
  redirect(
    `${path}/${id}?saved=1${!editorial && ["activate", "duplicate", "archive"].includes(String(operation)) ? `&completed=${operation}` : ""}`,
  );
}
export async function searchExercises(
  locale: string,
  context: string,
  raw: unknown,
) {
  if (!isLocale(locale)) return { error: "VALIDATION_FAILED" as const };
  try {
    const actor = await currentActor(await headers());
    if (!actor || !matchesRenderContext(context, actor))
      return { error: "STALE_SESSION" as const };
    const result = await publicExercises(database(), locale, raw);
    return result.ok ? { data: result.data } : { error: result.error.code };
  } catch {
    return { error: "DEPENDENCY_UNAVAILABLE" as const };
  }
}

// Each exported endpoint fixes its own operation; submitted intent fields are ignored.
// Binding is transport, never authorization: executeProgram and services recheck authority.
export async function activatePersonalProgram(
  locale: string,
  context: string,
  target: { id: string; version: number },
  _state: ProgramFormState,
  form: FormData,
) {
  form.set("intent", "activate");
  return executeProgram(locale, context, target, false, form);
}
export async function duplicatePersonalProgram(
  locale: string,
  context: string,
  target: { id: string; version: number },
  _state: ProgramFormState,
  form: FormData,
) {
  form.set("intent", "duplicate");
  return executeProgram(locale, context, target, false, form);
}
export async function archivePersonalProgram(
  locale: string,
  context: string,
  target: { id: string; version: number },
  _state: ProgramFormState,
  form: FormData,
) {
  form.set("intent", "archive");
  return executeProgram(locale, context, target, false, form);
}
