import {
  type CandidateFormValues,
  type CandidateRecord,
  type RecordsResponse,
} from "@/types/candidates";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.trim() ||
  "https://playground.4geeks.com/tracker/api/v1";

type ApiError = {
  detail?: string | Array<{ msg?: string }>;
};

function getApiErrorMessage(payload: ApiError) {
  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail[0]?.msg || "La solicitud no se pudo completar.";
  }

  if (typeof payload.detail === "string") {
    return payload.detail;
  }

  return "La solicitud no se pudo completar.";
}

async function parseJsonSafe(response: Response) {
  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

async function ensureOk(response: Response) {
  if (response.ok) {
    return;
  }

  const payload = (await parseJsonSafe(response)) as ApiError | null;
  const message = payload ? getApiErrorMessage(payload) : "Error de servidor.";
  throw new Error(message);
}

function toMutationPayload(values: CandidateFormValues) {
  return {
    full_name: values.full_name.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    position: values.position.trim(),
    experience_years: Number(values.experience_years),
  };
}

export async function listCandidates(limit = 200) {
  const response = await fetch(`${API_BASE}/records?limit=${limit}`);
  await ensureOk(response);

  const payload = (await response.json()) as RecordsResponse;
  return payload.data || [];
}

export async function createCandidate(values: CandidateFormValues) {
  const response = await fetch(`${API_BASE}/records`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(toMutationPayload(values)),
  });

  await ensureOk(response);
  return (await response.json()) as CandidateRecord;
}

export async function updateCandidate(id: string, values: CandidateFormValues) {
  const response = await fetch(`${API_BASE}/records/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(toMutationPayload(values)),
  });

  await ensureOk(response);
  return (await response.json()) as CandidateRecord;
}
