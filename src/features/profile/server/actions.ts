"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { matchesRenderContext } from "@/server/auth/render-context";
import { isLocale } from "@/i18n/locales";
import {
  deleteObservation,
  saveObservation,
  saveProfile,
} from "@/features/profile/server/service";
import type { FormState } from "@/features/profile/domain/form-state";

export async function submitProfile(
  locale: string,
  context: string,
  version: number,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  if (!isLocale(locale)) return { error: "VALIDATION_FAILED" };
  try {
    const actor = await currentActor(await headers());
    if (!actor || !matchesRenderContext(context, actor))
      return { error: "STALE_SESSION" };
    const nullable = (key: string) => form.get(key) || null;
    const number = (key: string) =>
      nullable(key) === null ? null : Number(form.get(key));
    const result = await saveProfile(database(), actor, version, {
      objective: nullable("objective"),
      experience: nullable("experience"),
      weeklyFrequency: number("weeklyFrequency"),
      sessionMinutes: number("sessionMinutes"),
      environment: nullable("environment"),
      units: form.get("units"),
      equipment: form.getAll("equipment"),
    });
    if (!result.ok)
      return {
        error: result.error.code,
        fields: Object.keys(result.error.fieldErrors ?? {}),
      };
  } catch {
    return { error: "DEPENDENCY_UNAVAILABLE" };
  }
  revalidatePath(`/${locale}/profile`);
  redirect(`/${locale}/profile?saved=1`);
}
export async function submitObservation(
  locale: string,
  context: string,
  target: { id: string; version: number } | null,
  _state: FormState,
  form: FormData,
): Promise<FormState> {
  if (!isLocale(locale)) return { error: "VALIDATION_FAILED" };
  try {
    const actor = await currentActor(await headers());
    if (!actor || !matchesRenderContext(context, actor))
      return { error: "STALE_SESSION" };
    const intent = form.get("intent");
    if (intent !== "save" && intent !== "delete")
      return { error: "VALIDATION_FAILED" };
    if (intent === "delete" && (!target || form.get("confirm") !== "on"))
      return { error: "VALIDATION_FAILED", fields: ["confirm"] };
    const result =
      intent === "delete"
        ? await deleteObservation(database(), actor, target)
        : await saveObservation(
            database(),
            actor,
            {
              type: form.get("type"),
              value: form.get("value"),
              unit: form.get("unit"),
              method: form.get("method"),
              observedAt: `${String(form.get("observedAt"))}Z`,
            },
            target,
          );
    if (!result.ok)
      return {
        error: result.error.code,
        fields: Object.keys(result.error.fieldErrors ?? {}),
      };
  } catch {
    return { error: "DEPENDENCY_UNAVAILABLE" };
  }
  revalidatePath(`/${locale}/profile/measurements`);
  redirect(`/${locale}/profile/measurements?saved=1`);
}
