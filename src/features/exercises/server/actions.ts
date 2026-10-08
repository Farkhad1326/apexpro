"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { database } from "@/db/client";
import { currentActor } from "@/server/auth/runtime";
import { matchesRenderContext } from "@/server/auth/render-context";
import { isLocale } from "@/i18n/locales";
import {
  createDraft,
  editExercise,
  transitionExercise,
} from "@/features/exercises/server/service";
import type { EditorState } from "@/features/exercises/ui/editor";

export async function submitExercise(
  locale: string,
  context: string,
  id: string | null,
  version: number,
  _previous: EditorState,
  form: FormData,
): Promise<EditorState> {
  if (!isLocale(locale)) return { error: "VALIDATION_FAILED" };
  let destination: string | undefined;
  try {
    const actor = await currentActor(await headers());
    if (!actor || !matchesRenderContext(context, actor))
      return { error: "STALE_SESSION" };
    const intent = form.get("intent");
    if (intent === "validate" || intent === "publish" || intent === "archive") {
      if (!id) return { error: "VALIDATION_FAILED" };
      const result = await transitionExercise(
        database(),
        actor,
        { id, version },
        intent,
      );
      if (!result.ok) return { error: result.error.code };
      if (intent === "validate") return { issues: result.data.issues };
      destination = `/${locale}/admin/exercises/${id}?saved=1`;
    } else if (intent === "save") {
      const lines = (key: string) =>
        String(form.get(key) ?? "")
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean);
      const text = (language: string) => ({
        name: form.get(`${language}.name`),
        description: form.get(`${language}.description`),
        instructions: lines(`${language}.instructions`),
        cautions: form.get(`${language}.cautions`),
        approved: form.get(`${language}.approved`) === "on",
      });
      const muscles = [...form.entries()]
        .filter(([key, value]) => key.startsWith("muscle.") && value !== "")
        .map(([key, role]) => ({ code: key.slice(7), role }));
      const input = {
        code: form.get("code"),
        slug: form.get("slug"),
        tracking: form.get("tracking"),
        resistance: form.get("resistance"),
        movement: form.get("movement"),
        mechanics: form.get("mechanics"),
        laterality: form.get("laterality"),
        translations: { az: text("az"), en: text("en") },
        muscles,
        equipment: Array.from({ length: 6 }, (_, i) =>
          form.getAll(`equipment.${i}`),
        ).filter((items) => items.length),
        optionalEquipment: form.getAll("optionalEquipment"),
        provenance: form.get("provenance"),
        sources: lines("sources"),
        editorialApproved: form.get("editorialApproved") === "on",
      };
      const result = id
        ? await editExercise(database(), actor, { id, version }, input)
        : await createDraft(database(), actor, input);
      if (!result.ok) return { error: result.error.code };
      destination = `/${locale}/admin/exercises/${result.data.id}?saved=1`;
    } else return { error: "VALIDATION_FAILED" };
  } catch {
    return { error: "DEPENDENCY_UNAVAILABLE" };
  }
  redirect(destination);
}
