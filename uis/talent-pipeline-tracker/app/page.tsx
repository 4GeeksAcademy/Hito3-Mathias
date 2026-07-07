"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type CandidateRecord = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  position: string;
  linkedin_url: string | null;
  cv_url: string | null;
  status: string;
  stage: string;
  experience_years: number;
  notes_count: number;
  applied_at: string;
  updated_at: string;
};

type RecordsResponse = {
  total: number;
  page: number;
  limit: number;
  data: CandidateRecord[];
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "https://playground.4geeks.com/tracker/api/v1";

const STATUS_STYLES: Record<string, string> = {
  hired: "bg-blue-100 text-blue-800",
  in_progress: "bg-slate-200 text-slate-700",
  discarded: "bg-slate-900 text-slate-100",
};

function prettyLabel(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function Home() {
  const [records, setRecords] = useState<CandidateRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchRecords() {
      try {
        setLoading(true);
        setError(null);

        const response = await fetch(`${API_BASE}/records?limit=200`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("No se pudo obtener la lista de candidaturas.");
        }

        const payload: RecordsResponse = await response.json();
        setRecords(payload.data || []);
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        setLoading(false);
      }
    }

    fetchRecords();

    return () => {
      controller.abort();
    };
  }, []);

  const statuses = useMemo(() => {
    return [
      "all",
      ...Array.from(new Set(records.map((record) => record.status))).sort(),
    ];
  }, [records]);

  const stages = useMemo(() => {
    return [
      "all",
      ...Array.from(new Set(records.map((record) => record.stage))).sort(),
    ];
  }, [records]);

  const filteredRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return records.filter((record) => {
      const matchesStatus =
        statusFilter === "all" || record.status === statusFilter;
      const matchesStage = stageFilter === "all" || record.stage === stageFilter;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        record.full_name.toLowerCase().includes(normalizedQuery) ||
        record.position.toLowerCase().includes(normalizedQuery) ||
        record.email.toLowerCase().includes(normalizedQuery);

      return matchesStatus && matchesStage && matchesQuery;
    });
  }, [records, query, statusFilter, stageFilter]);

  const summary = useMemo(() => {
    return records.reduce(
      (acc, record) => {
        if (record.status === "hired") acc.hired += 1;
        if (record.status === "in_progress") acc.inProgress += 1;
        if (record.status === "discarded") acc.discarded += 1;
        return acc;
      },
      { hired: 0, inProgress: 0, discarded: 0 },
    );
  }, [records]);

  return (
    <div className="app-shell">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <header className="card-surface p-6 backdrop-blur">
          <p className="section-title">
            People & Talent
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Pipeline de Candidaturas
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Vista general del proceso de selección con filtros por estado y
            etapa.
          </p>
          <Link
            href="/gestion-candidatos"
            className="btn-secondary mt-4"
          >
            Gestión candidaturas
          </Link>
        </header>

        <section className="grid gap-4 md:grid-cols-4">
          <article className="card-surface p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500">Total</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900">{records.length}</p>
          </article>
          <article className="card-surface border-blue-200 bg-blue-50 p-4">
            <p className="text-xs uppercase tracking-wide text-blue-700">Hired</p>
            <p className="mt-2 text-2xl font-semibold text-blue-900">{summary.hired}</p>
          </article>
          <article className="card-surface border-slate-300 bg-slate-100 p-4">
            <p className="text-xs uppercase tracking-wide text-slate-600">In Progress</p>
            <p className="mt-2 text-2xl font-semibold text-slate-800">{summary.inProgress}</p>
          </article>
          <article className="rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-sm">
            <p className="text-xs uppercase tracking-wide text-slate-300">Discarded</p>
            <p className="mt-2 text-2xl font-semibold text-slate-100">{summary.discarded}</p>
          </article>
        </section>

        <section className="card-surface p-4 sm:p-6">
          <div className="grid gap-3 md:grid-cols-3">
            <label className="flex flex-col gap-1 text-sm text-slate-700">
              Buscar
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nombre, email o posición"
                className="input-control"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm text-slate-700">
              Estado
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="input-control"
              >
                {statuses.map((status) => (
                  <option key={status} value={status}>
                    {status === "all" ? "Todos" : prettyLabel(status)}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-sm text-slate-700">
              Etapa
              <select
                value={stageFilter}
                onChange={(event) => setStageFilter(event.target.value)}
                className="input-control"
              >
                {stages.map((stage) => (
                  <option key={stage} value={stage}>
                    {stage === "all" ? "Todas" : prettyLabel(stage)}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="card-surface">
          <div className="border-b border-slate-200 px-4 py-3 sm:px-6">
            <h2 className="text-lg font-semibold text-slate-900">Listado General</h2>
            <p className="text-sm text-slate-600">
              {filteredRecords.length} candidaturas visibles
            </p>
          </div>

          {loading && (
            <div className="px-4 py-8 text-sm text-slate-600 sm:px-6">
              Cargando candidaturas...
            </div>
          )}

          {!loading && error && (
            <div className="px-4 py-8 text-sm font-medium text-rose-700 sm:px-6">
              {error}
            </div>
          )}

          {!loading && !error && filteredRecords.length === 0 && (
            <div className="px-4 py-8 text-sm text-slate-600 sm:px-6">
              No hay resultados con los filtros actuales.
            </div>
          )}

          {!loading && !error && filteredRecords.length > 0 && (
            <ul className="divide-y divide-slate-200">
              {filteredRecords.map((record) => (
                <li
                  key={record.id}
                  className="grid gap-3 px-4 py-4 hover:bg-blue-50/60 hover:[&_p]:text-slate-900 sm:grid-cols-[2.2fr_1fr_1fr_1.2fr] sm:items-center sm:px-6"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{record.full_name}</p>
                    <p className="text-sm text-slate-600">{record.email}</p>
                    <p className="text-sm text-slate-500">{record.position}</p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">Etapa</p>
                    <p className="text-sm font-medium text-slate-800">{prettyLabel(record.stage)}</p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-500">Experiencia</p>
                    <p className="text-sm font-medium text-slate-800">
                      {record.experience_years} años
                    </p>
                  </div>

                  <div className="sm:text-right">
                    <span
                      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                        STATUS_STYLES[record.status] || "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {prettyLabel(record.status)}
                    </span>
                    <p className="mt-1 text-xs text-slate-500">
                      Notas: {record.notes_count}
                    </p>
                    <Link
                      href={`/candidates/${record.id}`}
                      className="btn-secondary mt-3 px-3 py-1.5 text-xs"
                    >
                      Más
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
