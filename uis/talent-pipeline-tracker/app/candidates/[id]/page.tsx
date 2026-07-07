"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type CandidateDetail = {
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

type CandidateNote = {
  id: string;
  record_id: string;
  content: string;
  created_at: string;
};

type NotesResponse = {
  data: CandidateNote[];
};

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "https://playground.4geeks.com/tracker/api/v1";

const FALLBACK_STATUS_OPTIONS = [
  "received",
  "in_progress",
  "hired",
  "discarded",
];

const FALLBACK_STAGE_OPTIONS = [
  "applied",
  "screening_call",
  "technical_interview",
  "personal_interview",
  "offer",
  "hired",
  "rejected",
];

function prettyLabel(value: string) {
  return value
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDate(dateValue: string) {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Sin fecha";
  }

  return new Intl.DateTimeFormat("es-UY", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function CandidateDetailPage() {
  const params = useParams<{ id: string }>();
  const candidateId = Array.isArray(params.id) ? params.id[0] : params.id;

  const [record, setRecord] = useState<CandidateDetail | null>(null);
  const [notes, setNotes] = useState<CandidateNote[]>([]);
  const [loadingRecord, setLoadingRecord] = useState(true);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [errorRecord, setErrorRecord] = useState<string | null>(null);
  const [errorNotes, setErrorNotes] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [updatingStage, setUpdatingStage] = useState(false);
  const [creatingNote, setCreatingNote] = useState(false);
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [newNote, setNewNote] = useState("");

  useEffect(() => {
    if (!candidateId) {
      return;
    }

    const controller = new AbortController();
    const signal = controller.signal;

    fetch(`${API_BASE}/records/${candidateId}`, { signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("No se pudo cargar el detalle de la candidatura.");
        }

        const payload: CandidateDetail = await response.json();
        setRecord(payload);
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name !== "AbortError") {
          setErrorRecord(err.message);
        }
      })
      .finally(() => {
        setLoadingRecord(false);
      });

    fetch(`${API_BASE}/records/${candidateId}/notes`, { signal })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("No se pudieron obtener las notas.");
        }

        const payload: NotesResponse = await response.json();
        setNotes(payload.data || []);
      })
      .catch((err: unknown) => {
        if (err instanceof Error && err.name !== "AbortError") {
          setErrorNotes(err.message);
        }
      })
      .finally(() => {
        setLoadingNotes(false);
      });

    return () => {
      controller.abort();
    };
  }, [candidateId]);

  const statusOptions = useMemo(() => {
    if (!record) return FALLBACK_STATUS_OPTIONS;

    return Array.from(new Set([...FALLBACK_STATUS_OPTIONS, record.status]));
  }, [record]);

  const stageOptions = useMemo(() => {
    if (!record) return FALLBACK_STAGE_OPTIONS;

    return Array.from(new Set([...FALLBACK_STAGE_OPTIONS, record.stage]));
  }, [record]);

  async function updateRecordField(field: "status" | "stage", value: string) {
    if (!candidateId || !record) return;

    setActionError(null);

    if (field === "status") {
      setUpdatingStatus(true);
    } else {
      setUpdatingStage(true);
    }

    try {
      const response = await fetch(`${API_BASE}/records/${candidateId}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ [field]: value }),
      });

      if (!response.ok) {
        throw new Error(`No se pudo actualizar ${field === "status" ? "el estado" : "la etapa"}.`);
      }

      const updated: CandidateDetail = await response.json();
      setRecord(updated);
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      }
    } finally {
      if (field === "status") {
        setUpdatingStatus(false);
      } else {
        setUpdatingStage(false);
      }
    }
  }

  async function createNote() {
    const content = newNote.trim();

    if (!candidateId || content.length === 0) {
      return;
    }

    setCreatingNote(true);
    setActionError(null);

    try {
      const response = await fetch(`${API_BASE}/records/${candidateId}/notes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        throw new Error("No se pudo crear la nota.");
      }

      const created: CandidateNote = await response.json();
      setNotes((current) => [created, ...current]);
      setRecord((current) =>
        current
          ? {
              ...current,
              notes_count: current.notes_count + 1,
            }
          : current,
      );
      setNewNote("");
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      }
    } finally {
      setCreatingNote(false);
    }
  }

  async function deleteNote(noteId: string) {
    if (!candidateId) return;

    setDeletingNoteId(noteId);
    setActionError(null);

    try {
      const response = await fetch(`${API_BASE}/records/${candidateId}/notes/${noteId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("No se pudo eliminar la nota.");
      }

      setNotes((current) => current.filter((note) => note.id !== noteId));
      setRecord((current) =>
        current
          ? {
              ...current,
              notes_count: Math.max(0, current.notes_count - 1),
            }
          : current,
      );
    } catch (err) {
      if (err instanceof Error) {
        setActionError(err.message);
      }
    } finally {
      setDeletingNoteId(null);
    }
  }

  if (!candidateId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-100 via-gray-400 to-gray-800 px-4 py-8 text-slate-800 sm:px-8">
        <main className="mx-auto w-full max-w-5xl rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-rose-700">ID de candidatura inválido.</p>
          <Link
            href="/"
            className="mt-3 inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-500 hover:text-teal-700"
          >
            Volver al listado
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen  from-gray-100 via-gray-400 to-gray-800 px-4 py-8 text-slate-800 sm:px-8">
      <main className="mx-auto flex w-full max-w-5xl flex-col gap-6">
        <header className="rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm backdrop-blur">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-teal-700">
            Candidate Details
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
            Detalle de candidatura
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Vista completa con actualización de estado, etapa y notas.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-teal-500 hover:text-teal-700"
          >
            Volver al listado
          </Link>
        </header>

        {loadingRecord && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-600">Cargando detalle de candidatura...</p>
          </section>
        )}

        {!loadingRecord && errorRecord && (
          <section className="rounded-2xl border border-rose-200 bg-rose-50 p-6 shadow-sm">
            <p className="text-sm font-semibold text-rose-700">{errorRecord}</p>
          </section>
        )}

        {!loadingRecord && !errorRecord && record && (
          <>
            <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 sm:p-6">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Nombre completo</p>
                <p className="text-sm font-semibold text-slate-900">{record.full_name}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Email</p>
                <p className="text-sm font-medium text-slate-800">{record.email}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Teléfono</p>
                <p className="text-sm font-medium text-slate-800">{record.phone || "No disponible"}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Puesto</p>
                <p className="text-sm font-medium text-slate-800">{record.position}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">LinkedIn</p>
                {record.linkedin_url ? (
                  <a
                    href={record.linkedin_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-teal-700 underline-offset-2 hover:underline"
                  >
                    Ver perfil
                  </a>
                ) : (
                  <p className="text-sm text-slate-500">No disponible</p>
                )}
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">CV</p>
                {record.cv_url ? (
                  <a
                    href={record.cv_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-medium text-teal-700 underline-offset-2 hover:underline"
                  >
                    Ver CV
                  </a>
                ) : (
                  <p className="text-sm text-slate-500">No disponible</p>
                )}
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Años de experiencia</p>
                <p className="text-sm font-medium text-slate-800">{record.experience_years}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Fecha de aplicación</p>
                <p className="text-sm font-medium text-slate-800">{formatDate(record.applied_at)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Última actualización</p>
                <p className="text-sm font-medium text-slate-800">{formatDate(record.updated_at)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-500">Cantidad de notas</p>
                <p className="text-sm font-medium text-slate-800">{record.notes_count}</p>
              </div>
            </section>

            <section className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 sm:p-6">
              <label className="flex flex-col gap-1 text-sm text-slate-700">
                Estado
                <select
                  value={record.status}
                  onChange={(event) => void updateRecordField("status", event.target.value)}
                  disabled={updatingStatus}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {prettyLabel(status)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-sm text-slate-700">
                Etapa
                <select
                  value={record.stage}
                  onChange={(event) => void updateRecordField("stage", event.target.value)}
                  disabled={updatingStage}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {stageOptions.map((stage) => (
                    <option key={stage} value={stage}>
                      {prettyLabel(stage)}
                    </option>
                  ))}
                </select>
              </label>

              {(updatingStatus || updatingStage) && (
                <p className="text-sm text-slate-600 sm:col-span-2">Guardando cambios...</p>
              )}

              {actionError && (
                <p className="text-sm font-semibold text-rose-700 sm:col-span-2">{actionError}</p>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-4 py-3 sm:px-6">
                <h2 className="text-lg font-semibold text-slate-900">Notas</h2>
                <p className="text-sm text-slate-600">Historial de comentarios de la candidatura.</p>
              </div>

              <div className="space-y-4 px-4 py-4 sm:px-6">
                <div className="flex flex-col gap-2">
                  <label className="text-sm font-medium text-slate-700" htmlFor="new-note">
                    Nueva nota
                  </label>
                  <textarea
                    id="new-note"
                    value={newNote}
                    onChange={(event) => setNewNote(event.target.value)}
                    rows={3}
                    placeholder="Escribe una nota relevante del proceso..."
                    className="rounded-xl border border-slate-300 px-3 py-2 outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                  />
                  <div>
                    <button
                      type="button"
                      onClick={() => void createNote()}
                      disabled={creatingNote || newNote.trim().length === 0}
                      className="inline-flex rounded-lg bg-teal-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-400"
                    >
                      {creatingNote ? "Guardando..." : "Agregar nota"}
                    </button>
                  </div>
                </div>

                {loadingNotes && <p className="text-sm text-slate-600">Cargando notas...</p>}

                {!loadingNotes && errorNotes && (
                  <p className="text-sm font-semibold text-rose-700">{errorNotes}</p>
                )}

                {!loadingNotes && !errorNotes && notes.length === 0 && (
                  <p className="text-sm text-slate-600">No hay notas registradas para esta candidatura.</p>
                )}

                {!loadingNotes && !errorNotes && notes.length > 0 && (
                  <ul className="space-y-3">
                    {notes.map((note) => (
                      <li key={note.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <p className="text-sm text-slate-800">{note.content}</p>
                        <div className="mt-2 flex items-center justify-between gap-3">
                          <p className="text-xs text-slate-500">{formatDate(note.created_at)}</p>
                          <button
                            type="button"
                            onClick={() => void deleteNote(note.id)}
                            disabled={deletingNoteId === note.id}
                            className="inline-flex rounded-lg border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {deletingNoteId === note.id ? "Eliminando..." : "Eliminar"}
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
