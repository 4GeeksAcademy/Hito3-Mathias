"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import CandidateForm from "@/components/candidate-management/CandidateForm";
import {
  createCandidate,
  listCandidates,
  updateCandidate,
} from "@/services/candidates";
import {
  type CandidateFormValues,
  type CandidateRecord,
  type CandidateValidationErrors,
  type RequestStatus,
} from "@/types/candidates";

const EMPTY_FORM: CandidateFormValues = {
  full_name: "",
  email: "",
  phone: "",
  position: "",
  experience_years: "",
};

function mapRecordToForm(record: CandidateRecord): CandidateFormValues {
  return {
    full_name: record.full_name,
    email: record.email,
    phone: record.phone,
    position: record.position,
    experience_years: String(record.experience_years),
  };
}

function prettyLabel(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function sortCandidates(data: CandidateRecord[]) {
  return [...data].sort((a, b) => {
    const statusCompare = a.status.localeCompare(b.status, "es", {
      sensitivity: "base",
    });
    if (statusCompare !== 0) return statusCompare;

    const stageCompare = a.stage.localeCompare(b.stage, "es", {
      sensitivity: "base",
    });
    if (stageCompare !== 0) return stageCompare;

    return a.full_name.localeCompare(b.full_name, "es", {
      sensitivity: "base",
    });
  });
}

function validateForm(values: CandidateFormValues) {
  const errors: CandidateValidationErrors = {};
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!values.full_name.trim()) {
    errors.full_name = "El nombre es obligatorio.";
  }

  if (!values.email.trim()) {
    errors.email = "El email es obligatorio.";
  } else if (!emailRegex.test(values.email.trim())) {
    errors.email = "El email no tiene un formato válido.";
  }

  if (!values.phone.trim()) {
    errors.phone = "El telefono es obligatorio.";
  }

  if (!values.position.trim()) {
    errors.position = "El puesto es obligatorio.";
  }

  if (!values.experience_years.trim()) {
    errors.experience_years = "La experiencia es obligatoria.";
  } else {
    const years = Number(values.experience_years);
    if (Number.isNaN(years) || years < 0) {
      errors.experience_years = "Debe ser un numero mayor o igual a 0.";
    }
  }

  return errors;
}

export default function GestionCandidatosPage() {
  const [records, setRecords] = useState<CandidateRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [stageFilter, setStageFilter] = useState("all");

  const [loadStatus, setLoadStatus] = useState<RequestStatus>("loading");
  const [loadMessage, setLoadMessage] = useState<string | null>(null);

  const [createValues, setCreateValues] = useState<CandidateFormValues>(EMPTY_FORM);
  const [createErrors, setCreateErrors] = useState<CandidateValidationErrors>({});
  const [createStatus, setCreateStatus] = useState<RequestStatus>("idle");
  const [createMessage, setCreateMessage] = useState<string | null>(null);

  const [editValues, setEditValues] = useState<CandidateFormValues>(EMPTY_FORM);
  const [editErrors, setEditErrors] = useState<CandidateValidationErrors>({});
  const [editStatus, setEditStatus] = useState<RequestStatus>("idle");
  const [editMessage, setEditMessage] = useState<string | null>(null);

  const selectedRecord = useMemo(() => {
    if (!selectedId) {
      return null;
    }

    return records.find((record) => record.id === selectedId) || null;
  }, [records, selectedId]);

  const sortedRecords = useMemo(() => {
    return sortCandidates(records);
  }, [records]);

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

  const filteredSortedRecords = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return sortedRecords.filter((record) => {
      const matchesStatus =
        statusFilter === "all" || record.status === statusFilter;
      const matchesStage = stageFilter === "all" || record.stage === stageFilter;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        record.full_name.toLowerCase().includes(normalizedQuery) ||
        record.email.toLowerCase().includes(normalizedQuery);

      return matchesStatus && matchesStage && matchesQuery;
    });
  }, [query, sortedRecords, stageFilter, statusFilter]);

  useEffect(() => {
    let isMounted = true;

    async function loadInitialRecords() {
      try {
        const data = await listCandidates();

        if (!isMounted) {
          return;
        }

        setRecords(data);
        setLoadStatus("success");
        setLoadMessage("Candidaturas cargadas correctamente.");

        if (data.length > 0) {
          const firstCandidate = sortCandidates(data)[0];
          setSelectedId(firstCandidate.id);
          setEditValues(mapRecordToForm(firstCandidate));
        }
      } catch (err) {
        if (!isMounted) {
          return;
        }

        setLoadStatus("error");
        setLoadMessage(err instanceof Error ? err.message : "No se pudieron cargar los datos.");
      }
    }

    void loadInitialRecords();

    return () => {
      isMounted = false;
    };
  }, []);

  function selectCandidate(record: CandidateRecord) {
    setSelectedId(record.id);
    setEditValues(mapRecordToForm(record));
    setEditErrors({});
    setEditStatus("idle");
    setEditMessage(null);
  }

  function updateCreateField(field: keyof CandidateFormValues, value: string) {
    setCreateValues((current) => ({ ...current, [field]: value }));
    setCreateErrors((current) => ({ ...current, [field]: undefined }));
  }

  function updateEditField(field: keyof CandidateFormValues, value: string) {
    setEditValues((current) => ({ ...current, [field]: value }));
    setEditErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleCreateCandidate() {
    const validation = validateForm(createValues);

    if (Object.keys(validation).length > 0) {
      setCreateErrors(validation);
      setCreateStatus("error");
      setCreateMessage("Revisa los campos requeridos antes de enviar.");
      return;
    }

    setCreateStatus("loading");
    setCreateMessage(null);

    try {
      const created = await createCandidate(createValues);

      setRecords((current) => [created, ...current]);
      setSelectedId(created.id);
      setEditValues(mapRecordToForm(created));

      setCreateValues(EMPTY_FORM);
      setCreateErrors({});
      setCreateStatus("success");
      setCreateMessage("Candidatura registrada con éxito.");
    } catch (err) {
      setCreateStatus("error");
      setCreateMessage(err instanceof Error ? err.message : "No se pudo crear la candidatura.");
    }
  }

  async function handleUpdateCandidate() {
    if (!selectedId) {
      setEditStatus("error");
      setEditMessage("Selecciona una candidatura para editar.");
      return;
    }

    const validation = validateForm(editValues);

    if (Object.keys(validation).length > 0) {
      setEditErrors(validation);
      setEditStatus("error");
      setEditMessage("Revisa los campos requeridos antes de enviar.");
      return;
    }

    setEditStatus("loading");
    setEditMessage(null);

    try {
      const updated = await updateCandidate(selectedId, editValues);

      setRecords((current) =>
        current.map((record) => (record.id === updated.id ? updated : record)),
      );
      setEditValues(mapRecordToForm(updated));
      setEditErrors({});
      setEditStatus("success");
      setEditMessage("Candidatura actualizada con éxito.");
    } catch (err) {
      setEditStatus("error");
      setEditMessage(err instanceof Error ? err.message : "No se pudo actualizar la candidatura.");
    }
  }

  async function reloadCandidates() {
    setLoadStatus("loading");
    setLoadMessage(null);

    try {
      const data = await listCandidates();
      setRecords(data);
      setLoadStatus("success");
      setLoadMessage("Listado actualizado.");

      if (selectedId) {
        const stillExists = data.find((record) => record.id === selectedId);
        if (stillExists) {
          setEditValues(mapRecordToForm(stillExists));
          return;
        }
      }

      if (data.length > 0) {
        const firstCandidate = sortCandidates(data)[0];
        setSelectedId(firstCandidate.id);
        setEditValues(mapRecordToForm(firstCandidate));
      } else {
        setSelectedId(null);
        setEditValues(EMPTY_FORM);
      }
    } catch (err) {
      setLoadStatus("error");
      setLoadMessage(err instanceof Error ? err.message : "No se pudo actualizar el listado.");
    }
  }

  return (
    <div className="app-shell">
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <header className="card-surface p-6 backdrop-blur">
          <div className="flex justify-end">
            <Link
              href="/"
              className="btn-secondary"
            >
              Ir al listado principal
            </Link>
          </div>

          <p className="section-title">
            Candidate Management
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Gestión de candidaturas
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Registro y edición de candidaturas con validación y feedback de cada envío.
          </p>
        </header>

        <section className="grid items-start gap-6 lg:grid-cols-2">

          <CandidateForm
            title="Registrar candidatura"
            description="POST /records"
            submitLabel="Crear candidatura"
            values={createValues}
            errors={createErrors}
            status={createStatus}
            feedbackMessage={createMessage}
            onChange={updateCreateField}
            onSubmit={handleCreateCandidate}
          />

          <CandidateForm
            title="Editar candidatura"
            description={selectedRecord ? `PUT /records/${selectedRecord.full_name}` : "Selecciona una candidatura"}
            submitLabel="Guardar cambios"
            values={editValues}
            errors={editErrors}
            status={editStatus}
            feedbackMessage={editMessage}
            onChange={updateEditField}
            onSubmit={handleUpdateCandidate}
            disabled={!selectedRecord}
          />
        </section>

        <section className="card-surface">
          <div className="border-b border-slate-200 px-4 py-3 sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900">Candidaturas</h2>
              <button
                type="button"
                onClick={() => void reloadCandidates()}
                disabled={loadStatus === "loading"}
                className="btn-secondary px-3 py-1.5 text-xs"
              >
                {loadStatus === "loading" ? "Actualizando..." : "Actualizar listado"}
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              Haga clic en seleccionar para editar ese candidato.
            </p>
          </div>

          <div className="px-4 py-4 sm:px-6">
            <div className="mb-4 grid gap-3 md:grid-cols-3">
              <label className="flex flex-col gap-1 text-sm text-slate-700">
                Buscar
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Nombre o email"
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

            {loadStatus === "loading" && (
              <p className="text-sm text-slate-600">Cargando candidaturas...</p>
            )}

            {loadStatus === "error" && loadMessage && (
              <p className="text-sm font-medium text-rose-700">{loadMessage}</p>
            )}

            {loadStatus === "success" && loadMessage && (
              <p className="mb-3 text-sm font-medium text-emerald-700">{loadMessage}</p>
            )}

            {loadStatus !== "loading" && filteredSortedRecords.length === 0 && (
              <p className="text-sm text-slate-600">No hay candidaturas para mostrar.</p>
            )}

            {filteredSortedRecords.length > 0 && (
              <div className="overflow-x-auto">
                <p className="mb-2 text-sm text-slate-600">
                  {filteredSortedRecords.length} candidaturas visibles
                </p>
                <table className="w-full min-w-[760px] border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-500">
                      <th className="px-2 py-2">Estado</th>
                      <th className="px-2 py-2">Etapa</th>
                      <th className="px-2 py-2">Nombre</th>
                      <th className="px-2 py-2">Email</th>
                      <th className="px-2 py-2">Puesto</th>
                      <th className="px-2 py-2 text-right">Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSortedRecords.map((record) => {
                      const isSelected = record.id === selectedId;

                      return (
                        <tr
                          key={record.id}
                          className={`border-b border-slate-100 text-sm ${
                            isSelected
                              ? "selected-emphasis bg-blue-100"
                              : "hover:bg-slate-50"
                          }`}
                        >
                          <td className="px-2 py-2 font-medium text-slate-800">
                            {prettyLabel(record.status)}
                          </td>
                          <td className="px-2 py-2 text-slate-700">{prettyLabel(record.stage)}</td>
                          <td className="px-2 py-2 font-semibold text-slate-900">{record.full_name}</td>
                          <td className="px-2 py-2 text-slate-700">{record.email}</td>
                          <td className="px-2 py-2 text-slate-700">{record.position}</td>
                          <td className="px-2 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => selectCandidate(record)}
                              className="btn-secondary px-2.5 py-1 text-xs"
                            >
                              {isSelected ? "Seleccionada" : "Seleccionar"}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
