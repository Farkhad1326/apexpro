"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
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
    <form action={submit} className="mt-6 space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <Badge
          variant={
            status === "published"
              ? "success"
              : status === "archived"
                ? "mono-meta"
                : "neutral"
          }
          className="font-mono tabular-nums"
        >
          {t.statuses[status]} · {t.version} {version}
        </Badge>
      </div>

      {state.error && (
        <Alert variant="destructive">{t.errors[state.error]}</Alert>
      )}

      {state.issues && (
        <Alert
          variant={state.issues.length ? "warning" : "success"}
          role="status"
        >
          <p className="font-semibold text-foreground">
            {state.issues.length ? t.notEligible : t.eligible}
          </p>
          {state.issues.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {state.issues.map((issue) => (
                <li key={issue}>
                  {
                    t.publicationIssues[
                      issue as keyof typeof t.publicationIssues
                    ]
                  }
                </li>
              ))}
            </ul>
          )}
        </Alert>
      )}

      <fieldset disabled={pending} className="space-y-8 disabled:opacity-70">
        <fieldset className="rounded-xl border border-border bg-surface p-6">
          <legend className="px-2 font-display text-lg font-semibold text-foreground">
            {t.metadata}
          </legend>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="space-y-2 text-sm font-medium text-foreground">
              <span>{t.code}</span>
              <Input
                name="code"
                defaultValue={input.code}
                required
                maxLength={80}
                readOnly={existing}
                className="font-mono"
              />
            </label>
            <label className="space-y-2 text-sm font-medium text-foreground">
              <span>{t.slug}</span>
              <Input
                name="slug"
                defaultValue={input.slug}
                required
                maxLength={80}
                readOnly={slugLocked}
                className="font-mono"
              />
            </label>
            <label className="space-y-2 text-sm font-medium text-foreground">
              <span>{t.tracking}</span>
              <Select name="tracking" defaultValue={input.tracking}>
                {trackingModes.map((v) => (
                  <option key={v} value={v}>
                    {t.trackingModes[v]}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-2 text-sm font-medium text-foreground">
              <span>{t.resistance}</span>
              <Select name="resistance" defaultValue={input.resistance}>
                {resistanceModes.map((v) => (
                  <option key={v} value={v}>
                    {t.resistances[v]}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-2 text-sm font-medium text-foreground">
              <span>{t.movement}</span>
              <Select name="movement" defaultValue={input.movement}>
                {movementPatterns.map((v) => (
                  <option key={v} value={v}>
                    {t.movements[v]}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-2 text-sm font-medium text-foreground">
              <span>{t.mechanics}</span>
              <Select name="mechanics" defaultValue={input.mechanics}>
                {mechanics.map((v) => (
                  <option key={v} value={v}>
                    {t.mechanicTypes[v]}
                  </option>
                ))}
              </Select>
            </label>
            <label className="space-y-2 text-sm font-medium text-foreground">
              <span>{t.laterality}</span>
              <Select name="laterality" defaultValue={input.laterality}>
                {lateralities.map((v) => (
                  <option key={v} value={v}>
                    {t.lateralities[v]}
                  </option>
                ))}
              </Select>
            </label>
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
            {t.identityHint}
          </p>
        </fieldset>

        <div className="grid gap-6 lg:grid-cols-2">
          {(["az", "en"] as const).map((locale) => (
            <fieldset
              key={locale}
              className="space-y-4 rounded-xl border border-border bg-surface p-6"
            >
              <legend className="px-2 font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
                {t[locale]}
              </legend>
              <label className="block space-y-2 text-sm font-medium text-foreground">
                <span>{t.name}</span>
                <Input
                  name={`${locale}.name`}
                  defaultValue={input.translations[locale].name}
                  maxLength={160}
                />
              </label>
              <label className="block space-y-2 text-sm font-medium text-foreground">
                <span>{t.description}</span>
                <Textarea
                  name={`${locale}.description`}
                  defaultValue={input.translations[locale].description}
                  rows={3}
                  maxLength={2000}
                />
              </label>
              <label className="block space-y-2 text-sm font-medium text-foreground">
                <span>{t.instructions}</span>
                <span className="block text-xs font-normal text-muted-foreground">
                  {t.linesHint}
                </span>
                <Textarea
                  name={`${locale}.instructions`}
                  defaultValue={input.translations[locale].instructions.join(
                    "\n",
                  )}
                  rows={6}
                  maxLength={20000}
                />
              </label>
              <label className="block space-y-2 text-sm font-medium text-foreground">
                <span>{t.cautions}</span>
                <Textarea
                  name={`${locale}.cautions`}
                  defaultValue={input.translations[locale].cautions}
                  rows={3}
                  maxLength={2000}
                />
              </label>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface-raised px-3.5 py-2 text-sm text-foreground">
                <input
                  name={`${locale}.approved`}
                  type="checkbox"
                  defaultChecked={input.translations[locale].approved}
                  className="size-4 accent-primary"
                />
                <span>{t.translationApproved}</span>
              </label>
            </fieldset>
          ))}
        </div>

        <fieldset className="rounded-xl border border-border bg-surface p-6">
          <legend className="px-2 font-display text-lg font-semibold text-foreground">
            {t.muscle}
          </legend>
          <p className="mb-5 text-sm text-muted-foreground">{t.muscleNote}</p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {options.muscles.map((m) => (
              <label
                key={m.code}
                className="space-y-2 text-sm font-medium text-foreground"
              >
                <span>{m.label}</span>
                <Select
                  name={`muscle.${m.code}`}
                  defaultValue={
                    input.muscles.find((r) => r.code === m.code)?.role ?? ""
                  }
                >
                  <option value="">{t.unassigned}</option>
                  <option value="primary">{t.primary}</option>
                  <option value="secondary">{t.secondary}</option>
                </Select>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="rounded-xl border border-border bg-surface p-6">
          <legend className="px-2 font-display text-lg font-semibold text-foreground">
            {t.equipment}
          </legend>
          <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
            {t.configurationHint}
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <fieldset
                key={i}
                className="rounded-lg border border-border bg-surface-raised p-4"
              >
                <legend className="px-2 font-mono text-xs font-semibold text-muted-foreground uppercase">
                  {t.configuration} {i + 1}
                </legend>
                {options.equipment.map((e) => (
                  <label
                    key={e.code}
                    className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground"
                  >
                    <input
                      name={`equipment.${i}`}
                      value={e.code}
                      type="checkbox"
                      defaultChecked={input.equipment[i]?.includes(e.code)}
                      className="size-4 accent-primary"
                    />
                    <span>{e.label}</span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <fieldset className="mt-5 border-t border-border pt-5">
            <legend className="text-sm font-semibold text-foreground">
              {t.optional}
            </legend>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
              {options.equipment.map((e) => (
                <label
                  key={e.code}
                  className="flex min-h-11 cursor-pointer items-center gap-3 text-sm text-foreground"
                >
                  <input
                    name="optionalEquipment"
                    value={e.code}
                    type="checkbox"
                    defaultChecked={input.optionalEquipment.includes(e.code)}
                    className="size-4 accent-primary"
                  />
                  <span>{e.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </fieldset>

        <fieldset className="space-y-5 rounded-xl border border-border bg-surface p-6">
          <legend className="px-2 font-display text-lg font-semibold text-foreground">
            {t.review}
          </legend>
          <label className="block space-y-2 text-sm font-medium text-foreground">
            <span>{t.provenance}</span>
            <Textarea
              name="provenance"
              defaultValue={input.provenance}
              rows={4}
              maxLength={4000}
            />
          </label>
          <label className="block space-y-2 text-sm font-medium text-foreground">
            <span>{t.sources}</span>
            <span className="block text-xs font-normal text-muted-foreground">
              {t.sourcesHint}
            </span>
            <Textarea
              name="sources"
              defaultValue={input.sources.join("\n")}
              rows={3}
              maxLength={10000}
              className="font-mono text-sm"
            />
          </label>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface-raised px-3.5 py-2 text-sm text-foreground">
            <input
              type="checkbox"
              name="editorialApproved"
              defaultChecked={input.editorialApproved}
              className="size-4 accent-primary"
            />
            <span>{t.editorialApproved}</span>
          </label>
        </fieldset>

        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {t.saveHint}
        </p>

        <div className="flex flex-wrap gap-3 border-t border-border pt-6">
          <Button type="submit" name="intent" value="save" variant="primary">
            {pending ? t.saving : t.save}
          </Button>
          {existing && (
            <>
              <Button
                type="submit"
                name="intent"
                value="validate"
                formNoValidate
                variant="secondary"
              >
                {t.validate}
              </Button>
              {status === "draft" && (
                <Button
                  type="submit"
                  name="intent"
                  value="publish"
                  formNoValidate
                  variant="outline"
                >
                  {t.publish}
                </Button>
              )}
              {status === "published" && (
                <Button
                  type="submit"
                  name="intent"
                  value="archive"
                  formNoValidate
                  variant="destructive"
                >
                  {t.archive}
                </Button>
              )}
            </>
          )}
        </div>
      </fieldset>
    </form>
  );
}
