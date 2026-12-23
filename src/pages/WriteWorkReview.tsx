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
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  ShieldCheck,
} from "lucide-react";

type Company = {
  id: string;
  name: string;
  slug: string;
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

export default function WriteWorkReview() {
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
  const [isAnonymous, setIsAnonymous] = useState(false);

  const [jobTitle, setJobTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [workLifeBalance, setWorkLifeBalance] = useState<number>(5);
  const [learningOpportunities, setLearningOpportunities] = useState("");
  const [cultureRating, setCultureRating] = useState<number>(5);
  const [growthProspects, setGrowthProspects] = useState("");
  const [pros, setPros] = useState("");
  const [cons, setCons] = useState("");
  const [overallExperience, setOverallExperience] = useState("");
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

  const validate = () => {
    const next: Record<string, string> = {};
    if (!companyId) next.companyId = "Select a company.";
    if (!jobTitle.trim()) next.jobTitle = "Job title is required.";
    if (!batch.trim()) next.batch = "Batch is required.";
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
          review_type: "work_experience",
          position_applied_for: positionAppliedFor.trim(),
          batch: batch.trim(),
          timeline: timeline.trim(),
          ctc_stipend: ctcStipend.trim(),
          is_anonymous: isAnonymous,
          status: "pending",
        })
        .select()
        .single();

      if (reviewError) throw reviewError;

      const { error: detailsError } = await supabase
        .from("work_experience_details")
        .insert({
          review_id: review.id,
          job_title: jobTitle.trim(),
          department: department.trim() || null,
          work_life_balance: workLifeBalance,
          learning_opportunities: learningOpportunities.trim() || null,
          culture_rating: cultureRating,
          growth_prospects: growthProspects.trim() || null,
          pros: pros.trim() || null,
          cons: cons.trim() || null,
          overall_experience: overallExperience.trim() || null,
        });

      if (detailsError) throw detailsError;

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
                Thank you for sharing your work experience. Your review is pending
                admin approval and will appear soon.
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
              Write Work Experience Review
            </h1>
            <p className="text-sm text-muted-foreground sm:text-base">
              Share your internship or work experience.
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
              description="Tell us about your role and company."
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
                  <Label htmlFor="jobTitle">
                    Job title <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="jobTitle"
                    value={jobTitle}
                    onChange={(e) => {
                      setJobTitle(e.target.value);
                      clearError("jobTitle");
                    }}
                    placeholder="e.g., Software Engineer Intern"
                    aria-invalid={Boolean(errors.jobTitle)}
                    aria-describedby={errors.jobTitle ? "jobTitle-error" : undefined}
                    className={errors.jobTitle ? "border-destructive" : undefined}
                    required
                  />
                  <FieldError id="jobTitle-error" message={errors.jobTitle} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="position">Position applied for</Label>
                  <Input
                    id="position"
                    value={positionAppliedFor}
                    onChange={(e) => setPositionAppliedFor(e.target.value)}
                    placeholder="e.g., Backend Developer Intern"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="department">Department</Label>
                  <Input
                    id="department"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g., Engineering, Product"
                  />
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
                  <Label htmlFor="timeline">Duration</Label>
                  <Input
                    id="timeline"
                    value={timeline}
                    onChange={(e) => setTimeline(e.target.value)}
                    placeholder="e.g., May - July 2023 (3 months)"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ctc">CTC / Stipend</Label>
                  <Input
                    id="ctc"
                    value={ctcStipend}
                    onChange={(e) => setCtcStipend(e.target.value)}
                    placeholder="e.g., 50k/month"
                  />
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
              title="Experience details"
              description="Rate your experience and share highlights."
            >
              <div className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <RatingSelector
                    id="workLife"
                    label="Work-life balance"
                    value={workLifeBalance}
                    onChange={setWorkLifeBalance}
                    lowLabel="Very poor"
                  />
                  <RatingSelector
                    id="culture"
                    label="Company culture"
                    value={cultureRating}
                    onChange={setCultureRating}
                    lowLabel="Very poor"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="learning">Learning opportunities</Label>
                  <Textarea
                    id="learning"
                    value={learningOpportunities}
                    onChange={(e) => setLearningOpportunities(e.target.value)}
                    placeholder="Describe the learning and skill development opportunities"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="growth">Growth prospects</Label>
                  <Textarea
                    id="growth"
                    value={growthProspects}
                    onChange={(e) => setGrowthProspects(e.target.value)}
                    placeholder="Describe career growth and advancement opportunities"
                    rows={3}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="pros">Pros</Label>
                    <Textarea
                      id="pros"
                      value={pros}
                      onChange={(e) => setPros(e.target.value)}
                      placeholder="What did you like about working here?"
                      rows={3}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cons">Cons</Label>
                    <Textarea
                      id="cons"
                      value={cons}
                      onChange={(e) => setCons(e.target.value)}
                      placeholder="What could be improved?"
                      rows={3}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="overall">Overall experience</Label>
                  <Textarea
                    id="overall"
                    value={overallExperience}
                    onChange={(e) => setOverallExperience(e.target.value)}
                    placeholder="Summarize your overall experience"
                    rows={4}
                  />
                </div>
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
