import { useEffect, useMemo, useState, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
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
import { CompanyLogo } from "@/components/CompanyLogo";
import { RatingDisplay } from "@/components/RatingDisplay";
import { formatDate, ratingLabel } from "@/lib/review-utils";
import {
  ArrowLeft,
  Banknote,
  Briefcase,
  CalendarDays,
  Clock,
  GraduationCap,
  PenLine,
  ThumbsDown,
  ThumbsUp,
  TrendingUp,
  User,
} from "lucide-react";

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

type Review = {
  id: string;
  position_applied_for: string | null;
  batch: string | null;
  timeline: string | null;
  ctc_stipend: string | null;
  is_anonymous: boolean | null;
  created_at: string;
  profiles:
    | { full_name: string | null }
    | { full_name: string | null }[]
    | null;
  work_experience_details: WorkDetails | WorkDetails[] | null;
};

const getAuthorName = (review: Review) => {
  if (review.is_anonymous) return "Anonymous";
  const profile = Array.isArray(review.profiles) ? review.profiles[0] : review.profiles;
  return profile?.full_name || "CET MCA Student";
};

const getDetails = (review: Review): WorkDetails | null => {
  const details = review.work_experience_details;
  if (!details) return null;
  return Array.isArray(details) ? details[0] ?? null : details;
};

const getOverallRating = (review: Review) => {
  const details = getDetails(review);
  if (!details) return 0;
  const values = [details.work_life_balance, details.culture_rating].filter(
    (v): v is number => typeof v === "number",
  );
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
};

const MetaChip = ({
  icon: Icon,
  children,
}: {
  icon: typeof User;
  children: React.ReactNode;
}) => (
  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-xs text-muted-foreground">
    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
    <span className="truncate">{children}</span>
  </span>
);

const ListSkeleton = () => (
  <div className="space-y-4" aria-hidden="true">
    {Array.from({ length: 3 }).map((_, i) => (
      <div key={i} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-6 w-20 rounded-full" />
          <Skeleton className="h-6 w-28 rounded-full" />
        </div>
        <Skeleton className="h-10 w-full rounded-md" />
      </div>
    ))}
  </div>
);

export default function WorkReviews() {
  const { slug } = useParams();
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<Tables<"companies"> | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [batchFilter, setBatchFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest">("newest");
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);

    const { data: companyData } = await supabase
      .from("companies")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();

    if (companyData) {
      setCompany(companyData);
      const { data: reviewsData } = await supabase
        .from("reviews")
        .select(`*, profiles(full_name), work_experience_details(*)`)
        .eq("company_id", companyData.id)
        .eq("review_type", "work_experience")
        .eq("status", "approved")
        .order("created_at", { ascending: false });

      if (reviewsData) setReviews(reviewsData as unknown as Review[]);
    } else {
      setCompany(null);
    }

    setLoading(false);
  }, [slug]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const batches = useMemo(
    () =>
      Array.from(new Set(reviews.map((r) => r.batch).filter((b): b is string => Boolean(b))))
        .sort()
        .reverse(),
    [reviews],
  );

  const filteredReviews = useMemo(() => {
    const list = reviews.filter((review) => {
      if (batchFilter !== "all" && review.batch !== batchFilter) return false;
      if (ratingFilter !== "all") {
        const rating = getOverallRating(review);
        if (rating === 0 || rating < Number(ratingFilter)) return false;
      }
      return true;
    });

    if (sortBy === "oldest") {
      return [...list].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
    }
    if (sortBy === "highest") {
      return [...list].sort((a, b) => getOverallRating(b) - getOverallRating(a));
    }
    return [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }, [reviews, batchFilter, ratingFilter, sortBy]);

  const hasFilters = batchFilter !== "all" || ratingFilter !== "all";

  const clearFilters = () => {
    setBatchFilter("all");
    setRatingFilter("all");
    setSortBy("newest");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto py-8 md:py-10">
          <div className="mx-auto max-w-4xl space-y-6">
            <Skeleton className="h-9 w-32" />
            <div className="flex items-center gap-4">
              <Skeleton className="h-11 w-11 rounded-lg" />
              <div className="space-y-2">
                <Skeleton className="h-7 w-40" />
                <Skeleton className="h-4 w-56" />
              </div>
            </div>
            <ListSkeleton />
          </div>
        </main>
      </div>
    );
  }

  if (!company) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto py-16">
          <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-border bg-card px-6 py-12 text-center">
            <h1 className="text-xl font-bold">Company not found</h1>
            <p className="text-sm text-muted-foreground">
              This company does not exist or was removed.
            </p>
            <Button asChild variant="outline" className="border-border">
              <Link to="/companies">Back to Companies</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const selectedDetails = selectedReview ? getDetails(selectedReview) : null;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto py-8 md:py-10">
        <div className="mx-auto max-w-4xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="max-w-full gap-2 border-border hover:border-primary/50"
            >
              <Link to={`/company/${slug}`}>
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Back to {company.name}</span>
              </Link>
            </Button>
            <Button asChild size="sm" className="gap-1.5 font-semibold">
              <Link to={`/write/work?company=${encodeURIComponent(company.slug)}`}>
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Add Review
              </Link>
            </Button>
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-3 sm:gap-4">
              <CompanyLogo
                name={company.name}
                logoUrl={company.logo_url}
                website={company.website}
                size="md"
              />
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold tracking-tight sm:text-2xl md:text-3xl">
                  {company.name}
                </h1>
                <p className="text-sm text-muted-foreground">
                  Work Experience • {reviews.length}{" "}
                  {reviews.length === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-border bg-secondary/40 p-1">
              <Link
                to={`/company/${slug}/placement`}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Placement
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                Work
              </span>
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-4 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-secondary/60 text-primary">
                <Briefcase className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="font-semibold">No work experience reviews yet</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Be the first to share your work experience at {company.name}.
                </p>
              </div>
              <Button asChild className="mt-1 gap-2">
                <Link to={`/write/work?company=${encodeURIComponent(company.slug)}`}>
                  <PenLine className="h-4 w-4" aria-hidden="true" />
                  Write Work Review
                </Link>
              </Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <Select value={batchFilter} onValueChange={setBatchFilter}>
                  <SelectTrigger aria-label="Filter by batch" className="bg-card">
                    <SelectValue placeholder="Batch" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All batches</SelectItem>
                    {batches.map((batch) => (
                      <SelectItem key={batch} value={batch}>
                        Batch {batch}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={ratingFilter} onValueChange={setRatingFilter}>
                  <SelectTrigger aria-label="Filter by minimum rating" className="bg-card">
                    <SelectValue placeholder="Rating" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any rating</SelectItem>
                    <SelectItem value="3">Rating 3+</SelectItem>
                    <SelectItem value="4">Rating 4+</SelectItem>
                    <SelectItem value="4.5">Rating 4.5+</SelectItem>
                  </SelectContent>
                </Select>

                <Select
                  value={sortBy}
                  onValueChange={(value) => setSortBy(value as typeof sortBy)}
                >
                  <SelectTrigger aria-label="Sort reviews" className="bg-card">
                    <SelectValue placeholder="Sort" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="newest">Newest first</SelectItem>
                    <SelectItem value="oldest">Oldest first</SelectItem>
                    <SelectItem value="highest">Highest rated</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  Showing {filteredReviews.length} of {reviews.length}{" "}
                  {reviews.length === 1 ? "review" : "reviews"}
                </p>
                {hasFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    className="text-primary hover:bg-primary/10"
                  >
                    Clear filters
                  </Button>
                )}
              </div>

              {filteredReviews.length === 0 ? (
                <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-4 py-12 text-center">
                  <p className="font-semibold">No reviews match your filters</p>
                  <p className="text-sm text-muted-foreground">
                    Try a different batch or rating level.
                  </p>
                  <Button variant="outline" size="sm" onClick={clearFilters} className="border-border text-primary">
                    Clear filters
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReviews.map((review) => {
                    const details = getDetails(review);
                    const title = review.position_applied_for || details?.job_title || "Work Experience";
                    const overall = getOverallRating(review);
                    return (
                      <article
                        key={review.id}
                        className="rounded-2xl border border-border bg-card p-4 transition-colors duration-200 hover:border-primary/35 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <h2 className="text-lg font-bold leading-tight sm:text-xl">{title}</h2>
                            {details?.job_title && details.job_title !== title && (
                              <p className="text-sm text-muted-foreground">
                                {details.job_title}
                                {details.department ? ` · ${details.department}` : ""}
                              </p>
                            )}
                            <p className="text-xs text-muted-foreground">
                              Posted {formatDate(review.created_at)}
                            </p>
                          </div>
                          {overall > 0 && (
                            <div className="flex shrink-0 items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1">
                              <RatingDisplay value={overall} />
                              <span className="text-xs font-bold text-primary">
                                {overall.toFixed(1)}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="mt-3 flex flex-wrap gap-2">
                          <MetaChip icon={User}>{getAuthorName(review)}</MetaChip>
                          {review.batch && (
                            <MetaChip icon={GraduationCap}>Batch {review.batch}</MetaChip>
                          )}
                          {review.timeline && (
                            <MetaChip icon={CalendarDays}>{review.timeline}</MetaChip>
                          )}
                          {review.ctc_stipend && (
                            <MetaChip icon={Banknote}>
                              <span className="font-medium text-primary">{review.ctc_stipend}</span>
                            </MetaChip>
                          )}
                        </div>

                        {details && (
                          <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                              {typeof details.work_life_balance === "number" && (
                                <span className="inline-flex items-center gap-2">
                                  <span className="text-muted-foreground">Balance</span>
                                  <RatingDisplay value={details.work_life_balance} label="Work-life balance" />
                                </span>
                              )}
                              {typeof details.culture_rating === "number" && (
                                <span className="inline-flex items-center gap-2">
                                  <span className="text-muted-foreground">Culture</span>
                                  <RatingDisplay value={details.culture_rating} label="Culture" />
                                </span>
                              )}
                            </div>
                            <Button
                              onClick={() => setSelectedReview(review)}
                              variant="outline"
                              size="sm"
                              className="gap-2 border-border hover:border-primary/50"
                              aria-label={`View experience details for ${title}`}
                            >
                              <Clock className="h-4 w-4" aria-hidden="true" />
                              View experience details
                            </Button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <Dialog
          open={selectedReview !== null}
          onOpenChange={(open) => {
            if (!open) setSelectedReview(null);
          }}
        >
          <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle className="pr-6">
                {selectedReview?.position_applied_for || selectedDetails?.job_title || "Work Experience"}
              </DialogTitle>
              <DialogDescription>
                {company.name}
                {selectedReview?.batch ? ` • Batch ${selectedReview.batch}` : ""}
              </DialogDescription>
            </DialogHeader>

            {!selectedDetails ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No work experience details found for this review.
              </p>
            ) : (
              <div className="space-y-4 py-1">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="rounded-lg border border-border bg-secondary/30 p-3">
                    <p className="text-xs font-medium text-muted-foreground">Job title</p>
                    <p className="mt-1 text-sm font-semibold">{selectedDetails.job_title}</p>
                  </div>
                  {selectedDetails.department && (
                    <div className="rounded-lg border border-border bg-secondary/30 p-3">
                      <p className="text-xs font-medium text-muted-foreground">Department</p>
                      <p className="mt-1 text-sm font-semibold">{selectedDetails.department}</p>
                    </div>
                  )}
                </div>

                {(typeof selectedDetails.work_life_balance === "number" ||
                  typeof selectedDetails.culture_rating === "number") && (
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {typeof selectedDetails.work_life_balance === "number" && (
                      <div className="rounded-lg border border-border bg-secondary/30 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Work-life balance
                          </p>
                          <span className="text-xs font-bold text-primary">
                            {selectedDetails.work_life_balance}/5
                          </span>
                        </div>
                        <div className="mt-2">
                          <RatingDisplay
                            value={selectedDetails.work_life_balance}
                            label="Work-life balance"
                          />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {ratingLabel(selectedDetails.work_life_balance)}
                        </p>
                      </div>
                    )}
                    {typeof selectedDetails.culture_rating === "number" && (
                      <div className="rounded-lg border border-border bg-secondary/30 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-medium text-muted-foreground">
                            Company culture
                          </p>
                          <span className="text-xs font-bold text-primary">
                            {selectedDetails.culture_rating}/5
                          </span>
                        </div>
                        <div className="mt-2">
                          <RatingDisplay
                            value={selectedDetails.culture_rating}
                            label="Culture rating"
                          />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {ratingLabel(selectedDetails.culture_rating)}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {selectedDetails.learning_opportunities && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Learning opportunities
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                      {selectedDetails.learning_opportunities}
                    </p>
                  </div>
                )}

                {selectedDetails.growth_prospects && (
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                      Growth prospects
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                      {selectedDetails.growth_prospects}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {selectedDetails.pros && (
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] p-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-300">
                        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                        Pros
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                        {selectedDetails.pros}
                      </p>
                    </div>
                  )}
                  {selectedDetails.cons && (
                    <div className="rounded-lg border border-red-500/20 bg-red-500/[0.06] p-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-red-300">
                        <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                        Cons
                      </p>
                      <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                        {selectedDetails.cons}
                      </p>
                    </div>
                  )}
                </div>

                {selectedDetails.overall_experience && (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Overall experience
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-foreground/90">
                      {selectedDetails.overall_experience}
                    </p>
                  </div>
                )}
              </div>
            )}
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
