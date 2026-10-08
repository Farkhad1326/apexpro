"use client";

import { useActionState } from "react";
import { buttonVariants } from "@/components/ui/button";
import {
  lateralities,
  mechanics,
  movementPatterns,
  resistanceModes,
  trackingModes,
  type ExerciseInput,
} from "@/features/exercises/domain/catalog";
import type en from "@/i18n/messages/en.json";
import type { ErrorCode } from "@/lib/result";

export type EditorState = {
  error?: ErrorCode | "STALE_SESSION";
  issues?: string[];
};
type Props = {
  input: ExerciseInput;
  version: number;
  status: "draft" | "published" | "archived";
  existing: boolean;
  slugLocked: boolean;
  labels: typeof en.Catalog;
  options: {
    muscles: { code: string; label: string }[];
    equipment: { code: string; label: string }[];
  };
  action: (state: EditorState, data: FormData) => Promise<EditorState>;
};
const control =
  "min-h-11 w-full rounded-md border border-border-strong bg-background px-3 py-2 text-foreground";
export function ExerciseEditor({
  input,
  labels: t,
  options,
  action,
  existing,
  slugLocked,
  status,
  version,
}: Props) {
  const [state, submit, pending] = useActionState(action, {});
  return (
    <form action={submit} className="mt-7 space-y-9">
      <p className="text-sm text-muted-foreground">
        {t.statuses[status]} · {t.version} {version}
      </p>
      {state.error && (
        <p
          role="alert"
          className="rounded-md border border-destructive p-4 text-destructive"
        >
          {t.errors[state.error]}
        </p>
      )}
      {state.issues && (
        <section role="status" className="rounded-md border bg-surface p-4">
          <h2 className="font-bold">
            {state.issues.length ? t.notEligible : t.eligible}
          </h2>
          <ul className="mt-2 list-disc pl-5">
            {state.issues.map((issue) => (
              <li key={issue}>
                {t.publicationIssues[issue as keyof typeof t.publicationIssues]}
              </li>
            ))}
          </ul>
        </section>
      )}
      <fieldset disabled={pending} className="space-y-8 disabled:opacity-70">
        <legend className="mb-4 text-xl font-bold">{t.metadata}</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="space-y-2">
            <span>{t.code}</span>
            <input
              name="code"
              defaultValue={input.code}
              required
              maxLength={80}
              readOnly={existing}
              className={control}
            />
          </label>
          <label className="space-y-2">
            <span>{t.slug}</span>
            <input
              name="slug"
              defaultValue={input.slug}
              required
              maxLength={80}
              readOnly={slugLocked}
              className={control}
            />
          </label>
          <label className="space-y-2">
            <span>{t.tracking}</span>
            <select
              name="tracking"
              defaultValue={input.tracking}
              className={control}
            >
              {trackingModes.map((v) => (
                <option key={v} value={v}>
                  {t.trackingModes[v]}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span>{t.resistance}</span>
            <select
              name="resistance"
              defaultValue={input.resistance}
              className={control}
            >
              {resistanceModes.map((v) => (
                <option key={v} value={v}>
                  {t.resistances[v]}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span>{t.movement}</span>
            <select
              name="movement"
              defaultValue={input.movement}
              className={control}
            >
              {movementPatterns.map((v) => (
                <option key={v} value={v}>
                  {t.movements[v]}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span>{t.mechanics}</span>
            <select
              name="mechanics"
              defaultValue={input.mechanics}
              className={control}
            >
              {mechanics.map((v) => (
                <option key={v} value={v}>
                  {t.mechanicTypes[v]}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2">
            <span>{t.laterality}</span>
            <select
              name="laterality"
              defaultValue={input.laterality}
              className={control}
            >
              {lateralities.map((v) => (
                <option key={v} value={v}>
                  {t.lateralities[v]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-sm text-muted-foreground">{t.identityHint}</p>
        <div className="grid gap-8 lg:grid-cols-2">
          {(["az", "en"] as const).map((locale) => (
            <fieldset key={locale} className="space-y-4 rounded-lg border p-5">
              <legend className="px-2 text-lg font-bold">{t[locale]}</legend>
              <label className="block space-y-2">
                <span>{t.name}</span>
                <input
                  name={`${locale}.name`}
                  defaultValue={input.translations[locale].name}
                  maxLength={160}
                  className={control}
                />
              </label>
              <label className="block space-y-2">
                <span>{t.description}</span>
                <textarea
                  name={`${locale}.description`}
                  defaultValue={input.translations[locale].description}
                  rows={3}
                  maxLength={2000}
                  className={control}
                />
              </label>
              <label className="block space-y-2">
                <span>{t.instructions}</span>
                <span className="block text-sm text-muted-foreground">
                  {t.linesHint}
                </span>
                <textarea
                  name={`${locale}.instructions`}
                  defaultValue={input.translations[locale].instructions.join(
                    "\n",
                  )}
                  rows={6}
                  maxLength={20000}
                  className={control}
                />
              </label>
              <label className="block space-y-2">
                <span>{t.cautions}</span>
                <textarea
                  name={`${locale}.cautions`}
                  defaultValue={input.translations[locale].cautions}
                  rows={3}
                  maxLength={2000}
                  className={control}
                />
              </label>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  name={`${locale}.approved`}
                  type="checkbox"
                  defaultChecked={input.translations[locale].approved}
                />
                <span>{t.translationApproved}</span>
              </label>
            </fieldset>
          ))}
        </div>
        <fieldset>
          <legend className="mb-4 text-xl font-bold">{t.muscle}</legend>
          <p className="mb-4 text-sm text-muted-foreground">{t.muscleNote}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {options.muscles.map((m) => (
              <label key={m.code} className="space-y-2">
                <span>{m.label}</span>
                <select
                  name={`muscle.${m.code}`}
                  defaultValue={
                    input.muscles.find((r) => r.code === m.code)?.role ?? ""
                  }
                  className={control}
                >
                  <option value="">{t.unassigned}</option>
                  <option value="primary">{t.primary}</option>
                  <option value="secondary">{t.secondary}</option>
                </select>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-4 text-xl font-bold">{t.equipment}</legend>
          <p className="mb-4 leading-7 text-muted-foreground">
            {t.configurationHint}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <fieldset key={i} className="rounded-md border p-4">
                <legend className="px-2">
                  {t.configuration} {i + 1}
                </legend>
                {options.equipment.map((e) => (
                  <label
                    key={e.code}
                    className="flex min-h-11 items-center gap-3"
                  >
                    <input
                      name={`equipment.${i}`}
                      value={e.code}
                      type="checkbox"
                      defaultChecked={input.equipment[i]?.includes(e.code)}
                    />
                    <span>{e.label}</span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <fieldset className="mt-5">
            <legend className="font-semibold">{t.optional}</legend>
            <div className="flex flex-wrap gap-x-6">
              {options.equipment.map((e) => (
                <label
                  key={e.code}
                  className="flex min-h-11 items-center gap-3"
                >
                  <input
                    name="optionalEquipment"
                    value={e.code}
                    type="checkbox"
                    defaultChecked={input.optionalEquipment.includes(e.code)}
                  />
                  <span>{e.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </fieldset>
        <fieldset className="space-y-5">
          <legend className="mb-4 text-xl font-bold">{t.review}</legend>
          <label className="block space-y-2">
            <span>{t.provenance}</span>
            <textarea
              name="provenance"
              defaultValue={input.provenance}
              rows={4}
              maxLength={4000}
              className={control}
            />
          </label>
          <label className="block space-y-2">
            <span>{t.sources}</span>
            <span className="block text-sm text-muted-foreground">
              {t.sourcesHint}
            </span>
            <textarea
              name="sources"
              defaultValue={input.sources.join("\n")}
              rows={3}
              maxLength={10000}
              className={control}
            />
          </label>
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              name="editorialApproved"
              defaultChecked={input.editorialApproved}
            />
            <span>{t.editorialApproved}</span>
          </label>
        </fieldset>
        <p className="max-w-3xl leading-7 text-muted-foreground">
          {t.saveHint}
        </p>
        <div className="flex flex-wrap gap-4 border-t pt-6">
          <button name="intent" value="save" className={buttonVariants()}>
            {pending ? t.saving : t.save}
          </button>
          {existing && (
            <>
              <button
                name="intent"
                value="validate"
                formNoValidate
                className={buttonVariants({ variant: "outline" })}
              >
                {t.validate}
              </button>
              {status === "draft" && (
                <button
                  name="intent"
                  value="publish"
                  formNoValidate
                  className={buttonVariants({ variant: "outline" })}
                >
                  {t.publish}
                </button>
              )}
              {status === "published" && (
                <button
                  name="intent"
                  value="archive"
                  formNoValidate
                  className={buttonVariants({ variant: "destructive" })}
                >
                  {t.archive}
                </button>
              )}
            </>
          )}
        </div>
      </fieldset>
    </form>
  );
}
