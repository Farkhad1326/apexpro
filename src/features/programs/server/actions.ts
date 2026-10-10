"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { matchesRenderContext } from "@/server/auth/render-context";
import { isLocale } from "@/i18n/locales";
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
};

export async function submitProgram(
  locale: string,
  context: string,
  target: { id: string; version: number } | null,
  editorial: boolean,
  _state: ProgramFormState,
  form: FormData,
): Promise<ProgramFormState> {
  if (!isLocale(locale)) return { error: "VALIDATION_FAILED" };
  let id: string;
  try {
    const actor = await currentActor(await headers());
    if (!actor || !matchesRenderContext(context, actor))
      return { error: "STALE_SESSION" };
    const intent = form.get("intent");
    if (intent === "archive" && form.get("confirmArchive") !== "on")
      return { error: "VALIDATION_FAILED" };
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
        fields: Object.keys(result.error.fieldErrors ?? {}),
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
  redirect(`${path}/${id}?saved=1`);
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
