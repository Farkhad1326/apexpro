"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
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
const controlClass =
  "min-h-11 w-full rounded-md border border-border-strong bg-background px-3 py-2 text-foreground";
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
    { operation: "activate", action: activate, state: activateState },
    { operation: "duplicate", action: duplicate, state: duplicateState },
    { operation: "archive", action: archive, state: archiveState },
  ] as const;
  return (
    <fieldset
      disabled={pending}
      aria-busy={pending}
      className="mt-8 space-y-4 border-t pt-6"
    >
      <legend className="sr-only">{t("savedPlan")}</legend>
      <p className="text-muted-foreground">{t("savedActionsHelp")}</p>
      {operations
        .filter(({ operation }) => !archived || operation === "duplicate")
        .map(({ operation, action, state }) => (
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
            className="space-y-3"
          >
            {operation === "archive" && (
              <label className="flex gap-3">
                <input type="checkbox" name="confirmArchive" />
                {t("confirmArchive")}
              </label>
            )}
            <Button
              type="submit"
              name="intent"
              value={operation}
              disabled={pending}
            >
              {t(operation)}
            </Button>
            {selected === operation && !pending && state.error && (
              <p role="alert">
                {t(operation)}:{" "}
                {state.reason
                  ? t(
                      `personalReasons.${state.reason as "confirmation" | "noDays" | "emptyDay" | "incompleteTargets" | "unavailable" | "incompatible" | "invalidState"}`,
                    )
                  : state.error === "VALIDATION_FAILED"
                    ? t("personalValidation")
                    : t(`errors.${state.error}`)}
              </p>
            )}
          </form>
        ))}
      {pending && <p role="status">{t("pending")}</p>}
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
  return (
    <>
      <form action={action} className="mt-8 space-y-4 border-t pt-6">
        {!adopt && (
          <p className="text-muted-foreground">{t("savedActionsHelp")}</p>
        )}
        {state.error && (
          <p role="alert">
            {state.reason === "mfaRequired"
              ? t("mfaRequired")
              : t(`errors.${state.error}`)}
          </p>
        )}
        {state.issues && (
          <p role="status">
            {state.valid
              ? t("ready")
              : state.issues
                  .map((i) =>
                    t(
                      `issues.${i as "metadata" | "translations" | "days" | "exercises" | "catalogChanged"}`,
                    ),
                  )
                  .join(" ")}
          </p>
        )}
        {adopt ? (
          <label className="flex gap-3">
            <input type="checkbox" name="confirmAdopt" required />
            {t("confirmAdopt")}
          </label>
        ) : (
          !archived && (
            <>
              <label className="flex gap-3">
                <input type="checkbox" name="confirmArchive" />
                {t("confirmArchive")}
              </label>
              {editorial && (
                <label className="flex gap-3">
                  <input type="checkbox" name="confirmReview" />
                  {t("confirmReview")}
                </label>
              )}
            </>
          )
        )}
        <div className="flex flex-wrap gap-3">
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
          {pending && <p role="status">{t("pending")}</p>}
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
      <p className="max-w-3xl text-muted-foreground">{t("planningHelp")}</p>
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
            <p role="alert">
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
            </p>
          )}
          <label className="block">
            {t("title")}
            <input
              className={controlClass}
              name="title"
              maxLength={160}
              required
              value={plan.title}
              onChange={(e) => update({ ...plan, title: e.target.value })}
            />
          </label>
          <label className="block">
            {t("description")}
            <textarea
              className={controlClass}
              maxLength={4000}
              value={plan.description}
              onChange={(e) => update({ ...plan, description: e.target.value })}
            />
          </label>
          <label className="block">
            {t("objective")}
            <select
              className={controlClass}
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
            </select>
          </label>
          {editorial && (
            <>
              <label className="block">
                {t("slug")}
                <input
                  className={controlClass}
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
                />
              </label>
              <label className="block">
                {t("provenance")}
                <textarea
                  className={controlClass}
                  value={plan.provenance}
                  onChange={(e) =>
                    update({ ...plan, provenance: e.target.value })
                  }
                  maxLength={4000}
                />
              </label>
              {(["az", "en"] as const).map((language) => (
                <fieldset
                  key={language}
                  className="space-y-3 rounded-md border p-5"
                >
                  <legend>{t(language)}</legend>
                  {(
                    [
                      "name",
                      "description",
                      "audience",
                      "limitations",
                      "reviewNotes",
                    ] as const
                  ).map((key) => (
                    <label key={key} className="block">
                      {t(key)}
                      <textarea
                        className={controlClass}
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
            </>
          )}
          <h2 className="text-xl font-semibold">{t("days")}</h2>
          {plan.days.map((day, di) => (
            <fieldset
              key={day.id}
              className="space-y-4 rounded-md border p-5"
              data-program-day
            >
              <legend className="px-2 font-semibold">
                {t("dayNumber", { number: di + 1 })}
              </legend>
              <label className="block">
                {t("dayName")}
                <input
                  className={controlClass}
                  required
                  maxLength={160}
                  value={day.name}
                  onChange={(e) =>
                    dayUpdate(di, { ...day, name: e.target.value })
                  }
                />
              </label>
              {editorial && (
                <label className="block">
                  {t("dayNameAz")}
                  <input
                    className={controlClass}
                    maxLength={160}
                    value={day.nameAz}
                    onChange={(e) =>
                      dayUpdate(di, { ...day, nameAz: e.target.value })
                    }
                  />
                </label>
              )}
              <div className="flex flex-wrap gap-3">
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
                  variant="outline"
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
                    className="space-y-3 border-t pt-4"
                    data-planned-exercise
                  >
                    <legend className="font-semibold">
                      {snapshot.names[locale as "az" | "en"]}
                    </legend>
                    {initial?.availability[entry.id] === false && (
                      <p>{t("unavailableExercise")}</p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      {snapshot.version
                        ? t("snapshot", { version: snapshot.version })
                        : t("snapshotOnSave")}
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {fields
                        .filter((key) => supported(key, snapshot.tracking))
                        .map((key) => (
                          <label key={key}>
                            {t(key)}
                            <input
                              className={controlClass}
                              type="number"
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
                        <label>
                          {t("loadUnit")}
                          <select
                            className={controlClass}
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
                          </select>
                        </label>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3">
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
                        variant="outline"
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
          <Button
            type="button"
            variant="outline"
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
            {t("addDay")}
          </Button>
          <div className="flex items-center gap-4">
            <Button type="submit" name="intent" value="save">
              {pending ? t("pending") : t("save")}
            </Button>
            <span role="status">{dirty ? t("unsaved") : t("savedPlan")}</span>
          </div>
        </fieldset>
      </form>
      {editorial && state.reason === "mfaRequired" && (
        <EditorialMfa context={context} />
      )}
      {!!plan.days.length && (
        <section
          className="space-y-4 rounded-md border bg-surface p-5"
          aria-label={t("exerciseSearch")}
        >
          <h2 className="text-xl font-semibold">{t("exerciseSearch")}</h2>
          <label className="block">
            {t("addToDay")}
            <select
              className={controlClass}
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
            >
              {plan.days.map((d, i) => (
                <option key={d.id} value={i}>
                  {d.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            {t("search")}
            <input
              className={controlClass}
              maxLength={100}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <label className="block">
            {t("tracking")}
            <select
              className={controlClass}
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
            </select>
          </label>
          <Button
            type="button"
            disabled={searching || pending || interactionLocked}
            onClick={() => search(1)}
          >
            {searching ? t("loading") : t("search")}
          </Button>
          {searchError && <p role="alert">{t(`errors.${searchError}`)}</p>}
          {!results.length && <p>{t("searchEmpty")}</p>}
          <ul className="space-y-3">
            {results.map((e) => (
              <li
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-3"
              >
                <span>{e.name}</span>
                <Button
                  type="button"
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
          <div className="flex gap-3">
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
