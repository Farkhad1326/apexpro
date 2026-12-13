"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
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

function Feedback({ state }: { state: FormState }) {
  const t = useTranslations("Profile");
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.error) ref.current?.focus();
  }, [state]);
  return state.error ? (
    <Alert variant="destructive" role="alert" tabIndex={-1} ref={ref}>
      <p>{t(`errors.${state.error}`)}</p>
      {state.fields
        ?.filter((key) => key in fieldNames)
        .map((key) => (
          <a
            key={key}
            href={`#${key}`}
            className="mt-1.5 block font-medium text-foreground underline underline-offset-4 hover:text-primary"
          >
            {t(fieldNames[key]!)}: {t("invalid")}
          </a>
        ))}
    </Alert>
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
    <div className="space-y-1.5">
      <Label htmlFor={name}>{t(fieldNames[name]!)}</Label>
      {children}
      {state.fields?.includes(name) && (
        <p id={`${name}-error`} className="text-sm text-destructive-text">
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
      className="mt-6 space-y-6"
    >
      <Feedback state={state} />

      <Card>
        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="objective" state={state}>
              <Select
                {...attrs("objective")}
                defaultValue={input.objective ?? ""}
              >
                <option value="">{t("optional")}</option>
                {objectives.map((value) => (
                  <option key={value} value={value}>
                    {t(`objectives.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field name="experience" state={state}>
              <Select
                {...attrs("experience")}
                defaultValue={input.experience ?? ""}
              >
                <option value="">{t("optional")}</option>
                {experiences.map((value) => (
                  <option key={value} value={value}>
                    {t(`experiences.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field name="weeklyFrequency" state={state}>
              <Input
                {...attrs("weeklyFrequency")}
                type="number"
                min="1"
                max="7"
                defaultValue={input.weeklyFrequency ?? ""}
                className="font-mono tabular-nums"
              />
            </Field>

            <Field name="sessionMinutes" state={state}>
              <Input
                {...attrs("sessionMinutes")}
                type="number"
                min="10"
                max="240"
                defaultValue={input.sessionMinutes ?? ""}
                className="font-mono tabular-nums"
              />
            </Field>

            <Field name="environment" state={state}>
              <Select
                {...attrs("environment")}
                defaultValue={input.environment ?? ""}
              >
                <option value="">{t("optional")}</option>
                {environments.map((value) => (
                  <option key={value} value={value}>
                    {t(`environments.${value}`)}
                  </option>
                ))}
              </Select>
            </Field>

            <Field name="units" state={state}>
              <Select {...attrs("units")} defaultValue={input.units}>
                <option value="metric">{t("metric")}</option>
                <option value="imperial">{t("imperial")}</option>
              </Select>
            </Field>
          </div>

          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("semantics")}
          </p>
        </CardContent>
      </Card>

      <fieldset
        id="equipment"
        tabIndex={-1}
        className="rounded-xl border border-border bg-surface p-6"
      >
        <legend className="font-display px-2 text-base font-semibold text-foreground">
          {t("equipment")}
        </legend>
        <p className="mb-5 text-sm leading-relaxed text-muted-foreground">
          {t("equipmentHelp")}
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {equipment.map((item) => (
            <label
              key={item.code}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface-raised/60 px-3.5 py-2.5 text-sm font-medium text-foreground transition-colors duration-(--motion-fast) hover:border-border-strong"
            >
              <input
                type="checkbox"
                name="equipment"
                value={item.code}
                defaultChecked={input.equipment.includes(item.code)}
                className="size-4 cursor-pointer accent-primary"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Button type="submit" variant="primary" size="lg" disabled={pending}>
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
      className="mt-6 max-w-2xl space-y-6"
    >
      <Feedback state={state} />

      <Card>
        <CardContent className="space-y-5 pt-6">
          {record && (
            <p className="rounded-lg border border-border bg-surface-raised/60 p-3.5 text-sm leading-relaxed text-muted-foreground">
              {t("correctionHelp")}
            </p>
          )}

          <Field name="type" state={state}>
            <Select
              {...attrs("type")}
              value={type}
              onChange={(event) =>
                setType(event.target.value as MeasurementType)
              }
            >
              {measurementTypes.map((value) => (
                <option key={value} value={value}>
                  {t(`types.${value}`)}
                </option>
              ))}
            </Select>
          </Field>

          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="value" state={state}>
              <Input
                {...attrs("value")}
                type="number"
                min="0.000001"
                step="0.000001"
                required
                defaultValue={record?.value}
                className="font-mono text-base tabular-nums"
              />
            </Field>
            <Field name="unit" state={state}>
              <Select
                {...attrs("unit")}
                key={type}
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
              </Select>
            </Field>
          </div>

          <Field name="observedAt" state={state}>
            <Input
              {...attrs("observedAt")}
              type="datetime-local"
              step="0.001"
              required
              defaultValue={record?.observedAt.slice(0, -1)}
              className="font-mono tabular-nums"
            />
          </Field>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t("timeHelp")}
          </p>

          <Field name="method" state={state}>
            <Select
              {...attrs("method")}
              key={type}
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
            </Select>
          </Field>

          <div className="space-y-1.5 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
            <p>{t("measurementHelp")}</p>
            <p className="font-mono tabular-nums">
              {t("inputRange", {
                min: bounds[type][0],
                max: bounds[type][1],
                unit: canonicalUnit(type),
              })}
            </p>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            name="intent"
            value="save"
            disabled={pending}
          >
            {pending ? t("pending") : record ? t("saveCorrection") : t("add")}
          </Button>
        </CardContent>
      </Card>

      {record && (
        <fieldset className="space-y-4 rounded-xl border border-destructive/35 bg-surface p-6">
          <legend className="font-display px-2 text-base font-semibold text-destructive-text">
            {t("deleteTitle")}
          </legend>
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("deleteHelp")}
          </p>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface-raised/60 px-3.5 py-2.5 text-sm font-medium text-foreground">
            <input
              {...attrs("confirm")}
              type="checkbox"
              className="size-4 cursor-pointer accent-destructive"
            />
            <span>{t("confirm")}</span>
          </label>
          <Button
            type="submit"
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
