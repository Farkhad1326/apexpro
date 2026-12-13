"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { AlertTriangle, Plus, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { EditorialMfa } from "@/features/programs/ui/editorial-mfa";
import {
  emptyPlan,
  emptyPrescription,
  objectives,
  planInput,
  type Plan,
  type Prescription,
  type StoredPlan,
  type Tracking,
} from "@/features/programs/domain/contracts";
import {
  searchExercises,
  submitProgram,
  activatePersonalProgram,
  duplicatePersonalProgram,
  archivePersonalProgram,
  type ProgramFormState,
} from "@/features/programs/server/actions";

const fields = [
  "sets",
  "repsMin",
  "repsMax",
  "durationSeconds",
  "distanceMeters",
  "load",
  "assistance",
  "restSeconds",
  "targetRir",
] as const;

function supported(field: (typeof fields)[number], tracking: Tracking) {
  if (field === "sets" || field === "restSeconds") return true;
  if (field === "load") return tracking === "load_reps";
  if (field === "assistance") return tracking === "assisted_reps";
  if (field === "distanceMeters") return tracking === "distance_duration";
  if (field === "durationSeconds")
    return ["duration", "distance_duration"].includes(tracking);
  return ["reps", "load_reps", "assisted_reps"].includes(tracking);
}

export function ProgramActions({
  locale,
  context,
  target,
  editorial = false,
  adopt = false,
  archived = false,
}: {
  locale: string;
  context: string;
  target: { id: string; version: number };
  editorial?: boolean;
  adopt?: boolean;
  archived?: boolean;
}) {
  if (!editorial && !adopt)
    return (
      <PersonalProgramActions
        locale={locale}
        context={context}
        target={target}
        archived={archived}
      />
    );
  return (
    <SharedProgramActions
      locale={locale}
      context={context}
      target={target}
      editorial={editorial}
      adopt={adopt}
      archived={archived}
    />
  );
}

type ActionProps = {
  locale: string;
  context: string;
  target: { id: string; version: number };
  archived: boolean;
};

function PersonalProgramActions({
  locale,
  context,
  target,
  archived,
}: ActionProps) {
  const t = useTranslations("Programs");
  const [activateState, activate, activating] = useActionState(
    activatePersonalProgram.bind(null, locale, context, target),
    {} as ProgramFormState,
  );
  const [duplicateState, duplicate, duplicating] = useActionState(
    duplicatePersonalProgram.bind(null, locale, context, target),
    {} as ProgramFormState,
  );
  const [archiveState, archive, archiving] = useActionState(
    archivePersonalProgram.bind(null, locale, context, target),
    {} as ProgramFormState,
  );
  const [selected, setSelected] = useState<string | null>(null);
  const pending = activating || duplicating || archiving;
  const operations = [
    {
      operation: "activate",
      action: activate,
      state: activateState,
      variant: "primary" as const,
    },
    {
      operation: "duplicate",
      action: duplicate,
      state: duplicateState,
      variant: "secondary" as const,
    },
    {
      operation: "archive",
      action: archive,
      state: archiveState,
      variant: "destructive" as const,
    },
  ] as const;

  return (
    <fieldset
      disabled={pending}
      aria-busy={pending}
      className="mt-8 space-y-5 rounded-xl border border-border bg-surface p-6"
    >
      <legend className="sr-only">{t("savedPlan")}</legend>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t("savedActionsHelp")}
      </p>

      <div className="grid gap-4 md:grid-cols-3">
        {operations
          .filter(({ operation }) => !archived || operation === "duplicate")
          .map(({ operation, action, state, variant }) => (
            <form
              key={operation}
              action={action}
              aria-label={t(operation)}
              data-program-operation={operation}
              onSubmit={(event) => {
                if (pending) {
                  event.preventDefault();
                  return;
                }
                setSelected(operation);
              }}
              onKeyDown={(event) => {
                // Enter in confirmation inputs must not implicitly perform a lifecycle mutation.
                if (
                  event.key === "Enter" &&
                  !(event.target instanceof HTMLButtonElement)
                )
                  event.preventDefault();
              }}
              className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-surface-raised p-4"
            >
              <div className="space-y-3">
                {operation === "archive" && (
                  <label className="flex min-h-11 cursor-pointer items-start gap-3 text-xs leading-relaxed text-foreground">
                    <input
                      type="checkbox"
                      name="confirmArchive"
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                    />
                    <span>{t("confirmArchive")}</span>
                  </label>
                )}

                <Button
                  type="submit"
                  name="intent"
                  value={operation}
                  variant={variant}
                  disabled={pending}
                  className="w-full"
                >
                  {t(operation)}
                </Button>
              </div>

              {selected === operation && !pending && state.error && (
                <Alert variant="destructive" role="alert">
                  {t(operation)}:{" "}
                  {state.reason
                    ? t(
                        `personalReasons.${state.reason as "confirmation" | "noDays" | "emptyDay" | "incompleteTargets" | "unavailable" | "incompatible" | "invalidState"}`,
                      )
                    : state.error === "VALIDATION_FAILED"
                      ? t("personalValidation")
                      : t(`errors.${state.error}`)}
                </Alert>
              )}
            </form>
          ))}
      </div>

      {pending && (
        <p role="status" className="font-mono text-xs text-muted-foreground">
          {t("pending")}
        </p>
      )}
    </fieldset>
  );
}

function SharedProgramActions({
  locale,
  context,
  target,
  editorial,
  adopt,
  archived,
}: ActionProps & { editorial: boolean; adopt: boolean }) {
  const t = useTranslations("Programs");
  const [state, action, pending] = useActionState(
    submitProgram.bind(null, locale, context, target, editorial),
    {} as ProgramFormState,
  );

  const intentVariant = (intent: string) => {
    if (intent === "adopt" || intent === "publish" || intent === "activate") {
      return "primary" as const;
    }
    if (intent === "archive") return "destructive" as const;
    return "secondary" as const;
  };

  return (
    <>
      <form
        action={action}
        className="mt-8 space-y-5 rounded-xl border border-border bg-surface p-6"
      >
        {!adopt && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("savedActionsHelp")}
          </p>
        )}

        {state.error && (
          <Alert variant="destructive" role="alert">
            {state.reason === "mfaRequired"
              ? t("mfaRequired")
              : t(`errors.${state.error}`)}
          </Alert>
        )}

        {state.issues && (
          <Alert variant={state.valid ? "success" : "info"} role="status">
            {state.valid
              ? t("ready")
              : state.issues
                  .map((i) =>
                    t(
                      `issues.${i as "metadata" | "translations" | "days" | "exercises" | "catalogChanged"}`,
                    ),
                  )
                  .join(" ")}
          </Alert>
        )}

        {adopt ? (
          <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-surface-raised p-3.5 text-sm leading-relaxed text-foreground">
            <input
              type="checkbox"
              name="confirmAdopt"
              required
              className="mt-0.5 size-4 shrink-0 accent-primary"
            />
            <span>{t("confirmAdopt")}</span>
          </label>
        ) : (
          !archived && (
            <div className="space-y-3">
              <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-surface-raised p-3.5 text-sm leading-relaxed text-foreground">
                <input
                  type="checkbox"
                  name="confirmArchive"
                  className="mt-0.5 size-4 shrink-0 accent-primary"
                />
                <span>{t("confirmArchive")}</span>
              </label>
              {editorial && (
                <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-surface-raised p-3.5 text-sm leading-relaxed text-foreground">
                  <input
                    type="checkbox"
                    name="confirmReview"
                    className="mt-0.5 size-4 shrink-0 accent-primary"
                  />
                  <span>{t("confirmReview")}</span>
                </label>
              )}
            </div>
          )
        )}

        <div className="flex flex-wrap items-center gap-3">
          {(adopt
            ? ["adopt"]
            : editorial
              ? archived
                ? []
                : ["validate", "publish", "archive"]
              : archived
                ? ["duplicate"]
                : ["activate", "duplicate", "archive"]
          ).map((intent) => (
            <Button
              key={intent}
              type="submit"
              name="intent"
              value={intent}
              variant={intentVariant(intent)}
              disabled={pending}
            >
              {t(
                intent as
                  | "adopt"
                  | "activate"
                  | "duplicate"
                  | "archive"
                  | "validate"
                  | "publish",
              )}
            </Button>
          ))}
          {pending && (
            <p
              role="status"
              className="font-mono text-xs text-muted-foreground"
            >
              {t("pending")}
            </p>
          )}
        </div>
      </form>
      {editorial && state.reason === "mfaRequired" && (
        <EditorialMfa context={context} />
      )}
    </>
  );
}

export function ProgramEditor({
  locale,
  context,
  target = null,
  initial,
  editorial = false,
  slug = "",
  onDirtyChange,
  interactionLocked = false,
}: {
  locale: string;
  context: string;
  target?: { id: string; version: number } | null;
  initial?: StoredPlan;
  editorial?: boolean;
  slug?: string;
  onDirtyChange?: (dirty: boolean) => void;
  interactionLocked?: boolean;
}) {
  const t = useTranslations("Programs");
  const [plan, setPlan] = useState<Plan>(
    initial ? planInput(initial) : emptyPlan(),
  );
  const [snapshots, setSnapshots] = useState(initial?.snapshots ?? {});
  const [publicSlug, setPublicSlug] = useState(slug);
  const [state, action, pending] = useActionState(
    submitProgram.bind(null, locale, context, target, editorial),
    {} as ProgramFormState,
  );
  const [q, setQ] = useState("");
  const [tracking, setTracking] = useState("");
  const [page, setPage] = useState(1);
  const [results, setResults] = useState<
    { id: string; name: string; tracking: Tracking }[]
  >([]);
  const [hasNext, setHasNext] = useState(false);
  const [searchError, setSearchError] = useState<ProgramFormState["error"]>();
  const [searching, startSearch] = useTransition();
  const [selectedDay, setSelectedDay] = useState(0);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if ((!editorial && !onDirtyChange) || !dirty) return;
    const warn = (event: BeforeUnloadEvent) => {
      // Only a confirmed server context mismatch must discard private state.
      if (
        document.querySelector(
          '[data-private-content][data-private-invalidated="true"]',
        )
      )
        return;
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, editorial, onDirtyChange]);

  const update = (next: Plan) => {
    setPlan(next);
    setDirty(true);
    onDirtyChange?.(true);
  };

  const dayUpdate = (index: number, next: Plan["days"][number]) =>
    update({
      ...plan,
      days: plan.days.map((d, i) => (i === index ? next : d)),
    });

  function move<T>(items: T[], index: number, direction: number): T[] {
    const copy = [...items];
    const other = index + direction;
    if (other < 0 || other >= copy.length) return items;
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
    return copy;
  }

  const search = (nextPage: number) =>
    startSearch(async () => {
      const result = await searchExercises(locale, context, {
        q,
        tracking,
        page: nextPage,
      });
      if (result.error) {
        setSearchError(result.error);
        return;
      }
      if (result.data) {
        setResults(result.data.items);
        setHasNext(nextPage * 12 < result.data.total);
        setPage(nextPage);
        setSearchError(undefined);
      }
    });

  const prescription = (
    di: number,
    ei: number,
    key: keyof Prescription,
    value: number | string | null,
  ) => {
    const day = plan.days[di]!;
    dayUpdate(di, {
      ...day,
      exercises: day.exercises.map((e, i) =>
        i === ei
          ? { ...e, prescription: { ...e.prescription, [key]: value } }
          : e,
      ),
    });
  };

  return (
    <div className="mt-6 space-y-8">
      <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
        {t("planningHelp")}
      </p>

      <form
        action={action}
        className="space-y-6"
        aria-busy={pending || interactionLocked}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.target instanceof HTMLInputElement)
            event.preventDefault();
        }}
      >
        <fieldset disabled={pending || interactionLocked} className="space-y-6">
          <input type="hidden" name="plan" value={JSON.stringify(plan)} />

          {state.error && (
            <Alert variant="destructive" role="alert">
              {state.reason === "slugTaken"
                ? t("slugTaken")
                : state.reason === "mfaRequired"
                  ? t("mfaRequired")
                  : t(`errors.${state.error}`)}{" "}
              {state.fields
                ?.map((f) =>
                  t(
                    `issues.${f as "metadata" | "translations" | "days" | "exercises" | "catalogChanged"}`,
                  ),
                )
                .join(" ")}
            </Alert>
          )}

          {/* Plan Metadata Card (preserves exact DOM order of title, description textarea, objective select, slug, provenance textarea) */}
          <div className="space-y-5 rounded-xl border border-border bg-surface p-6">
            <label className="block space-y-2 text-sm font-medium text-foreground">
              <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("title")}
              </span>
              <Input
                name="title"
                maxLength={160}
                required
                value={plan.title}
                onChange={(e) => update({ ...plan, title: e.target.value })}
              />
            </label>

            <label className="block space-y-2 text-sm font-medium text-foreground">
              <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("description")}
              </span>
              <Textarea
                maxLength={4000}
                rows={3}
                value={plan.description}
                onChange={(e) =>
                  update({ ...plan, description: e.target.value })
                }
              />
            </label>

            <label className="block max-w-md space-y-2 text-sm font-medium text-foreground">
              <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("objective")}
              </span>
              <Select
                value={plan.objective ?? ""}
                onChange={(e) =>
                  update({
                    ...plan,
                    objective: e.target.value
                      ? (e.target.value as Plan["objective"])
                      : null,
                  })
                }
              >
                <option value="">{t("unspecified")}</option>
                {objectives.map((o) => (
                  <option key={o} value={o}>
                    {t(`objectives.${o}`)}
                  </option>
                ))}
              </Select>
            </label>

            {editorial && (
              <div className="space-y-5 border-t border-border pt-5">
                <label className="block max-w-md space-y-2 text-sm font-medium text-foreground">
                  <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                    {t("slug")}
                  </span>
                  <Input
                    name="slug"
                    value={publicSlug}
                    onChange={(event) => {
                      setPublicSlug(event.target.value);
                      setDirty(true);
                    }}
                    required
                    readOnly={!!target}
                    pattern="[a-z][a-z0-9]*(-[a-z0-9]+)*"
                    maxLength={80}
                    className="font-mono"
                  />
                </label>

                <label className="block space-y-2 text-sm font-medium text-foreground">
                  <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                    {t("provenance")}
                  </span>
                  <Textarea
                    rows={3}
                    value={plan.provenance}
                    onChange={(e) =>
                      update({ ...plan, provenance: e.target.value })
                    }
                    maxLength={4000}
                  />
                </label>

                <div className="grid gap-5 lg:grid-cols-2">
                  {(["az", "en"] as const).map((language) => (
                    <fieldset
                      key={language}
                      className="space-y-4 rounded-xl border border-border bg-surface-raised p-5"
                    >
                      <legend className="px-2 font-mono text-xs font-semibold tracking-[0.12em] text-primary uppercase">
                        {t(language)}
                      </legend>
                      {(
                        [
                          "name",
                          "description",
                          "audience",
                          "limitations",
                          "reviewNotes",
                        ] as const
                      ).map((key) => (
                        <label
                          key={key}
                          className="block space-y-2 text-sm font-medium text-foreground"
                        >
                          <span>{t(key)}</span>
                          <Textarea
                            rows={key === "name" ? 2 : 3}
                            value={plan.translations[language][key]}
                            onChange={(e) =>
                              update({
                                ...plan,
                                translations: {
                                  ...plan.translations,
                                  [language]: {
                                    ...plan.translations[language],
                                    [key]: e.target.value,
                                  },
                                },
                              })
                            }
                            maxLength={
                              key === "name"
                                ? 160
                                : key === "audience" || key === "limitations"
                                  ? 2000
                                  : 4000
                            }
                          />
                        </label>
                      ))}
                    </fieldset>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <h2 className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground">
              {t("days")}
            </h2>
            <Badge variant="mono-meta" className="tabular-nums">
              {t("dayCount", { count: plan.days.length })}
            </Badge>
          </div>

          {plan.days.map((day, di) => (
            <fieldset
              key={day.id}
              className="space-y-5 rounded-xl border border-border bg-surface p-6"
              data-program-day
            >
              <legend className="px-2 font-mono text-xs font-semibold tracking-[0.1em] text-primary uppercase tabular-nums">
                {t("dayNumber", { number: di + 1 })}
              </legend>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-2 text-sm font-medium text-foreground">
                  <span>{t("dayName")}</span>
                  <Input
                    required
                    maxLength={160}
                    value={day.name}
                    onChange={(e) =>
                      dayUpdate(di, { ...day, name: e.target.value })
                    }
                  />
                </label>

                {editorial && (
                  <label className="block space-y-2 text-sm font-medium text-foreground">
                    <span>{t("dayNameAz")}</span>
                    <Input
                      maxLength={160}
                      value={day.nameAz}
                      onChange={(e) =>
                        dayUpdate(di, { ...day, nameAz: e.target.value })
                      }
                    />
                  </label>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={di === 0}
                  onClick={() =>
                    update({ ...plan, days: move(plan.days, di, -1) })
                  }
                >
                  {t("up")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={di === plan.days.length - 1}
                  onClick={() =>
                    update({ ...plan, days: move(plan.days, di, 1) })
                  }
                >
                  {t("down")}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  onClick={() => {
                    if (window.confirm(t("removeDayConfirm"))) {
                      update({
                        ...plan,
                        days: plan.days.filter((_, i) => i !== di),
                      });
                      setSelectedDay(0);
                    }
                  }}
                >
                  {t("removeDay")}
                </Button>
              </div>

              {day.exercises.map((entry, ei) => {
                const snapshot = snapshots[entry.id];
                if (!snapshot) return null;
                return (
                  <fieldset
                    key={entry.id}
                    className="space-y-4 rounded-lg border border-border bg-surface-raised p-4 sm:p-5"
                    data-planned-exercise
                  >
                    <legend className="px-2 font-display text-base font-semibold text-foreground">
                      {snapshot.names[locale as "az" | "en"]}
                    </legend>

                    {initial?.availability[entry.id] === false && (
                      <div className="flex items-start gap-2 rounded-md border border-warning/35 bg-warning/10 px-3 py-2 text-xs text-warning">
                        <AlertTriangle
                          className="mt-0.5 size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <p>{t("unavailableExercise")}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono text-xs text-muted-foreground tabular-nums">
                        {snapshot.version
                          ? t("snapshot", { version: snapshot.version })
                          : t("snapshotOnSave")}
                      </p>
                      <Badge variant="mono-meta">
                        {t(`trackingModes.${snapshot.tracking}`)}
                      </Badge>
                    </div>

                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {fields
                        .filter((key) => supported(key, snapshot.tracking))
                        .map((key) => (
                          <label
                            key={key}
                            className="space-y-1.5 text-xs font-medium text-muted-foreground"
                          >
                            <span className="block">{t(key)}</span>
                            <Input
                              type="number"
                              className="bg-background font-mono tabular-nums"
                              step={
                                [
                                  "load",
                                  "assistance",
                                  "distanceMeters",
                                ].includes(key)
                                  ? "any"
                                  : 1
                              }
                              min={
                                key === "restSeconds" ||
                                key === "targetRir" ||
                                key === "load" ||
                                key === "assistance"
                                  ? 0
                                  : key === "distanceMeters"
                                    ? 0.1
                                    : 1
                              }
                              value={entry.prescription[key] ?? ""}
                              onChange={(e) =>
                                prescription(
                                  di,
                                  ei,
                                  key,
                                  e.target.value === ""
                                    ? null
                                    : Number(e.target.value),
                                )
                              }
                            />
                          </label>
                        ))}
                      {["load_reps", "assisted_reps"].includes(
                        snapshot.tracking,
                      ) && (
                        <label className="space-y-1.5 text-xs font-medium text-muted-foreground">
                          <span className="block">{t("loadUnit")}</span>
                          <Select
                            className="bg-background font-mono"
                            value={entry.prescription.loadUnit ?? ""}
                            onChange={(e) =>
                              prescription(
                                di,
                                ei,
                                "loadUnit",
                                e.target.value || null,
                              )
                            }
                          >
                            <option value="">{t("unspecified")}</option>
                            <option value="kg">{t("kg")}</option>
                            <option value="lb">{t("lb")}</option>
                          </Select>
                        </label>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2.5 border-t border-border pt-3.5">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={ei === 0}
                        onClick={() =>
                          dayUpdate(di, {
                            ...day,
                            exercises: move(day.exercises, ei, -1),
                          })
                        }
                      >
                        {t("up")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={ei === day.exercises.length - 1}
                        onClick={() =>
                          dayUpdate(di, {
                            ...day,
                            exercises: move(day.exercises, ei, 1),
                          })
                        }
                      >
                        {t("down")}
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() =>
                          dayUpdate(di, {
                            ...day,
                            exercises: day.exercises.filter((_, i) => i !== ei),
                          })
                        }
                      >
                        {t("removeExercise")}
                      </Button>
                    </div>
                  </fieldset>
                );
              })}
            </fieldset>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="secondary"
                disabled={plan.days.length >= 14}
                onClick={() =>
                  update({
                    ...plan,
                    days: [
                      ...plan.days,
                      {
                        id: crypto.randomUUID(),
                        name: t("newDay"),
                        nameAz: "",
                        exercises: [],
                      },
                    ],
                  })
                }
              >
                <Plus className="size-4" aria-hidden="true" />
                <span>{t("addDay")}</span>
              </Button>

              <Button
                type="submit"
                name="intent"
                value="save"
                variant="primary"
              >
                {pending ? t("pending") : t("save")}
              </Button>
            </div>

            <Badge
              role="status"
              variant={dirty ? "warning" : "mono-meta"}
              className="font-mono"
            >
              {dirty ? t("unsaved") : t("savedPlan")}
            </Badge>
          </div>
        </fieldset>
      </form>

      {editorial && state.reason === "mfaRequired" && (
        <EditorialMfa context={context} />
      )}

      {/* Keep this as the ONLY <section> in ProgramEditor to preserve E2E `section input` / `section button` selectors */}
      {!!plan.days.length && (
        <section
          className="space-y-5 rounded-xl border border-border bg-surface p-6"
          aria-label={t("exerciseSearch")}
        >
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {t("exerciseSearch")}
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block space-y-2 text-sm font-medium text-foreground">
              <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("addToDay")}
              </span>
              <Select
                value={selectedDay}
                onChange={(e) => setSelectedDay(Number(e.target.value))}
              >
                {plan.days.map((d, i) => (
                  <option key={d.id} value={i}>
                    {d.name}
                  </option>
                ))}
              </Select>
            </label>

            <label className="block space-y-2 text-sm font-medium text-foreground">
              <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("search")}
              </span>
              <Input
                maxLength={100}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>

            <label className="block space-y-2 text-sm font-medium text-foreground">
              <span className="block font-mono text-[0.6875rem] tracking-[0.1em] text-muted-foreground uppercase">
                {t("tracking")}
              </span>
              <Select
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
              >
                <option value="">{t("all")}</option>
                {(
                  [
                    "reps",
                    "load_reps",
                    "assisted_reps",
                    "duration",
                    "distance_duration",
                  ] as const
                ).map((mode) => (
                  <option key={mode} value={mode}>
                    {t(`trackingModes.${mode}`)}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          <div>
            <Button
              type="button"
              variant="secondary"
              disabled={searching || pending || interactionLocked}
              onClick={() => search(1)}
            >
              <Search className="size-4" aria-hidden="true" />
              <span>{searching ? t("loading") : t("search")}</span>
            </Button>
          </div>

          {searchError && (
            <Alert variant="destructive" role="alert">
              {t(`errors.${searchError}`)}
            </Alert>
          )}

          {!results.length && (
            <p className="text-sm text-muted-foreground">{t("searchEmpty")}</p>
          )}

          {results.length > 0 && (
            <ul className="divide-y divide-border rounded-lg border border-border bg-surface-raised">
              {results.map((e) => (
                <li
                  key={e.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-sm font-medium text-foreground">
                      {e.name}
                    </span>
                    <Badge variant="mono-meta">
                      {t(`trackingModes.${e.tracking}`)}
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant="primary"
                    disabled={
                      pending ||
                      interactionLocked ||
                      (plan.days[selectedDay]?.exercises.length ?? 50) >= 50
                    }
                    onClick={() => {
                      const day = plan.days[selectedDay];
                      if (!day) return;
                      const id = crypto.randomUUID();
                      setSnapshots({
                        ...snapshots,
                        [id]: {
                          exerciseId: e.id,
                          version: 0,
                          tracking: e.tracking,
                          names: { az: e.name, en: e.name },
                        },
                      });
                      dayUpdate(selectedDay, {
                        ...day,
                        exercises: [
                          ...day.exercises,
                          {
                            id,
                            exerciseId: e.id,
                            prescription: emptyPrescription(),
                          },
                        ],
                      });
                    }}
                  >
                    {t("addExercise")}
                  </Button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={page <= 1 || searching}
              onClick={() => search(page - 1)}
            >
              {t("previous")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={!hasNext || searching}
              onClick={() => search(page + 1)}
            >
              {t("next")}
            </Button>
          </div>
        </section>
      )}
    </div>
  );
}
