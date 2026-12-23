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
import { cn } from "@/lib/utils";
import {
  average,
  difficultyLabel,
  formatDate,
  getRoundTypeLabel,
  offerStatusClass,
  passStatusClass,
  getPassStatusLabel,
} from "@/lib/review-utils";
import {
  ArrowLeft,
  Banknote,
  Briefcase,
  CalendarDays,
  Clock,
  GraduationCap,
  Layers,
  Lightbulb,
  ListChecks,
  PenLine,
  Target,
  User,
} from "lucide-react";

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

type Review = {
  id: string;
  position_applied_for: string | null;
  batch: string | null;
  timeline: string | null;
  ctc_stipend: string | null;
  final_offer_status: string | null;
  is_anonymous: boolean | null;
  created_at: string;
  profiles:
    | { full_name: string | null }
    | { full_name: string | null }[]
    | null;
  placement_rounds: Round[] | null;
};

const getAuthorName = (review: Review) => {
  if (review.is_anonymous) return "Anonymous";
  const profile = Array.isArray(review.profiles) ? review.profiles[0] : review.profiles;
  return profile?.full_name || "CET MCA Student";
};

const getRounds = (review: Review): Round[] =>
  [...(review.placement_rounds ?? [])].sort((a, b) => a.round_order - b.round_order);

const getAvgDifficulty = (review: Review) => {
  const values = getRounds(review)
    .map((r) => r.difficulty)
    .filter((d): d is number => typeof d === "number" && d >= 1 && d <= 5);
  return average(values);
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

export default function PlacementReviews() {
  const { slug } = useParams();
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<Tables<"companies"> | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [batchFilter, setBatchFilter] = useState("all");
  const [offerFilter, setOfferFilter] = useState("all");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "hardest">("newest");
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
        .select(`*, profiles(full_name), placement_rounds(*)`)
        .eq("company_id", companyData.id)
        .eq("review_type", "placement")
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

  const offerStatuses = useMemo(
    () =>
      Array.from(
        new Set(
          reviews
            .map((r) => r.final_offer_status)
            .filter((s): s is string => Boolean(s)),
        ),
      ).sort(),
    [reviews],
  );

  const filteredReviews = useMemo(() => {
    const list = reviews.filter((review) => {
      if (batchFilter !== "all" && review.batch !== batchFilter) return false;
      if (offerFilter !== "all" && review.final_offer_status !== offerFilter) return false;
      if (difficultyFilter !== "all") {
        const avg = getAvgDifficulty(review);
        if (avg === 0 || avg < Number(difficultyFilter)) return false;
      }
      return true;
    });

    if (sortBy === "oldest") {
      return [...list].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );
    }
    if (sortBy === "hardest") {
      return [...list].sort((a, b) => getAvgDifficulty(b) - getAvgDifficulty(a));
    }
    return [...list].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }, [reviews, batchFilter, offerFilter, difficultyFilter, sortBy]);

  const hasFilters =
    batchFilter !== "all" || offerFilter !== "all" || difficultyFilter !== "all";

  const clearFilters = () => {
    setBatchFilter("all");
    setOfferFilter("all");
    setDifficultyFilter("all");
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

  const selectedRounds = selectedReview ? getRounds(selectedReview) : [];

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
              <Link to={`/write/placement?company=${encodeURIComponent(company.slug)}`}>
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Add Review
              </Link>
            </Button>
          </div>

          {/* Company header with section tabs */}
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
                  Placement Process • {reviews.length}{" "}
                  {reviews.length === 1 ? "review" : "reviews"}
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-lg border border-border bg-secondary/40 p-1">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
                Placement
              </span>
              <Link
                to={`/company/${slug}/work`}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <Briefcase className="h-4 w-4" aria-hidden="true" />
                Work
              </Link>
            </div>
          </div>

          {reviews.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 px-4 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-secondary/60 text-primary">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="space-y-1">
                <p className="font-semibold">No placement reviews yet</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Be the first to share your interview experience for {company.name}.
                </p>
              </div>
              <Button asChild className="mt-1 gap-2">
                <Link to={`/write/placement?company=${encodeURIComponent(company.slug)}`}>
                  <PenLine className="h-4 w-4" aria-hidden="true" />
                  Write Placement Review
                </Link>
              </Button>
            </div>
          ) : (
            <>
              {/* Filters */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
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

                <Select value={offerFilter} onValueChange={setOfferFilter}>
                  <SelectTrigger aria-label="Filter by offer status" className="bg-card">
                    <SelectValue placeholder="Offer status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All offer statuses</SelectItem>
                    {offerStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
                  <SelectTrigger aria-label="Filter by minimum difficulty" className="bg-card">
                    <SelectValue placeholder="Difficulty" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Any difficulty</SelectItem>
                    <SelectItem value="2">Difficulty 2+</SelectItem>
                    <SelectItem value="3">Difficulty 3+</SelectItem>
                    <SelectItem value="4">Difficulty 4+</SelectItem>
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
                    <SelectItem value="hardest">Hardest first</SelectItem>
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
                    Try a different batch, offer status, or difficulty level.
                  </p>
                  <Button variant="outline" size="sm" onClick={clearFilters} className="border-border text-primary">
                    Clear filters
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredReviews.map((review) => {
                    const rounds = getRounds(review);
                    const avgDifficulty = getAvgDifficulty(review);
                    return (
                      <article
                        key={review.id}
                        className="rounded-2xl border border-border bg-card p-4 transition-colors duration-200 hover:border-primary/35 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <h2 className="text-lg font-bold leading-tight sm:text-xl">
                              {review.position_applied_for || "Placement Process"}
                            </h2>
                            <p className="text-xs text-muted-foreground">
                              Posted {formatDate(review.created_at)}
                            </p>
                          </div>
                          {review.final_offer_status && (
                            <span
                              className={cn(
                                "inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
                                offerStatusClass(review.final_offer_status),
                              )}
                            >
                              {review.final_offer_status}
                            </span>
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
                          <MetaChip icon={Layers}>
                            {rounds.length} {rounds.length === 1 ? "round" : "rounds"}
                          </MetaChip>
                        </div>

                        {rounds.length > 0 && (
                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            {rounds.slice(0, 3).map((round) => (
                              <span
                                key={round.id}
                                className="rounded-md border border-border bg-secondary/40 px-2 py-1 text-[11px] font-medium text-muted-foreground"
                              >
                                {getRoundTypeLabel(round.round_type)}
                              </span>
                            ))}
                            {rounds.length > 3 && (
                              <span className="text-[11px] text-muted-foreground">
                                +{rounds.length - 3} more
                              </span>
                            )}
                          </div>
                        )}

                        <div className="mt-4 flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-muted-foreground">Avg difficulty</span>
                            {avgDifficulty > 0 ? (
                              <>
                                <RatingDisplay value={avgDifficulty} />
                                <span className="text-xs font-medium text-muted-foreground">
                                  {avgDifficulty.toFixed(1)}/5 · {difficultyLabel(Math.round(avgDifficulty))}
                                </span>
                              </>
                            ) : (
                              <span className="text-xs text-muted-foreground">Not rated</span>
                            )}
                          </div>
                          <Button
                            onClick={() => setSelectedReview(review)}
                            variant="outline"
                            size="sm"
                            className="gap-2 border-border hover:border-primary/50"
                            aria-label={`View round details for ${review.position_applied_for || "placement process"}`}
                          >
                            <ListChecks className="h-4 w-4" aria-hidden="true" />
                            View round details
                          </Button>
                        </div>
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
                {selectedReview?.position_applied_for || "Placement"} · Round details
              </DialogTitle>
              <DialogDescription>
                {company.name}
                {selectedReview?.batch ? ` • Batch ${selectedReview.batch}` : ""} •{" "}
                {selectedRounds.length} {selectedRounds.length === 1 ? "round" : "rounds"}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-1">
              {selectedRounds.length === 0 && (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No round details found for this review.
                </p>
              )}

              {selectedRounds.map((round) => (
                <div
                  key={round.id}
                  className="rounded-xl border border-border bg-secondary/30 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-sm font-bold text-primary">
                        {round.round_order}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold leading-tight">
                          {getRoundTypeLabel(round.round_type)}
                        </p>
                        {round.round_name && (
                          <p className="mt-0.5 text-sm text-muted-foreground">
                            {round.round_name}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {round.pass_status && (
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold",
                            passStatusClass(round.pass_status),
                          )}
                        >
                          {getPassStatusLabel(round.pass_status)}
                        </span>
                      )}
                    </div>
                  </div>

                  {typeof round.difficulty === "number" && (
                    <div className="mt-3 flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Difficulty</span>
                      <RatingDisplay value={round.difficulty} />
                      <span className="text-xs font-medium text-muted-foreground">
                        {round.difficulty}/5 · {difficultyLabel(round.difficulty)}
                      </span>
                    </div>
                  )}

                  <div className="mt-3 space-y-3 text-sm">
                    {round.topics_covered && (
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          <Target className="h-3.5 w-3.5" aria-hidden="true" />
                          Topics covered
                        </p>
                        <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">
                          {round.topics_covered}
                        </p>
                      </div>
                    )}
                    {round.sections && (
                      <div>
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                          {round.round_type === "coding" ? "Questions asked" : "Sections"}
                        </p>
                        <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">
                          {round.sections}
                        </p>
                      </div>
                    )}
                    {round.tips && (
                      <div className="rounded-lg border border-primary/20 bg-primary/[0.06] p-3">
                        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-primary">
                          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                          Tips
                        </p>
                        <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">
                          {round.tips}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
