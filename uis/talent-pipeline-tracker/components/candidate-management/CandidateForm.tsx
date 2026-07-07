"use client";

import {
  type CandidateFormValues,
  type CandidateValidationErrors,
  type RequestStatus,
} from "@/types/candidates";

type CandidateFormProps = {
  title: string;
  description: string;
  submitLabel: string;
  values: CandidateFormValues;
  errors: CandidateValidationErrors;
  status: RequestStatus;
  feedbackMessage: string | null;
  onChange: (field: keyof CandidateFormValues, value: string) => void;
  onSubmit: () => Promise<void>;
  disabled?: boolean;
};

const FIELD_LABELS: Record<keyof CandidateFormValues, string> = {
  full_name: "Nombre completo",
  email: "Email",
  phone: "Teléfono",
  position: "Puesto",
  experience_years: "Años de experiencia",
};

export default function CandidateForm({
  title,
  description,
  submitLabel,
  values,
  errors,
  status,
  feedbackMessage,
  onChange,
  onSubmit,
  disabled = false,
}: CandidateFormProps) {
  const isLoading = status === "loading";

  return (
    <section className="card-surface p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mono-label mt-1 text-xs text-slate-500">{description}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm text-slate-700 sm:col-span-2">
          {FIELD_LABELS.full_name}
          <input
            value={values.full_name}
            onChange={(event) => onChange("full_name", event.target.value)}
            className="input-control"
            placeholder="Ej: Maria Gomez"
            disabled={disabled || isLoading}
          />
          {errors.full_name && <span className="text-xs font-medium text-rose-700">{errors.full_name}</span>}
        </label>

        <label className="flex flex-col gap-1 text-sm text-slate-700">
          {FIELD_LABELS.email}
          <input
            value={values.email}
            onChange={(event) => onChange("email", event.target.value)}
            className="input-control"
            placeholder="maria@email.com"
            disabled={disabled || isLoading}
          />
          {errors.email && <span className="text-xs font-medium text-rose-700">{errors.email}</span>}
        </label>

        <label className="flex flex-col gap-1 text-sm text-slate-700">
          {FIELD_LABELS.phone}
          <input
            value={values.phone}
            onChange={(event) => onChange("phone", event.target.value)}
            className="input-control"
            placeholder="099123456"
            disabled={disabled || isLoading}
          />
          {errors.phone && <span className="text-xs font-medium text-rose-700">{errors.phone}</span>}
        </label>

        <label className="flex flex-col gap-1 text-sm text-slate-700">
          {FIELD_LABELS.position}
          <input
            value={values.position}
            onChange={(event) => onChange("position", event.target.value)}
            className="input-control"
            placeholder="Frontend Developer"
            disabled={disabled || isLoading}
          />
          {errors.position && <span className="text-xs font-medium text-rose-700">{errors.position}</span>}
        </label>

        <label className="flex flex-col gap-1 text-sm text-slate-700">
          {FIELD_LABELS.experience_years}
          <input
            type="number"
            min="0"
            step="0.5"
            value={values.experience_years}
            onChange={(event) => onChange("experience_years", event.target.value)}
            className="input-control"
            placeholder="2"
            disabled={disabled || isLoading}
          />
          {errors.experience_years && (
            <span className="text-xs font-medium text-rose-700">{errors.experience_years}</span>
          )}
        </label>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => void onSubmit()}
          disabled={disabled || isLoading}
          className="btn-primary w-fit"
        >
          {isLoading ? "Guardando..." : submitLabel}
        </button>
      </div>

      {status === "success" && feedbackMessage && (
        <p className="mt-3 text-sm font-medium text-emerald-700">{feedbackMessage}</p>
      )}

      {status === "error" && feedbackMessage && (
        <p className="mt-3 text-sm font-medium text-rose-700">{feedbackMessage}</p>
      )}
    </section>
  );
}
