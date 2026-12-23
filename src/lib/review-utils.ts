import type { Database } from "@/integrations/supabase/types";

export type RoundType = Database["public"]["Enums"]["round_type"];
export type PassStatus = Database["public"]["Enums"]["pass_status"];

export const ROUND_TYPES: { value: RoundType; label: string }[] = [
  { value: "assessment", label: "Online Assessment" },
  { value: "coding", label: "Coding Round" },
  { value: "technical_interview", label: "Technical Interview" },
  { value: "hr_interview", label: "HR Interview" },
  { value: "other", label: "Other" },
];

export const PASS_STATUSES: { value: PassStatus; label: string }[] = [
  { value: "passed", label: "Passed" },
  { value: "failed", label: "Failed" },
  { value: "waiting", label: "Waiting" },
];

export const OFFER_STATUSES = [
  "Accepted",
  "Rejected by me",
  "Rejected by company",
  "Pending",
] as const;

export const getRoundTypeLabel = (type: string) =>
  ROUND_TYPES.find((t) => t.value === type)?.label ?? type;

export const getPassStatusLabel = (status: string) =>
  PASS_STATUSES.find((s) => s.value === status)?.label ?? status;

export const passStatusClass = (status: string) => {
  switch (status) {
    case "passed":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "failed":
      return "border-red-500/30 bg-red-500/10 text-red-300";
    case "waiting":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    default:
      return "border-border bg-secondary text-secondary-foreground";
  }
};

export const offerStatusClass = (status: string | null | undefined) => {
  switch ((status || "").toLowerCase()) {
    case "accepted":
      return "border-emerald-500/30 bg-emerald-500/10 text-emerald-300";
    case "pending":
      return "border-amber-500/30 bg-amber-500/10 text-amber-300";
    case "rejected by me":
    case "rejected by company":
    case "rejected":
      return "border-red-500/30 bg-red-500/10 text-red-300";
    default:
      return "border-border bg-secondary text-secondary-foreground";
  }
};

export const difficultyLabel = (value: number) => {
  if (value <= 1) return "Very easy";
  if (value === 2) return "Easy";
  if (value === 3) return "Moderate";
  if (value === 4) return "Hard";
  return "Very hard";
};

export const ratingLabel = (value: number) => {
  if (value <= 1) return "Poor";
  if (value === 2) return "Fair";
  if (value === 3) return "Good";
  if (value === 4) return "Very good";
  return "Excellent";
};

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

export const average = (values: number[]) => {
  if (values.length === 0) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
};

export const getInitials = (name: string) => {
  const cleaned = name.replace(/[^a-zA-Z0-9\s]/g, "").trim();
  if (!cleaned) return "?";
  const words = cleaned.split(/\s+/);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
};

export type CompanyRelation = {
  name: string;
  slug: string;
  logo_url: string | null;
  website: string | null;
} | null;

export type ProfileRelation = {
  full_name: string | null;
  email?: string | null;
} | null;
