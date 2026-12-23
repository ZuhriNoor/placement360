import { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CompanyLogo } from "@/components/CompanyLogo";
import { RatingDisplay } from "@/components/RatingDisplay";
import { cn } from "@/lib/utils";
import {
  getPassStatusLabel,
  getRoundTypeLabel,
  offerStatusClass,
  passStatusClass,
  ratingLabel,
} from "@/lib/review-utils";
import { toast } from "sonner";
import {
  CheckCircle,
  Clock,
  ExternalLink,
  Linkedin,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  User,
  XCircle,
} from "lucide-react";

type ReviewStatus = "pending" | "approved" | "rejected";

type Review = {
  id: string;
  review_type: "placement" | "work_experience";
  position_applied_for: string | null;
  batch: string | null;
  status: ReviewStatus;
  created_at: string;
  is_anonymous: boolean | null;
  timeline: string | null;
  ctc_stipend: string | null;
  final_offer_status: string | null;
  companies: { name: string } | null;
  profiles:
    | { full_name: string | null; email: string | null }
    | { full_name: string | null; email: string | null }[]
    | null;
};

type Round = {
  id: string;
  round_type: string;
  round_order: number;
  round_name: string | null;
  difficulty: number | null;
  topics_covered: string | null;
  sections: string | null;
  pass_status: string | null;
  tips: string | null;
};

type Company = {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  website: string | null;
  description: string | null;
  created_at: string;
};

type PlacedStudent = {
  id: string;
  company_id: string;
  student_name: string;
  batch: string;
  linkedin_url: string | null;
  role: string | null;
  package: string | null;
  img_url: string | null;
  companies?: { name: string } | null;
};

type WorkDetails = {
  job_title: string;
  department: string | null;
  work_life_balance: number | null;
  learning_opportunities: string | null;
  culture_rating: number | null;
  growth_prospects: string | null;
  pros: string | null;
  cons: string | null;
  overall_experience: string | null;
};

type AdminTab = "reviews" | "companies" | "placements";

type ConfirmState = {
  type: "delete-company" | "delete-student" | "reject-review";
  id: string;
  title: string;
  description: string;
  confirmLabel: string;
};

const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : fallback;

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const getProfile = (review: Review) =>
  Array.isArray(review.profiles) ? review.profiles[0] ?? null : review.profiles;

const CountPill = ({ value, tone = "muted" }: { value: number; tone?: "muted" | "primary" }) => (
  <span
    className={cn(
      "ml-1 inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums",
      tone === "primary" ? "bg-primary/15 text-primary" : "bg-secondary text-muted-foreground",
    )}
  >
    {value}
  </span>
);

const FieldError = ({ message }: { message?: string }) =>
  message ? (
    <p role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  ) : null;

const PageSkeleton = () => (
  <div className="min-h-screen bg-background" aria-hidden="true">
    <Navbar />
    <main className="container mx-auto py-8">
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-72" />
        <div className="grid grid-cols-3 gap-3">
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
          <Skeleton className="h-20 rounded-xl" />
        </div>
        <Skeleton className="h-10 w-full max-w-md" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-xl" />
          ))}
        </div>
      </div>
    </main>
  </div>
);

export default function Admin() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>("reviews");

  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [filter, setFilter] = useState<ReviewStatus>("pending");
  const [reviewCounts, setReviewCounts] = useState<Record<ReviewStatus, number>>({
    pending: 0,
    approved: 0,
    rejected: 0,
  });
  const [reviewQuery, setReviewQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "placement" | "work_experience">("all");

  const [companies, setCompanies] = useState<Company[]>([]);
  const [companiesLoading, setCompaniesLoading] = useState(false);
  const [companyQuery, setCompanyQuery] = useState("");

  const [placedStudents, setPlacedStudents] = useState<PlacedStudent[]>([]);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [studentQuery, setStudentQuery] = useState("");

  // Add company dialog
  const [companyDialogOpen, setCompanyDialogOpen] = useState(false);
  const [newCompany, setNewCompany] = useState({
    name: "",
    slug: "",
    website: "",
    description: "",
  });
  const [slugTouched, setSlugTouched] = useState(false);
  const [companyErrors, setCompanyErrors] = useState<Record<string, string>>({});
  const [savingCompany, setSavingCompany] = useState(false);

  // Add student dialog
  const [studentDialogOpen, setStudentDialogOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({
    company_id: "",
    student_name: "",
    batch: "",
    linkedin_url: "",
    role: "",
    package: "",
  });
  const [studentErrors, setStudentErrors] = useState<Record<string, string>>({});
  const [savingStudent, setSavingStudent] = useState(false);

  // Review detail dialog
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [workDetails, setWorkDetails] = useState<WorkDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [updatingReview, setUpdatingReview] = useState(false);

  // Destructive action confirmation
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);

  const checkAdminStatus = useCallback(async () => {
    if (!user) {
      navigate("/auth");
      return;
    }
    const { data } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (data) {
      setIsAdmin(true);
    } else {
      toast.error("Access denied. Admin privileges required.");
      navigate("/");
      return;
    }
    setCheckingAdmin(false);
  }, [user, navigate]);

  useEffect(() => {
    checkAdminStatus();
  }, [checkAdminStatus]);

  const fetchReviewCounts = useCallback(async () => {
    const { data, error } = await supabase.from("reviews").select("status");
    if (error || !data) return;
    const counts: Record<ReviewStatus, number> = { pending: 0, approved: 0, rejected: 0 };
    data.forEach((row) => {
      counts[row.status] += 1;
    });
    setReviewCounts(counts);
  }, []);

  const fetchReviews = useCallback(async () => {
    setReviewsLoading(true);
    const { data, error } = await supabase
      .from("reviews")
      .select(`*, companies(name), profiles(full_name, email)`)
      .eq("status", filter)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching reviews:", error);
      toast.error("Error loading reviews");
    } else if (data) {
      setReviews(data as unknown as Review[]);
    }
    setReviewsLoading(false);
  }, [filter]);

  const fetchCompanies = useCallback(async () => {
    setCompaniesLoading(true);
    const { data, error } = await supabase.from("companies").select("*").order("name");
    if (error) {
      toast.error("Error loading companies");
    } else if (data) {
      setCompanies(data);
    }
    setCompaniesLoading(false);
  }, []);

  const fetchPlacedStudents = useCallback(async () => {
    setStudentsLoading(true);
    const { data, error } = await supabase
      .from("placed_students")
      .select(`*, companies(name)`)
      .order("created_at", { ascending: false });

    if (error) {
      toast.error("Error loading placed students");
      console.error(error);
    } else if (data) {
      setPlacedStudents(data as unknown as PlacedStudent[]);
    }
    setStudentsLoading(false);
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    fetchReviewCounts();
  }, [isAdmin, fetchReviewCounts]);

  useEffect(() => {
    if (!isAdmin) return;
    if (activeTab === "reviews") fetchReviews();
    else if (activeTab === "companies") fetchCompanies();
    else if (activeTab === "placements") {
      fetchCompanies();
      fetchPlacedStudents();
    }
  }, [isAdmin, activeTab, fetchReviews, fetchCompanies, fetchPlacedStudents]);

  const updateReviewStatus = async (reviewId: string, status: "approved" | "rejected") => {
    setUpdatingReview(true);
    try {
      const { error } = await supabase.from("reviews").update({ status }).eq("id", reviewId);
      if (error) throw error;
      toast.success(status === "approved" ? "Review approved" : "Review rejected");
      setSelectedReview(null);
      await Promise.all([fetchReviews(), fetchReviewCounts()]);
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Error updating review"));
    } finally {
      setUpdatingReview(false);
    }
  };

  const openReview = async (review: Review) => {
    setSelectedReview(review);
    setRounds([]);
    setWorkDetails(null);
    setDetailsLoading(true);

    if (review.review_type === "placement") {
      const { data } = await supabase
        .from("placement_rounds")
        .select("*")
        .eq("review_id", review.id)
        .order("round_order");
      if (data) setRounds(data);
    } else {
      const { data } = await supabase
        .from("work_experience_details")
        .select("*")
        .eq("review_id", review.id)
        .maybeSingle();
      if (data) setWorkDetails(data);
    }
    setDetailsLoading(false);
  };

  const addCompany = async () => {
    const errors: Record<string, string> = {};
    if (!newCompany.name.trim()) errors.name = "Company name is required.";
    if (!newCompany.slug.trim()) errors.slug = "Slug is required.";
    else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(newCompany.slug.trim())) {
      errors.slug = "Use lowercase letters, numbers, and hyphens only.";
    }
    setCompanyErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingCompany(true);
    try {
      const { error } = await supabase.from("companies").insert([
        {
          name: newCompany.name.trim(),
          slug: newCompany.slug.trim(),
          website: newCompany.website.trim() || null,
          description: newCompany.description.trim() || null,
        },
      ]);
      if (error) throw error;
      toast.success("Company added");
      setNewCompany({ name: "", slug: "", website: "", description: "" });
      setSlugTouched(false);
      setCompanyDialogOpen(false);
      fetchCompanies();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Error adding company"));
    } finally {
      setSavingCompany(false);
    }
  };

  const addPlacedStudent = async () => {
    const errors: Record<string, string> = {};
    if (!newStudent.company_id) errors.company_id = "Select a company.";
    if (!newStudent.student_name.trim()) errors.student_name = "Student name is required.";
    if (!newStudent.batch.trim()) errors.batch = "Batch is required.";
    setStudentErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSavingStudent(true);
    try {
      const { error } = await supabase.from("placed_students").insert([
        {
          company_id: newStudent.company_id,
          student_name: newStudent.student_name.trim(),
          batch: newStudent.batch.trim(),
          linkedin_url: newStudent.linkedin_url.trim() || null,
          role: newStudent.role.trim() || null,
          package: newStudent.package.trim() || null,
        },
      ]);
      if (error) throw error;
      toast.success("Student added");
      setNewStudent({
        company_id: "",
        student_name: "",
        batch: "",
        linkedin_url: "",
        role: "",
        package: "",
      });
      setStudentDialogOpen(false);
      fetchPlacedStudents();
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Error adding student"));
    } finally {
      setSavingStudent(false);
    }
  };

  const handleConfirm = async () => {
    if (!confirmState) return;
    const { type, id } = confirmState;
    setConfirmState(null);

    try {
      if (type === "delete-company") {
        const { error } = await supabase.from("companies").delete().eq("id", id);
        if (error) throw error;
        toast.success("Company deleted");
        fetchCompanies();
      } else if (type === "delete-student") {
        const { error } = await supabase.from("placed_students").delete().eq("id", id);
        if (error) throw error;
        toast.success("Student record deleted");
        fetchPlacedStudents();
      } else if (type === "reject-review") {
        await updateReviewStatus(id, "rejected");
      }
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Action failed"));
    }
  };

  const filteredReviews = useMemo(() => {
    const term = reviewQuery.trim().toLowerCase();
    return reviews.filter((review) => {
      if (typeFilter !== "all" && review.review_type !== typeFilter) return false;
      if (!term) return true;
      const profile = getProfile(review);
      const haystack = [
        review.companies?.name,
        review.position_applied_for,
        review.batch,
        review.is_anonymous ? "anonymous" : profile?.full_name,
        profile?.email,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [reviews, reviewQuery, typeFilter]);

  const filteredCompanies = useMemo(() => {
    const term = companyQuery.trim().toLowerCase();
    if (!term) return companies;
    return companies.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        c.slug.toLowerCase().includes(term),
    );
  }, [companies, companyQuery]);

  const filteredStudents = useMemo(() => {
    const term = studentQuery.trim().toLowerCase();
    if (!term) return placedStudents;
    return placedStudents.filter((s) =>
      [s.student_name, s.batch, s.role, s.companies?.name]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [placedStudents, studentQuery]);

  if (checkingAdmin || !isAdmin) {
    return <PageSkeleton />;
  }

  const statusTone: Record<ReviewStatus, string> = {
    pending: "border-amber-500/30 bg-amber-500/10 text-amber-300",
    approved: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
    rejected: "border-red-500/30 bg-red-500/10 text-red-300",
  };

  const selectedProfile = selectedReview ? getProfile(selectedReview) : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto py-8 md:py-10">
        <div className="space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/30 bg-primary/10 text-primary">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                Admin Dashboard
              </h1>
            </div>
            <p className="text-sm text-muted-foreground md:text-base">
              Review submissions, manage companies, and update placed students.
            </p>
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as AdminTab)}
            className="space-y-5"
          >
            <div className="no-scrollbar overflow-x-auto">
              <TabsList className="h-11 w-max min-w-full justify-start sm:w-auto sm:min-w-0">
                <TabsTrigger value="reviews" className="gap-1">
                  Reviews
                  <CountPill value={reviewCounts.pending} tone="primary" />
                </TabsTrigger>
                <TabsTrigger value="companies" className="gap-1">
                  Companies
                  <CountPill value={companies.length} />
                </TabsTrigger>
                <TabsTrigger value="placements" className="gap-1">
                  Placements
                  <CountPill value={placedStudents.length} />
                </TabsTrigger>
              </TabsList>
            </div>

            {/* ---------------- Reviews ---------------- */}
            <TabsContent value="reviews" className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="no-scrollbar overflow-x-auto">
                  <Tabs value={filter} onValueChange={(v) => setFilter(v as ReviewStatus)}>
                    <TabsList className="h-10 w-max">
                      {(["pending", "approved", "rejected"] as ReviewStatus[]).map((status) => (
                        <TabsTrigger key={status} value={status} className="gap-1 capitalize">
                          {status}
                          <CountPill
                            value={reviewCounts[status]}
                            tone={status === "pending" ? "primary" : "muted"}
                          />
                        </TabsTrigger>
                      ))}
                    </TabsList>
                  </Tabs>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      type="search"
                      value={reviewQuery}
                      onChange={(e) => setReviewQuery(e.target.value)}
                      placeholder="Search company, role, author"
                      aria-label="Search reviews"
                      className="h-10 w-full pl-9 sm:w-64"
                    />
                  </div>
                  <Select
                    value={typeFilter}
                    onValueChange={(v) => setTypeFilter(v as typeof typeFilter)}
                  >
                    <SelectTrigger aria-label="Filter by review type" className="h-10 sm:w-44">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All types</SelectItem>
                      <SelectItem value="placement">Placement</SelectItem>
                      <SelectItem value="work_experience">Work experience</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {reviewsLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-28 w-full rounded-xl" />
                  ))}
                </div>
              ) : filteredReviews.length === 0 ? (
                <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-card/40 px-4 py-14 text-center">
                  <Clock className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                  <p className="font-semibold">
                    No {filter} reviews{reviewQuery || typeFilter !== "all" ? " match your filters" : " found"}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {reviewQuery || typeFilter !== "all"
                      ? "Try a different search or type."
                      : "New submissions will appear here."}
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReviews.map((review) => {
                    const profile = getProfile(review);
                    return (
                      <button
                        key={review.id}
                        type="button"
                        onClick={() => openReview(review)}
                        className="w-full rounded-xl border border-border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-base font-semibold sm:text-lg">
                                {review.companies?.name || "Unknown Company"}
                              </h2>
                              <span
                                className={cn(
                                  "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                                  review.review_type === "placement"
                                    ? "border-primary/25 bg-primary/10 text-primary"
                                    : "border-border bg-secondary text-secondary-foreground",
                                )}
                              >
                                {review.review_type === "placement" ? "Placement" : "Work experience"}
                              </span>
                              <span
                                className={cn(
                                  "rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize",
                                  statusTone[review.status],
                                )}
                              >
                                {review.status}
                              </span>
                            </div>
                            <p className="text-sm text-foreground/90">
                              {review.position_applied_for || "No role specified"}
                            </p>
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1.5">
                                <User className="h-3.5 w-3.5" aria-hidden="true" />
                                {review.is_anonymous
                                  ? "Anonymous"
                                  : profile?.full_name || profile?.email || "Unknown user"}
                              </span>
                              {review.batch && <span>• Batch {review.batch}</span>}
                              <span>
                                • {new Date(review.created_at).toLocaleDateString()}
                              </span>
                            </p>
                          </div>
                          <span className="text-xs font-medium text-primary">
                            View details
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            {/* ---------------- Companies ---------------- */}
            <TabsContent value="companies" className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={companyQuery}
                    onChange={(e) => setCompanyQuery(e.target.value)}
                    placeholder="Search companies"
                    aria-label="Search companies"
                    className="h-10 w-full pl-9 sm:w-72"
                  />
                </div>

                <Dialog open={companyDialogOpen} onOpenChange={setCompanyDialogOpen}>
                  <Button onClick={() => setCompanyDialogOpen(true)} className="gap-2 font-semibold">
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Company
                  </Button>
                  <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Add New Company</DialogTitle>
                      <DialogDescription>
                        The company will be visible to all students.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="company-name">
                          Company name <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="company-name"
                          value={newCompany.name}
                          onChange={(e) => {
                            const name = e.target.value;
                            setNewCompany((prev) => ({
                              ...prev,
                              name,
                              slug: slugTouched ? prev.slug : slugify(name),
                            }));
                            setCompanyErrors((prev) => ({ ...prev, name: "" }));
                          }}
                          placeholder="e.g., Google"
                          aria-invalid={Boolean(companyErrors.name)}
                        />
                        <FieldError message={companyErrors.name} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="company-slug">
                          Slug <span className="text-destructive">*</span>
                        </Label>
                        <Input
                          id="company-slug"
                          value={newCompany.slug}
                          onChange={(e) => {
                            setSlugTouched(true);
                            setNewCompany((prev) => ({ ...prev, slug: e.target.value }));
                            setCompanyErrors((prev) => ({ ...prev, slug: "" }));
                          }}
                          placeholder="e.g., google"
                          aria-invalid={Boolean(companyErrors.slug)}
                        />
                        <FieldError message={companyErrors.slug} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="company-website">Website</Label>
                        <Input
                          id="company-website"
                          value={newCompany.website}
                          onChange={(e) =>
                            setNewCompany((prev) => ({ ...prev, website: e.target.value }))
                          }
                          placeholder="https://..."
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="company-description">Description</Label>
                        <Textarea
                          id="company-description"
                          value={newCompany.description}
                          onChange={(e) =>
                            setNewCompany((prev) => ({ ...prev, description: e.target.value }))
                          }
                          placeholder="Brief description"
                          rows={3}
                        />
                      </div>
                      <Button
                        onClick={addCompany}
                        disabled={savingCompany}
                        className="w-full font-semibold"
                      >
                        {savingCompany ? "Adding..." : "Add Company"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {companiesLoading ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))}
                </div>
              ) : filteredCompanies.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card/40 px-4 py-14 text-center text-sm text-muted-foreground">
                  {companies.length === 0 ? "No companies found" : "No companies match your search"}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {filteredCompanies.map((company) => (
                    <div
                      key={company.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        <CompanyLogo
                          name={company.name}
                          logoUrl={company.logo_url}
                          website={company.website}
                          size="md"
                        />
                        <div className="min-w-0 space-y-1">
                          <h3 className="truncate font-semibold">{company.name}</h3>
                          <p className="truncate text-xs text-muted-foreground">
                            Slug: {company.slug}
                          </p>
                          {company.website && (
                            <a
                              href={company.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex max-w-full items-center gap-1 text-xs text-primary hover:underline"
                            >
                              <span className="truncate">{company.website}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${company.name}`}
                        onClick={() =>
                          setConfirmState({
                            type: "delete-company",
                            id: company.id,
                            title: "Delete this company?",
                            description: `"${company.name}" will be removed. Its reviews and placed students will also be deleted. This cannot be undone.`,
                            confirmLabel: "Delete company",
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            {/* ---------------- Placements ---------------- */}
            <TabsContent value="placements" className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    type="search"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder="Search students, batch, company"
                    aria-label="Search placed students"
                    className="h-10 w-full pl-9 sm:w-80"
                  />
                </div>

                <Dialog open={studentDialogOpen} onOpenChange={setStudentDialogOpen}>
                  <Button
                    onClick={() => setStudentDialogOpen(true)}
                    className="gap-2 font-semibold"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Student
                  </Button>
                  <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Add Placed Student</DialogTitle>
                      <DialogDescription>
                        This student will appear in placement statistics.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="student-company">
                          Company <span className="text-destructive">*</span>
                        </Label>
                        <Select
                          value={newStudent.company_id}
                          onValueChange={(value) => {
                            setNewStudent((prev) => ({ ...prev, company_id: value }));
                            setStudentErrors((prev) => ({ ...prev, company_id: "" }));
                          }}
                        >
                          <SelectTrigger
                            id="student-company"
                            aria-invalid={Boolean(studentErrors.company_id)}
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
                        <FieldError message={studentErrors.company_id} />
                      </div>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor="student-name">
                            Student name <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="student-name"
                            value={newStudent.student_name}
                            onChange={(e) => {
                              setNewStudent((prev) => ({
                                ...prev,
                                student_name: e.target.value,
                              }));
                              setStudentErrors((prev) => ({ ...prev, student_name: "" }));
                            }}
                            placeholder="John Doe"
                            aria-invalid={Boolean(studentErrors.student_name)}
                          />
                          <FieldError message={studentErrors.student_name} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="student-batch">
                            Batch <span className="text-destructive">*</span>
                          </Label>
                          <Input
                            id="student-batch"
                            value={newStudent.batch}
                            onChange={(e) => {
                              setNewStudent((prev) => ({ ...prev, batch: e.target.value }));
                              setStudentErrors((prev) => ({ ...prev, batch: "" }));
                            }}
                            placeholder="2024"
                            aria-invalid={Boolean(studentErrors.batch)}
                          />
                          <FieldError message={studentErrors.batch} />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="student-role">Role</Label>
                          <Input
                            id="student-role"
                            value={newStudent.role}
                            onChange={(e) =>
                              setNewStudent((prev) => ({ ...prev, role: e.target.value }))
                            }
                            placeholder="Software Engineer"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="student-package">Package</Label>
                          <Input
                            id="student-package"
                            value={newStudent.package}
                            onChange={(e) =>
                              setNewStudent((prev) => ({ ...prev, package: e.target.value }))
                            }
                            placeholder="12 LPA"
                          />
                        </div>
                        <div className="space-y-2 sm:col-span-2">
                          <Label htmlFor="student-linkedin">LinkedIn URL</Label>
                          <Input
                            id="student-linkedin"
                            value={newStudent.linkedin_url}
                            onChange={(e) =>
                              setNewStudent((prev) => ({
                                ...prev,
                                linkedin_url: e.target.value,
                              }))
                            }
                            placeholder="https://linkedin.com/in/..."
                          />
                        </div>
                      </div>
                      <Button
                        onClick={addPlacedStudent}
                        disabled={savingStudent}
                        className="w-full font-semibold"
                      >
                        {savingStudent ? "Adding..." : "Add Student"}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              {studentsLoading ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-24 w-full rounded-xl" />
                  ))}
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card/40 px-4 py-14 text-center text-sm text-muted-foreground">
                  {placedStudents.length === 0
                    ? "No placed student records found"
                    : "No students match your search"}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {filteredStudents.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-card p-4"
                    >
                      <div className="min-w-0 space-y-1">
                        <h3 className="truncate font-semibold">{student.student_name}</h3>
                        <p className="truncate text-xs text-muted-foreground">
                          {student.companies?.name || "Unknown company"} • Batch{" "}
                          {student.batch}
                          {student.role ? ` • ${student.role}` : ""}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {student.package && (
                            <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                              {student.package}
                            </span>
                          )}
                          {student.linkedin_url && (
                            <a
                              href={student.linkedin_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                            >
                              <Linkedin className="h-3 w-3" aria-hidden="true" />
                              LinkedIn
                            </a>
                          )}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 shrink-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${student.student_name}`}
                        onClick={() =>
                          setConfirmState({
                            type: "delete-student",
                            id: student.id,
                            title: "Delete this student record?",
                            description: `"${student.student_name}" will be removed from placement statistics. This cannot be undone.`,
                            confirmLabel: "Delete student",
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* ---------------- Review Detail Dialog ---------------- */}
      <Dialog
        open={selectedReview !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedReview(null);
        }}
      >
        <DialogContent className="max-h-[92vh] gap-0 overflow-hidden p-0 sm:max-w-3xl">
          <DialogHeader className="space-y-1 border-b border-border px-5 py-4 pr-12">
            <DialogTitle className="flex flex-wrap items-center gap-2 text-lg">
              {selectedReview?.companies?.name || "Review"}
              <span
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                  selectedReview?.review_type === "placement"
                    ? "border-primary/25 bg-primary/10 text-primary"
                    : "border-border bg-secondary text-secondary-foreground",
                )}
              >
                {selectedReview?.review_type === "placement"
                  ? "Placement"
                  : "Work experience"}
              </span>
            </DialogTitle>
            <DialogDescription>
              {selectedReview?.position_applied_for || "No role specified"}
              {selectedReview?.batch ? ` • Batch ${selectedReview.batch}` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[60vh] overflow-y-auto p-5">
            {detailsLoading ? (
              <div className="space-y-3" aria-hidden="true">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-32 w-full rounded-xl" />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {/* Left: submission details */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Submission details
                  </h3>
                  <dl className="space-y-2 rounded-xl border border-border bg-secondary/30 p-4 text-sm">
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Author</dt>
                      <dd className="min-w-0 truncate text-right font-medium">
                        {selectedReview?.is_anonymous
                          ? "Anonymous"
                          : selectedProfile?.full_name || "Unknown"}
                      </dd>
                    </div>
                    {!selectedReview?.is_anonymous && selectedProfile?.email && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Email</dt>
                        <dd className="min-w-0 truncate text-right font-medium">
                          {selectedProfile.email}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Submitted</dt>
                      <dd className="text-right font-medium">
                        {selectedReview
                          ? new Date(selectedReview.created_at).toLocaleDateString()
                          : ""}
                      </dd>
                    </div>
                    {selectedReview?.timeline && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Timeline</dt>
                        <dd className="min-w-0 text-right font-medium">
                          {selectedReview.timeline}
                        </dd>
                      </div>
                    )}
                    {selectedReview?.ctc_stipend && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">CTC / Stipend</dt>
                        <dd className="min-w-0 text-right font-medium">
                          {selectedReview.ctc_stipend}
                        </dd>
                      </div>
                    )}
                    {selectedReview?.final_offer_status && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-muted-foreground">Offer status</dt>
                        <dd>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.5 text-xs font-semibold",
                              offerStatusClass(selectedReview.final_offer_status),
                            )}
                          >
                            {selectedReview.final_offer_status}
                          </span>
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <dt className="text-muted-foreground">Status</dt>
                      <dd>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-xs font-semibold capitalize",
                            selectedReview ? statusTone[selectedReview.status] : "",
                          )}
                        >
                          {selectedReview?.status}
                        </span>
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Right: content preview */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {selectedReview?.review_type === "placement"
                      ? `Placement rounds (${rounds.length})`
                      : "Work experience details"}
                  </h3>

                  {selectedReview?.review_type === "placement" ? (
                    rounds.length > 0 ? (
                      <div className="space-y-3">
                        {rounds.map((round) => (
                          <div
                            key={round.id}
                            className="rounded-xl border border-border bg-secondary/30 p-3.5 text-sm"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <p className="font-semibold">
                                {round.round_order}. {getRoundTypeLabel(round.round_type)}
                              </p>
                              {round.pass_status && (
                                <span
                                  className={cn(
                                    "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                                    passStatusClass(round.pass_status),
                                  )}
                                >
                                  {getPassStatusLabel(round.pass_status)}
                                </span>
                              )}
                            </div>
                            {round.round_name && (
                              <p className="mt-0.5 text-muted-foreground">{round.round_name}</p>
                            )}
                            {typeof round.difficulty === "number" && (
                              <div className="mt-2 flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">Difficulty</span>
                                <RatingDisplay value={round.difficulty} />
                                <span className="text-xs text-muted-foreground">
                                  {round.difficulty}/5
                                </span>
                              </div>
                            )}
                            <div className="mt-2.5 space-y-2 text-xs leading-relaxed sm:text-sm">
                              {round.topics_covered && (
                                <p className="whitespace-pre-line">
                                  <span className="font-medium text-foreground">Topics: </span>
                                  <span className="text-muted-foreground">
                                    {round.topics_covered}
                                  </span>
                                </p>
                              )}
                              {round.sections && (
                                <p className="whitespace-pre-line">
                                  <span className="font-medium text-foreground">Sections: </span>
                                  <span className="text-muted-foreground">
                                    {round.sections}
                                  </span>
                                </p>
                              )}
                              {round.tips && (
                                <p className="whitespace-pre-line">
                                  <span className="font-medium text-foreground">Tips: </span>
                                  <span className="text-muted-foreground">{round.tips}</span>
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-xl border border-dashed border-border bg-card/40 px-4 py-8 text-center text-sm text-muted-foreground">
                        No round details found for this placement review.
                      </p>
                    )
                  ) : workDetails ? (
                    <div className="space-y-3 rounded-xl border border-border bg-secondary/30 p-3.5 text-sm">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs text-muted-foreground">Job title</p>
                          <p className="font-semibold">{workDetails.job_title}</p>
                        </div>
                        {workDetails.department && (
                          <div>
                            <p className="text-xs text-muted-foreground">Department</p>
                            <p className="font-semibold">{workDetails.department}</p>
                          </div>
                        )}
                      </div>

                      {(typeof workDetails.work_life_balance === "number" ||
                        typeof workDetails.culture_rating === "number") && (
                        <div className="grid grid-cols-2 gap-3">
                          {typeof workDetails.work_life_balance === "number" && (
                            <div className="rounded-lg border border-border bg-card p-2.5">
                              <p className="text-xs text-muted-foreground">Work-life balance</p>
                              <p className="mt-1 text-sm font-bold text-primary">
                                {workDetails.work_life_balance}/5 ·{" "}
                                <span className="font-medium text-muted-foreground">
                                  {ratingLabel(workDetails.work_life_balance)}
                                </span>
                              </p>
                              <div className="mt-1.5">
                                <RatingDisplay value={workDetails.work_life_balance} />
                              </div>
                            </div>
                          )}
                          {typeof workDetails.culture_rating === "number" && (
                            <div className="rounded-lg border border-border bg-card p-2.5">
                              <p className="text-xs text-muted-foreground">Culture rating</p>
                              <p className="mt-1 text-sm font-bold text-primary">
                                {workDetails.culture_rating}/5 ·{" "}
                                <span className="font-medium text-muted-foreground">
                                  {ratingLabel(workDetails.culture_rating)}
                                </span>
                              </p>
                              <div className="mt-1.5">
                                <RatingDisplay value={workDetails.culture_rating} />
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {workDetails.learning_opportunities && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Learning opportunities
                          </p>
                          <p className="mt-1 whitespace-pre-line text-muted-foreground">
                            {workDetails.learning_opportunities}
                          </p>
                        </div>
                      )}
                      {workDetails.growth_prospects && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Growth prospects
                          </p>
                          <p className="mt-1 whitespace-pre-line text-muted-foreground">
                            {workDetails.growth_prospects}
                          </p>
                        </div>
                      )}
                      <div className="grid gap-3 sm:grid-cols-2">
                        {workDetails.pros && (
                          <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] p-2.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
                              Pros
                            </p>
                            <p className="mt-1 whitespace-pre-line text-muted-foreground">
                              {workDetails.pros}
                            </p>
                          </div>
                        )}
                        {workDetails.cons && (
                          <div className="rounded-lg border border-red-500/20 bg-red-500/[0.06] p-2.5">
                            <p className="text-xs font-semibold uppercase tracking-wide text-red-300">
                              Cons
                            </p>
                            <p className="mt-1 whitespace-pre-line text-muted-foreground">
                              {workDetails.cons}
                            </p>
                          </div>
                        )}
                      </div>
                      {workDetails.overall_experience && (
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            Overall experience
                          </p>
                          <p className="mt-1 whitespace-pre-line text-muted-foreground">
                            {workDetails.overall_experience}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-dashed border-border bg-card/40 px-4 py-8 text-center text-sm text-muted-foreground">
                      No work experience details found for this review.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSelectedReview(null)}
              className="border-border sm:w-auto"
            >
              Close
            </Button>

            {selectedReview?.status === "pending" ? (
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button
                  type="button"
                  variant="destructive"
                  disabled={updatingReview}
                  className="gap-2"
                  onClick={() =>
                    selectedReview &&
                    setConfirmState({
                      type: "reject-review",
                      id: selectedReview.id,
                      title: "Reject this review?",
                      description:
                        "The author will not see this review on the site. You can review it again from the Rejected tab.",
                      confirmLabel: "Reject review",
                    })
                  }
                >
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Reject
                </Button>
                <Button
                  type="button"
                  disabled={updatingReview}
                  className="gap-2 font-semibold"
                  onClick={() => selectedReview && updateReviewStatus(selectedReview.id, "approved")}
                >
                  <CheckCircle className="h-4 w-4" aria-hidden="true" />
                  {updatingReview ? "Updating..." : "Approve"}
                </Button>
              </div>
            ) : (
              <span className="text-xs text-muted-foreground">
                This review is already {selectedReview?.status}.
              </span>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* ---------------- Confirm destructive action ---------------- */}
      <AlertDialog
        open={confirmState !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmState(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmState?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmState?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {confirmState?.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
