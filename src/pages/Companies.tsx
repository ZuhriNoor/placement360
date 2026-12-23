import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Navbar } from "@/components/Navbar";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { CompanyLogo } from "@/components/CompanyLogo";
import { cn } from "@/lib/utils";
import {
  ArrowLeft,
  Building2,
  ChevronRight,
  MessageSquareText,
  Search,
  X,
} from "lucide-react";

type FilterKey = "all" | "has-reviews" | "most-reviewed" | "a-z";

const filters: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "has-reviews", label: "Has Reviews" },
  { key: "most-reviewed", label: "Most Reviewed" },
  { key: "a-z", label: "A–Z" },
];

const CompanyCardSkeleton = () => (
  <div className="flex h-full items-center justify-between gap-4 rounded-xl border border-border bg-card p-5">
    <div className="flex items-center gap-3.5">
      <Skeleton className="h-11 w-11 rounded-lg" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-3 w-20" />
      </div>
    </div>
    <Skeleton className="h-4 w-4 rounded" />
  </div>
);

const Companies = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [companies, setCompanies] = useState<Tables<"companies">[]>([]);
  const [reviewCounts, setReviewCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fetchCompanies = async () => {
      const [companiesRes, reviewsRes] = await Promise.all([
        supabase.from("companies").select("*").order("name"),
        supabase.from("reviews").select("company_id").eq("status", "approved"),
      ]);

      if (cancelled) return;

      if (!companiesRes.error && companiesRes.data) {
        setCompanies(companiesRes.data);
      }

      if (!reviewsRes.error && reviewsRes.data) {
        const counts: Record<string, number> = {};
        for (const r of reviewsRes.data) {
          counts[r.company_id] = (counts[r.company_id] || 0) + 1;
        }
        setReviewCounts(counts);
      }

      setLoading(false);
    };

    fetchCompanies();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredCompanies = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    let list = companies.filter((company) =>
      company.name.toLowerCase().includes(term),
    );

    if (filter === "has-reviews") {
      list = list.filter((c) => (reviewCounts[c.id] || 0) > 0);
    }
    if (filter === "most-reviewed") {
      list = [...list].sort(
        (a, b) =>
          (reviewCounts[b.id] || 0) - (reviewCounts[a.id] || 0) ||
          a.name.localeCompare(b.name),
      );
    } else {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [companies, reviewCounts, searchQuery, filter]);

  const hasActiveFilters = searchQuery.trim() !== "" || filter !== "all";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto py-8 md:py-10">
        <div className="mx-auto max-w-5xl space-y-6 md:space-y-8">
          <div className="flex items-center justify-between gap-3">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="gap-2 border-border hover:border-primary/50"
            >
              <Link to="/">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Home
              </Link>
            </Button>
            {!loading && (
              <span className="text-xs text-muted-foreground sm:text-sm" aria-live="polite">
                {filteredCompanies.length}{" "}
                {filteredCompanies.length === 1 ? "company" : "companies"}
              </span>
            )}
          </div>

          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Explore Companies
            </h1>
            <p className="mx-auto max-w-xl text-sm text-muted-foreground md:text-base">
              Find placement and work experience reviews for companies you are
              interested in.
            </p>
          </div>

          {/* Search + filter chips */}
          <div className="space-y-3">
            <div className="relative mx-auto max-w-xl">
              <label htmlFor="company-search" className="sr-only">
                Search companies
              </label>
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="company-search"
                type="search"
                placeholder="Search for a company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-12 border-border bg-card pl-11 pr-11 text-base shadow-sm focus-visible:ring-primary/60"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              className="no-scrollbar flex gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:justify-center sm:overflow-visible"
              role="group"
              aria-label="Filter companies"
            >
              {filters.map((item) => {
                const active = filter === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setFilter(item.key)}
                    aria-pressed={active}
                    className={cn(
                      "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Company grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <CompanyCardSkeleton key={i} />
              ))}
            </div>
          ) : filteredCompanies.length > 0 ? (
            <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCompanies.map((company) => {
                const count = reviewCounts[company.id] || 0;
                return (
                  <Link
                    key={company.id}
                    to={`/company/${company.slug}`}
                    className="group block h-full rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  >
                    <div className="flex h-full items-center justify-between gap-4 rounded-xl border border-border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-card-hover hover:shadow-[0_12px_30px_-18px_hsl(var(--primary)/0.35)]">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <CompanyLogo
                          name={company.name}
                          logoUrl={company.logo_url}
                          website={company.website}
                          size="md"
                          className="transition-colors group-hover:border-primary/40"
                        />
                        <div className="min-w-0">
                          <h2 className="truncate text-base font-semibold text-foreground transition-colors group-hover:text-primary">
                            {company.name}
                          </h2>
                          {count === 0 ? (
                            <p className="mt-1 text-xs text-muted-foreground">
                              No reviews yet
                            </p>
                          ) : (
                            <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                              <MessageSquareText className="h-3 w-3" aria-hidden="true" />
                              {count} {count === 1 ? "review" : "reviews"}
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight
                        className="h-4 w-4 shrink-0 text-muted-foreground transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-primary"
                        aria-hidden="true"
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border bg-card/40 px-4 py-14 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-secondary/60 text-muted-foreground">
                {searchQuery ? (
                  <Search className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Building2 className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div className="space-y-1">
                <p className="font-semibold">No companies found</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  {companies.length === 0
                    ? "No companies are available yet. Please check back later."
                    : searchQuery
                      ? `No companies match "${searchQuery}". Try a different name or clear the filters.`
                      : "No companies match the selected filter."}
                </p>
              </div>
              {hasActiveFilters && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchQuery("");
                    setFilter("all");
                  }}
                  className="mt-1 border-border text-primary hover:border-primary/50"
                >
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default Companies;
