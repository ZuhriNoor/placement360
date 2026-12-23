import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  MessageSquareText,
  PenLine,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { CompanyLogo } from "@/components/CompanyLogo";
import { PlacedStudentsList } from "@/components/PlacedStudentsList";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

const DetailSkeleton = () => (
  <div className="mx-auto max-w-4xl space-y-6" aria-hidden="true">
    <div className="flex items-center justify-between">
      <Skeleton className="h-9 w-32" />
      <Skeleton className="h-9 w-32" />
    </div>
    <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6 sm:flex-row">
      <Skeleton className="h-16 w-16 rounded-xl md:h-20 md:w-20" />
      <div className="flex-1 space-y-3">
        <Skeleton className="h-7 w-48" />
        <Skeleton className="h-4 w-full max-w-lg" />
        <Skeleton className="h-4 w-32" />
      </div>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <Skeleton className="h-44 rounded-xl" />
      <Skeleton className="h-44 rounded-xl" />
    </div>
  </div>
);

const CompanyDetail = () => {
  const { slug } = useParams();
  const [company, setCompany] = useState<Tables<"companies"> | null>(null);
  const [reviewCounts, setReviewCounts] = useState({ placement: 0, work_experience: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchCompany = async () => {
      setLoading(true);
      const { data: companyData } = await supabase
        .from("companies")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (cancelled) return;

      if (companyData) {
        setCompany(companyData);

        const { data: reviews } = await supabase
          .from("reviews")
          .select("review_type")
          .eq("company_id", companyData.id)
          .eq("status", "approved");

        if (!cancelled && reviews) {
          setReviewCounts({
            placement: reviews.filter((r) => r.review_type === "placement").length,
            work_experience: reviews.filter((r) => r.review_type === "work_experience").length,
          });
        }
      } else {
        setCompany(null);
      }

      if (!cancelled) setLoading(false);
    };

    fetchCompany();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="container mx-auto py-8 md:py-10">
          <DetailSkeleton />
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
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-secondary text-muted-foreground">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h1 className="text-xl font-bold">Company not found</h1>
              <p className="text-sm text-muted-foreground">
                The company you are looking for does not exist or was removed.
              </p>
            </div>
            <Button asChild variant="outline" className="border-border hover:border-primary/50">
              <Link to="/companies">Back to Companies</Link>
            </Button>
          </div>
        </main>
      </div>
    );
  }

  const totalReviews = reviewCounts.placement + reviewCounts.work_experience;
  const writeParams = `?company=${encodeURIComponent(company.slug)}`;

  const reviewSections = [
    {
      to: `/company/${slug}/placement`,
      title: "Placement Process",
      description:
        "Interview rounds, assessments, difficulty, and preparation tips from placed students.",
      count: reviewCounts.placement,
      icon: GraduationCap,
      writeLabel: "Write Placement Review",
    },
    {
      to: `/company/${slug}/work`,
      title: "Work Experience",
      description:
        "Work-life balance, culture, learning opportunities, and growth from students who worked here.",
      count: reviewCounts.work_experience,
      icon: Briefcase,
      writeLabel: "Write Work Review",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto py-8 md:py-10">
        <div className="mx-auto max-w-4xl space-y-6 md:space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-2 border-border hover:border-primary/50"
            >
              <Link to="/companies">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Companies
              </Link>
            </Button>
            <Button asChild size="sm" className="gap-1.5 font-semibold">
              <Link to={`/write${writeParams}`}>
                <PenLine className="h-4 w-4" aria-hidden="true" />
                Write a Review
              </Link>
            </Button>
          </div>

          {/* Company header */}
          <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 md:p-7">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(30rem_10rem_at_15%_0%,hsl(var(--primary)/0.12),transparent_70%)]"
            />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
              <CompanyLogo
                name={company.name}
                logoUrl={company.logo_url}
                website={company.website}
                size="lg"
              />
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="space-y-1.5">
                  <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                    {company.name}
                  </h1>
                  <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                    {company.description ||
                      "Placement process and work experience reviews from students."}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                    <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
                    {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-xs text-muted-foreground">
                    <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                    {reviewCounts.placement} placement
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-2.5 py-1 text-xs text-muted-foreground">
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                    {reviewCounts.work_experience} work
                  </span>
                  {company.website && (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Visit Website
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Review type navigation */}
          <div className="grid gap-4 md:grid-cols-2 md:gap-5">
            {reviewSections.map((section) => (
              <div
                key={section.title}
                className="group relative flex h-full flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:border-primary/45 hover:bg-card-hover sm:p-6"
              >
                <Link
                  to={section.to}
                  className="absolute inset-0 z-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  aria-label={`${section.title} reviews for ${company.name}`}
                />
                <div className="pointer-events-none relative z-10 flex items-start justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                    <section.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <ChevronRight
                    className="h-5 w-5 text-muted-foreground transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>
                <div className="pointer-events-none relative z-10 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-bold transition-colors group-hover:text-primary sm:text-xl">
                      {section.title}
                    </h2>
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-semibold tabular-nums text-muted-foreground">
                      {section.count}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {section.description}
                  </p>
                </div>
                <div className="relative z-10 flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-sm font-medium text-primary">
                    {section.count === 0
                      ? "No reviews yet"
                      : `View ${section.count} ${section.count === 1 ? "review" : "reviews"}`}
                  </span>
                  <span aria-hidden="true" className="text-muted-foreground">·</span>
                  <Link
                    to={`/write/${section.title === "Placement Process" ? "placement" : "work"}${writeParams}`}
                    className="relative z-20 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {section.writeLabel}
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <PlacedStudentsList companyId={company.id} />
        </div>
      </main>
    </div>
  );
};

export default CompanyDetail;
