import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RatingSelector } from "@/components/RatingDisplay";
import { cn } from "@/lib/utils";
import {
  PASS_STATUSES,
  ROUND_TYPES,
  passStatusClass,
  type PassStatus,
  type RoundType,
} from "@/lib/review-utils";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";

type Company = {
  id: string;
  name: string;
  slug: string;
};

type Round = {
  round_type: RoundType;
  round_order: number;
  round_name?: string;
  difficulty?: number;
  topics_covered?: string;
  sections?: string;
  pass_status?: PassStatus;
  tips?: string;
};

const SectionCard = ({
  step,
  title,
  description,
  children,
}: {
  step: number;
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-2xl border border-border bg-card">
    <div className="flex items-start gap-3 border-b border-border px-4 py-4 sm:px-6">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-xs font-bold text-primary">
        {step}
      </span>
      <div>
        <h2 className="text-base font-semibold sm:text-lg">{title}</h2>
        {description && (
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">{description}</p>
        )}
      </div>
    </div>
    <div className="p-4 sm:p-6">{children}</div>
  </section>
);

const FieldError = ({ id, message }: { id: string; message?: string }) => {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  );
};

export default function WritePlacementReview() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const companyParam = searchParams.get("company");

  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);

  const [companyId, setCompanyId] = useState("");
  const [positionAppliedFor, setPositionAppliedFor] = useState("");
  const [batch, setBatch] = useState("");
  const [timeline, setTimeline] = useState("");
  const [ctcStipend, setCtcStipend] = useState("");
  const [finalOfferStatus, setFinalOfferStatus] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [rounds, setRounds] = useState<Round[]>([
    { round_type: "assessment", round_order: 1 },
  ]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    const fetchCompanies = async () => {
      const { data } = await supabase
        .from("companies")
        .select("id, name, slug")
        .order("name");
      if (data) setCompanies(data);
    };
    fetchCompanies();
  }, []);

  useEffect(() => {
    if (!companyParam || companyId || companies.length === 0) return;
    const match = companies.find((c) => c.slug === companyParam);
    if (match) setCompanyId(match.id);
  }, [companies, companyParam, companyId]);

  const clearError = (key: string) =>
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });

  const addRound = () => {
    setRounds((prev) => [
      ...prev,
      { round_type: "assessment", round_order: prev.length + 1 },
    ]);
  };

  const removeRound = (index: number) => {
    if (rounds.length <= 1) return;
    setRounds((prev) => prev.filter((_, i) => i !== index));
  };

  const moveRound = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= rounds.length) return;
    setRounds((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const updateRound = <K extends keyof Round>(
    index: number,
    field: K,
    value: Round[K],
  ) => {
    setRounds((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (!companyId) next.companyId = "Select a company.";
    if (!positionAppliedFor.trim()) next.positionAppliedFor = "Position applied for is required.";
    if (!batch.trim()) next.batch = "Batch is required.";
    rounds.forEach((round, index) => {
      if (
        typeof round.difficulty === "number" &&
        (round.difficulty < 1 || round.difficulty > 5)
      ) {
        next[`round-${index}-difficulty`] = "Difficulty must be between 1 and 5.";
      }
    });
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!validate()) {
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setLoading(true);
    try {
      const { data: review, error: reviewError } = await supabase
        .from("reviews")
        .insert({
          company_id: companyId,
          author_id: user.id,
          review_type: "placement",
          position_applied_for: positionAppliedFor.trim(),
          batch: batch.trim(),
          timeline: timeline.trim(),
          ctc_stipend: ctcStipend.trim(),
          final_offer_status: finalOfferStatus,
          is_anonymous: isAnonymous,
          status: "pending",
        })
        .select()
        .single();

      if (reviewError) throw reviewError;

      const roundsData = rounds.map((round, index) => ({
        review_id: review.id,
        round_type: round.round_type,
        round_order: index + 1,
        round_name: round.round_name?.trim() || null,
        difficulty:
          typeof round.difficulty === "number" ? round.difficulty : null,
        topics_covered: round.topics_covered?.trim() || null,
        sections: round.sections?.trim() || null,
        pass_status: round.pass_status || null,
        tips: round.tips?.trim() || null,
      }));

      const { error: roundsError } = await supabase
        .from("placement_rounds")
        .insert(roundsData);

      if (roundsError) throw roundsError;

      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Error submitting review");
    } finally {
      setLoading(false);
    }
  };

  if (!user) return null;

  if (submitted) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto py-12 md:py-16">
          <div className="mx-auto flex max-w-lg flex-col items-center gap-4 rounded-2xl border border-primary/25 bg-card px-6 py-10 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </span>
            <div className="space-y-2">
              <h1 className="text-2xl font-bold">Review submitted</h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                Thank you for sharing your placement experience. Your review is
                pending admin approval and will appear soon.
              </p>
            </div>
            <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
              <Button asChild className="gap-2 sm:min-w-40">
                <Link to="/companies">Browse companies</Link>
              </Button>
              <Button asChild variant="outline" className="border-border">
                <Link to="/">Back to home</Link>
              </Button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto py-8 md:py-10">
        <div className="mx-auto max-w-3xl space-y-6">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="gap-2 border-border hover:border-primary/50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Button>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Write Placement Process Review
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Share your placement experience to help others prepare better.
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-border bg-secondary/40 px-4 py-3 text-xs text-muted-foreground sm:text-sm">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <p>
              Reviews go to an admin for approval before they are visible to
              others. Fields marked <span className="text-destructive">*</span> are
              required.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <SectionCard
              step={1}
              title="Basic information"
              description="Tell us where and when you applied."
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="company">
                    Company <span className="text-destructive">*</span>
                  </Label>
                  <Select
                    value={companyId}
                    onValueChange={(value) => {
                      setCompanyId(value);
                      clearError("companyId");
                    }}
                  >
                    <SelectTrigger
                      id="company"
                      aria-invalid={Boolean(errors.companyId)}
                      aria-describedby={errors.companyId ? "company-error" : undefined}
                      className={errors.companyId ? "border-destructive" : undefined}
                    >
                      <SelectValue placeholder="Select a company" />
                    </SelectTrigger>
                    <SelectContent>
                      {companies.map((company) => (
                        <SelectItem key={company.id} value={company.id}>
                          {company.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldError id="company-error" message={errors.companyId} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="position">
                    Position applied for <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="position"
                    value={positionAppliedFor}
                    onChange={(e) => {
                      setPositionAppliedFor(e.target.value);
                      clearError("positionAppliedFor");
                    }}
                    placeholder="e.g., Software Engineer Intern"
                    aria-invalid={Boolean(errors.positionAppliedFor)}
                    aria-describedby={
                      errors.positionAppliedFor ? "position-error" : undefined
                    }
                    className={errors.positionAppliedFor ? "border-destructive" : undefined}
                    required
                  />
                  <FieldError id="position-error" message={errors.positionAppliedFor} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batch">
                    Batch <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="batch"
                    value={batch}
                    onChange={(e) => {
                      setBatch(e.target.value);
                      clearError("batch");
                    }}
                    placeholder="e.g., 2024"
                    aria-invalid={Boolean(errors.batch)}
                    aria-describedby={errors.batch ? "batch-error" : undefined}
                    className={errors.batch ? "border-destructive" : undefined}
                    required
                  />
                  <FieldError id="batch-error" message={errors.batch} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timeline">Timeline</Label>
                  <Input
                    id="timeline"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    placeholder="e.g., August - September 2023"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ctc">CTC / Stipend</Label>
                  <Input
                    id="ctc"
                    value={ctcStipend}
                    onChange={(e) => setCtcStipend(e.target.value)}
                    placeholder="e.g., 12 LPA or 50k/month"
                  />
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="offer">Final offer status</Label>
                  <Select value={finalOfferStatus} onValueChange={setFinalOfferStatus}>
                    <SelectTrigger id="offer">
                      <SelectValue placeholder="Select offer status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Accepted">Accepted</SelectItem>
                      <SelectItem value="Rejected by me">Rejected by me</SelectItem>
                      <SelectItem value="Rejected by company">Rejected by company</SelectItem>
                      <SelectItem value="Pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/30 px-3 py-2.5 sm:col-span-2">
                  <Checkbox
                    id="anonymous"
                    checked={isAnonymous}
                    onCheckedChange={(checked) => setIsAnonymous(Boolean(checked))}
                  />
                  <div>
                    <Label htmlFor="anonymous" className="cursor-pointer">
                      Post anonymously
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Your name will be hidden from other students.
                    </p>
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard
              step={2}
              title="Placement rounds"
              description="Add each round in the order it happened."
            >
              <div className="space-y-4">
                {rounds.map((round, index) => (
                  <div
                    key={index}
                    className="rounded-xl border border-border bg-secondary/20 p-4"
                  >
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 font-semibold">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-xs font-bold text-primary">
                          {index + 1}
                        </span>
                        Round {index + 1}
                      </h3>
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => moveRound(index, -1)}
                          disabled={index === 0}
                          aria-label={`Move round ${index + 1} up`}
                        >
                          <ArrowUp className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => moveRound(index, 1)}
                          disabled={index === rounds.length - 1}
                          aria-label={`Move round ${index + 1} down`}
                        >
                          <ArrowDown className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => removeRound(index)}
                          disabled={rounds.length <= 1}
                          aria-label={`Remove round ${index + 1}`}
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor={`round-type-${index}`}>
                          Round type <span className="text-destructive">*</span>
                        </Label>
                        <Select
                          value={round.round_type}
                          onValueChange={(value) =>
                            updateRound(index, "round_type", value as RoundType)
                          }
                        >
                          <SelectTrigger id={`round-type-${index}`}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {ROUND_TYPES.map((type) => (
                              <SelectItem key={type.value} value={type.value}>
                                {type.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`round-name-${index}`}>Round name</Label>
                        <Input
                          id={`round-name-${index}`}
                          value={round.round_name || ""}
                          onChange={(e) =>
                            updateRound(index, "round_name", e.target.value)
                          }
                          placeholder="e.g., DSA Coding Test"
                        />
                      </div>

                      <div className="space-y-2 sm:col-span-2">
                        <span className="block text-sm font-medium">
                          Pass status
                        </span>
                        <div
                          role="group"
                          aria-label={`Pass status for round ${index + 1}`}
                          className="grid grid-cols-3 gap-2"
                        >
                          {PASS_STATUSES.map((status) => {
                            const active = round.pass_status === status.value;
                            return (
                              <button
                                key={status.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() =>
                                  updateRound(
                                    index,
                                    "pass_status",
                                    active ? undefined : status.value,
                                  )
                                }
                                className={cn(
                                  "h-10 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                                  active
                                    ? passStatusClass(status.value)
                                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                                )}
                              >
                                {status.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-2 sm:col-span-2">
                        <RatingSelector
                          id={`round-difficulty-${index}`}
                          label="Difficulty"
                          value={round.difficulty ?? 0}
                          onChange={(value) => {
                            updateRound(index, "difficulty", value);
                            clearError(`round-${index}-difficulty`);
                          }}
                          lowLabel="Very easy"
                          highLabel="Very hard"
                        />
                        <FieldError
                          id={`round-${index}-difficulty-error`}
                          message={errors[`round-${index}-difficulty`]}
                        />
                      </div>

                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor={`round-topics-${index}`}>Topics covered</Label>
                        <Textarea
                          id={`round-topics-${index}`}
                          value={round.topics_covered || ""}
                          onChange={(e) =>
                            updateRound(index, "topics_covered", e.target.value)
                          }
                          placeholder="e.g., Arrays, Strings, Dynamic Programming"
                          rows={2}
                        />
                      </div>

                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor={`round-sections-${index}`}>
                          {round.round_type === "coding"
                            ? "Questions asked"
                            : "Sections (mention questions if it was a coding round)"}
                        </Label>
                        <Textarea
                          id={`round-sections-${index}`}
                          value={round.sections || ""}
                          onChange={(e) =>
                            updateRound(index, "sections", e.target.value)
                          }
                          placeholder={
                            round.round_type === "coding"
                              ? "e.g.,\n1. Print an array\n2. Reverse an array"
                              : "e.g., 3 coding questions, 20 MCQs"
                          }
                          rows={3}
                        />
                      </div>

                      <div className="space-y-2 sm:col-span-2">
                        <Label htmlFor={`round-tips-${index}`}>Tips and advice</Label>
                        <Textarea
                          id={`round-tips-${index}`}
                          value={round.tips || ""}
                          onChange={(e) => updateRound(index, "tips", e.target.value)}
                          placeholder="Share your preparation tips and advice"
                          rows={2}
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <Button
                  type="button"
                  onClick={addRound}
                  size="sm"
                  variant="outline"
                  className="w-full gap-2 border-dashed border-border hover:border-primary/50 hover:bg-primary/5"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add another round
                </Button>
              </div>
            </SectionCard>

            <div className="flex flex-col-reverse gap-3 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/")}
                className="border-border sm:w-auto"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 gap-2 font-semibold"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    Submit for approval
                  </>
                )}
              </Button>
            </div>

            <p className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              You will see a confirmation after the review is submitted.
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
