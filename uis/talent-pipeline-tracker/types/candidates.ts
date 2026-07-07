export type CandidateRecord = {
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

export type RecordsResponse = {
  total: number;
  page: number;
  limit: number;
  data: CandidateRecord[];
};

export type CandidateFormValues = {
  full_name: string;
  email: string;
  phone: string;
  position: string;
  experience_years: string;
};

export type CandidateValidationErrors = Partial<
  Record<keyof CandidateFormValues, string>
>;

export type RequestStatus = "idle" | "loading" | "success" | "error";
