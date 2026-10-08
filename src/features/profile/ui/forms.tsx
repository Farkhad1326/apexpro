"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  emptyProfile,
  objectives,
  experiences,
  environments,
  measurementTypes,
  methods,
  canonicalUnit,
  bounds,
  type Profile,
  type Observation,
  type MeasurementType,
} from "@/features/profile/domain/contracts";
import type { FormState } from "@/features/profile/domain/form-state";
import {
  submitObservation,
  submitProfile,
} from "@/features/profile/server/actions";

const control =
  "min-h-11 w-full rounded-md border border-border-strong bg-background px-3 py-2";
function Feedback({ state }: { state: FormState }) {
  const t = useTranslations("Profile");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.error) ref.current?.focus();
  }, [state]);
  return state.error ? (
    <div
      role="alert"
      tabIndex={-1}
      ref={ref}
      className="rounded-md border border-destructive p-4"
    >
      <p>{t(`errors.${state.error}`)}</p>
      {state.fields
        ?.filter((key) => key in fieldNames)
        .map((key) => (
          <a key={key} href={`#${key}`} className="mt-2 block underline">
            {t(fieldNames[key]!)}: {t("invalid")}
          </a>
        ))}
    </div>
  ) : null;
}
const fieldNames: Record<
  string,
  | "objective"
  | "experience"
  | "weeklyFrequency"
  | "sessionMinutes"
  | "environment"
  | "units"
  | "equipment"
  | "type"
  | "value"
  | "unit"
  | "observedAt"
  | "method"
  | "confirm"
> = {
  objective: "objective",
  experience: "experience",
  weeklyFrequency: "weeklyFrequency",
  sessionMinutes: "sessionMinutes",
  environment: "environment",
  units: "units",
  equipment: "equipment",
  type: "type",
  value: "value",
  unit: "unit",
  observedAt: "observedAt",
  method: "method",
  confirm: "confirm",
};
function Field({
  name,
  state,
  children,
}: {
  name: keyof typeof fieldNames;
  state: FormState;
  children: React.ReactNode;
}) {
  const t = useTranslations("Profile");
  return (
    <div>
      <label htmlFor={name} className="mb-2 block font-semibold">
        {t(fieldNames[name]!)}
      </label>
      {children}
      {state.fields?.includes(name) && (
        <p id={`${name}-error`} className="mt-2 text-destructive">
          {t("invalid")}
        </p>
      )}
    </div>
  );
}
export function ProfileForm({
  locale,
  context,
  profile,
  equipment,
}: {
  locale: string;
  context: string;
  profile: Profile | null;
  equipment: { code: string; label: string }[];
}) {
  const t = useTranslations("Profile");
  const [state, action, pending] = useActionState(
    submitProfile.bind(null, locale, context, profile?.version ?? 0),
    {},
  );
  const input = profile ?? emptyProfile;
  const attrs = (name: string) => ({
    id: name,
    name,
    "aria-invalid": state.fields?.includes(name) || undefined,
    "aria-describedby": state.fields?.includes(name)
      ? `${name}-error`
      : undefined,
  });
  return (
    <form
      action={action}
      onReset={(event) => event.preventDefault()}
      className="mt-8 space-y-7"
    >
      <Feedback state={state} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="objective" state={state}>
          <select
            {...attrs("objective")}
            className={control}
            defaultValue={input.objective ?? ""}
          >
            <option value="">{t("optional")}</option>
            {objectives.map((value) => (
              <option key={value} value={value}>
                {t(`objectives.${value}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field name="experience" state={state}>
          <select
            {...attrs("experience")}
            className={control}
            defaultValue={input.experience ?? ""}
          >
            <option value="">{t("optional")}</option>
            {experiences.map((value) => (
              <option key={value} value={value}>
                {t(`experiences.${value}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field name="weeklyFrequency" state={state}>
          <input
            {...attrs("weeklyFrequency")}
            className={control}
            type="number"
            min="1"
            max="7"
            defaultValue={input.weeklyFrequency ?? ""}
          />
        </Field>
        <Field name="sessionMinutes" state={state}>
          <input
            {...attrs("sessionMinutes")}
            className={control}
            type="number"
            min="10"
            max="240"
            defaultValue={input.sessionMinutes ?? ""}
          />
        </Field>
        <Field name="environment" state={state}>
          <select
            {...attrs("environment")}
            className={control}
            defaultValue={input.environment ?? ""}
          >
            <option value="">{t("optional")}</option>
            {environments.map((value) => (
              <option key={value} value={value}>
                {t(`environments.${value}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field name="units" state={state}>
          <select
            {...attrs("units")}
            className={control}
            defaultValue={input.units}
          >
            <option value="metric">{t("metric")}</option>
            <option value="imperial">{t("imperial")}</option>
          </select>
        </Field>
      </div>
      <p className="text-muted-foreground">{t("semantics")}</p>
      <fieldset id="equipment" tabIndex={-1} className="rounded-lg border p-5">
        <legend className="px-2 font-semibold">{t("equipment")}</legend>
        <p className="mb-4 text-muted-foreground">{t("equipmentHelp")}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {equipment.map((item) => (
            <label key={item.code} className="flex min-h-11 items-center gap-3">
              <input
                type="checkbox"
                name="equipment"
                value={item.code}
                defaultChecked={input.equipment.includes(item.code)}
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>
      <Button type="submit" className="min-h-11" disabled={pending}>
        {pending ? t("pending") : t("saveProfile")}
      </Button>
    </form>
  );
}
export function MeasurementForm({
  locale,
  context,
  record,
}: {
  locale: string;
  context: string;
  record?: Observation;
}) {
  const t = useTranslations("Profile");
  const [state, action, pending] = useActionState(
    submitObservation.bind(
      null,
      locale,
      context,
      record ? { id: record.id, version: record.version } : null,
    ),
    {},
  );
  const [type, setType] = useState<MeasurementType>(record?.type ?? "weight");
  const attrs = (name: string) => ({
    id: name,
    name,
    "aria-invalid": state.fields?.includes(name) || undefined,
    "aria-describedby": state.fields?.includes(name)
      ? `${name}-error`
      : undefined,
  });
  return (
    <form
      action={action}
      onReset={(event) => event.preventDefault()}
      className="mt-8 max-w-2xl space-y-6"
    >
      <Feedback state={state} />
      {record && <p>{t("correctionHelp")}</p>}
      <Field name="type" state={state}>
        <select
          {...attrs("type")}
          className={control}
          value={type}
          onChange={(event) => setType(event.target.value as MeasurementType)}
        >
          {measurementTypes.map((value) => (
            <option key={value} value={value}>
              {t(`types.${value}`)}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field name="value" state={state}>
          <input
            {...attrs("value")}
            className={control}
            type="number"
            min="0.000001"
            step="0.000001"
            required
            defaultValue={record?.value}
          />
        </Field>
        <Field name="unit" state={state}>
          <select
            {...attrs("unit")}
            key={type}
            className={control}
            defaultValue={canonicalUnit(type)}
          >
            {(type === "weight"
              ? ["kg", "lb"]
              : type === "body_fat"
                ? ["%"]
                : ["cm", "in"]
            ).map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field name="observedAt" state={state}>
        <input
          {...attrs("observedAt")}
          type="datetime-local"
          step="0.001"
          className={control}
          required
          defaultValue={record?.observedAt.slice(0, -1)}
        />
      </Field>
      <p className="text-muted-foreground">{t("timeHelp")}</p>
      <Field name="method" state={state}>
        <select
          {...attrs("method")}
          key={type}
          className={control}
          defaultValue={
            type === "body_fat"
              ? (record?.method ?? "unspecified")
              : "unspecified"
          }
        >
          {(type === "body_fat" ? methods : (["unspecified"] as const)).map(
            (method) => (
              <option key={method} value={method}>
                {t(`methods.${method}`)}
              </option>
            ),
          )}
        </select>
      </Field>
      <p className="text-muted-foreground">{t("measurementHelp")}</p>
      <p className="text-sm text-muted-foreground">
        {t("inputRange", {
          min: bounds[type][0],
          max: bounds[type][1],
          unit: canonicalUnit(type),
        })}
      </p>
      <Button
        type="submit"
        className="min-h-11"
        name="intent"
        value="save"
        disabled={pending}
      >
        {pending ? t("pending") : record ? t("saveCorrection") : t("add")}
      </Button>
      {record && (
        <fieldset className="space-y-4 border-t pt-6">
          <legend className="pt-6 font-semibold">{t("deleteTitle")}</legend>
          <p>{t("deleteHelp")}</p>
          <label className="flex min-h-11 items-center gap-3">
            <input {...attrs("confirm")} type="checkbox" />
            {t("confirm")}
          </label>
          <Button
            type="submit"
            className="min-h-11"
            variant="destructive"
            name="intent"
            value="delete"
            disabled={pending}
            formNoValidate
          >
            {t("delete")}
          </Button>
        </fieldset>
      )}
    </form>
  );
}
