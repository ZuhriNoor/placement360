import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { CompanyLogo } from "@/components/CompanyLogo";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/review-utils";
import { toast } from "sonner";
import {
  ArrowUpDown,
  Banknote,
  Briefcase,
  Building2,
  ChevronRight,
  Filter,
  GraduationCap,
  Linkedin,
  Search,
  Trophy,
  Users,
} from "lucide-react";

type PlacedStudent = {
  id: string;
  company_id: string;
  student_name: string;
  batch: string;
  package: string | null;
  role: string | null;
  img_url?: string | null;
  linkedin_url: string | null;
  companies: {
    name: string;
    slug: string;
    logo_url: string | null;
    website: string | null;
  } | null;
};

type CompanyStats = {
  name: string;
  slug: string;
  logo_url: string | null;
  website: string | null;
  count: number;
};

const StatsSkeleton = () => (
  <div className="space-y-8" aria-hidden="true">
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border bg-card/60 p-4 sm:p-5">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="mt-3 h-8 w-16" />
        </div>
      ))}
    </div>
    <div className="space-y-3 rounded-xl border border-border bg-card/60 p-4 sm:p-5">
      <Skeleton className="h-10 w-full max-w-sm" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-md" />
            <Skeleton className="h-4 w-32 sm:w-44" />
          </div>
          <Skeleton className="h-6 w-12 rounded-full" />
        </div>
      ))}
    </div>
  </div>
);

export const PlacementStats = () => {
  const { user } = useAuth();
  const [allStudents, setAllStudents] = useState<PlacedStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBatch, setSelectedBatch] = useState<string>("");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"offers" | "name">("offers");

  const [selectedCompany, setSelectedCompany] = useState<CompanyStats | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    const fetchStats = async () => {
      const { data, error } = await supabase.from("placed_students").select(`
          id,
          batch,
          company_id,
          package,
          student_name,
          role,
          img_url,
          linkedin_url,
          companies (
            name,
            slug,
            logo_url,
            website
          )
        `);

      if (error) {
        console.error("Error fetching placement stats:", error);
        toast.error("Could not load placement statistics");
        setLoading(false);
        return;
      }

      if (data) {
        const students = data as unknown as PlacedStudent[];
        setAllStudents(students);

        const uniqueBatches = Array.from(new Set(students.map((s) => s.batch)))
          .filter(Boolean)
          .sort()
          .reverse();
        if (uniqueBatches.length > 0) {
          setSelectedBatch(uniqueBatches[0]);
        }
      }
      setLoading(false);
    };

    fetchStats();
  }, []);

  const batches = useMemo(
    () =>
      Array.from(new Set(allStudents.map((s) => s.batch)))
        .filter(Boolean)
        .sort()
        .reverse(),
    [allStudents],
  );

  const batchStudents = useMemo(
    () => allStudents.filter((s) => s.batch === selectedBatch),
    [allStudents, selectedBatch],
  );

  const stats = useMemo<CompanyStats[]>(() => {
    const companyMap: Record<string, CompanyStats> = {};
    batchStudents.forEach((student) => {
      const companyName = student.companies?.name || "Unknown";
      if (!companyMap[companyName]) {
        companyMap[companyName] = {
          name: companyName,
          slug: student.companies?.slug || "",
          logo_url: student.companies?.logo_url || null,
          website: student.companies?.website || null,
          count: 0,
        };
      }
      companyMap[companyName].count += 1;
    });
    return Object.values(companyMap).sort((a, b) => b.count - a.count);
  }, [batchStudents]);

  const summary = useMemo(() => {
    const uniqueStudents = new Set(batchStudents.map((s) => s.student_name));
    const totalOffers = stats.reduce((acc, curr) => acc + curr.count, 0);
    return {
      totalPlaced: uniqueStudents.size,
      totalCompanies: stats.length,
      totalOffers,
      topRecruiter: stats[0] ?? null,
    };
  }, [batchStudents, stats]);

  const visibleStats = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = term
      ? stats.filter((c) => c.name.toLowerCase().includes(term))
      : stats;
    if (sortBy === "name") {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
    }
    return [...filtered].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [stats, query, sortBy]);

  const maxCount = stats.reduce((max, c) => Math.max(max, c.count), 0) || 1;

  const handleCompanyClick = (company: CompanyStats) => {
    if (!user) {
      toast.error("Please login to view detailed placement statistics.");
      return;
    }
    setSelectedCompany(company);
    setIsDialogOpen(true);
  };

  const companyStudents = useMemo(
    () =>
      selectedCompany
        ? batchStudents.filter((s) => s.companies?.name === selectedCompany.name)
        : [],
    [batchStudents, selectedCompany],
  );

  if (loading) {
    return <StatsSkeleton />;
  }

  if (allStudents.length === 0) {
    return null;
  }

  const kpis = [
    {
      label: "Students placed",
      value: summary.totalPlaced,
      icon: Users,
      hint: `Batch ${selectedBatch}`,
    },
    {
      label: "Total offers",
      value: summary.totalOffers,
      icon: Trophy,
      hint: summary.totalPlaced > 0 && summary.totalOffers > summary.totalPlaced
        ? "Some students have multiple offers"
        : "Across all companies",
    },
    {
      label: "Companies",
      value: summary.totalCompanies,
      icon: Building2,
      hint: "Recruiters this batch",
    },
  ];

  return (
    <section className="space-y-6 md:space-y-8" aria-labelledby="stats-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <h2 id="stats-heading" className="text-2xl font-bold tracking-tight md:text-3xl">
            Placement Statistics
          </h2>
          <p className="text-sm text-muted-foreground md:text-base">
            Snapshot of success for Batch {selectedBatch || "—"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="shrink-0 text-sm font-medium text-muted-foreground">Batch</span>
          <div
            className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto"
            role="group"
            aria-label="Select batch"
          >
            {batches.map((batch) => {
              const active = batch === selectedBatch;
              return (
                <button
                  key={batch}
                  type="button"
                  onClick={() => {
                    setSelectedBatch(batch);
                    setQuery("");
                  }}
                  aria-pressed={active}
                  className={cn(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
                  )}
                >
                  {batch}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-border bg-card/70 p-4 backdrop-blur-sm transition-colors duration-200 hover:border-primary/35 sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-medium text-muted-foreground sm:text-sm">
                {kpi.label}
              </p>
              <kpi.icon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums sm:text-4xl">{kpi.value}</p>
            <p className="mt-1 hidden text-xs text-muted-foreground sm:block">{kpi.hint}</p>
          </div>
        ))}

        <div className="col-span-2 rounded-xl border border-primary/25 bg-primary/[0.06] p-4 backdrop-blur-sm sm:p-5 lg:col-span-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-medium text-muted-foreground sm:text-sm">
              Top recruiter
            </p>
            <Trophy className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          </div>
          {summary.topRecruiter ? (
            <button
              type="button"
              onClick={() => handleCompanyClick(summary.topRecruiter as CompanyStats)}
              className="mt-2 flex max-w-full items-center gap-2.5 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <CompanyLogo
                name={summary.topRecruiter.name}
                logoUrl={summary.topRecruiter.logo_url}
                website={summary.topRecruiter.website}
                size="sm"
              />
              <span className="min-w-0">
                <span className="block truncate text-lg font-bold leading-tight hover:text-primary">
                  {summary.topRecruiter.name}
                </span>
                <span className="text-xs text-muted-foreground">
                  {summary.topRecruiter.count} offers
                </span>
              </span>
            </button>
          ) : (
            <p className="mt-3 text-2xl font-bold">—</p>
          )}
        </div>
      </div>

      {/* Company breakdown */}
      <div className="overflow-hidden rounded-xl border border-border bg-card/60 backdrop-blur-sm">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h3 className="text-base font-semibold">Company breakdown</h3>
            <p className="text-xs text-muted-foreground">
              Select a company to see the placed students
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search company"
                aria-label="Search company"
                className="h-10 w-full pl-9 sm:w-56"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 gap-2 border-border"
              onClick={() => setSortBy((prev) => (prev === "offers" ? "name" : "offers"))}
              aria-label={`Sort by ${sortBy === "offers" ? "name" : "offers"}`}
            >
              <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
              {sortBy === "offers" ? "Most offers" : "A to Z"}
            </Button>
          </div>
        </div>

        {visibleStats.length === 0 ? (
          <div className="px-4 py-10 text-center text-sm text-muted-foreground">
            {stats.length === 0
              ? `No placement data available for Batch ${selectedBatch}`
              : `No companies match "${query}".`}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-5 py-3 font-semibold">
                      Company
                    </th>
                    <th scope="col" className="px-5 py-3 text-right font-semibold">
                      Students placed
                    </th>
                    <th scope="col" className="w-10 px-5 py-3">
                      <span className="sr-only">Open details</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visibleStats.map((company) => (
                    <tr
                      key={`${company.slug}-${company.name}`}
                      onClick={() => handleCompanyClick(company)}
                      className="cursor-pointer border-t border-border/70 transition-colors hover:bg-secondary/40"
                    >
                      <td className="px-5 py-3.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCompanyClick(company);
                          }}
                          className="flex items-center gap-3 rounded-md text-left font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                          <CompanyLogo
                            name={company.name}
                            logoUrl={company.logo_url}
                            website={company.website}
                            size="sm"
                          />
                          <span>{company.name}</span>
                        </button>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-3">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-secondary">
                            <div
                              className="h-full rounded-full bg-primary/80"
                              style={{ width: `${Math.max(8, (company.count / maxCount) * 100)}%` }}
                            />
                          </div>
                          <span className="inline-flex min-w-9 items-center justify-center rounded-full bg-primary/10 px-2.5 py-1 text-sm font-bold tabular-nums text-primary">
                            {company.count}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" aria-hidden="true" />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-border bg-muted/40 font-semibold">
                    <td className="px-5 py-3.5">Total offers</td>
                    <td className="px-5 py-3.5 text-right text-base text-primary">
                      {visibleStats.reduce((acc, curr) => acc + curr.count, 0)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile list */}
            <ul className="divide-y divide-border/70 md:hidden">
              {visibleStats.map((company) => (
                <li key={`${company.slug}-${company.name}-m`}>
                  <button
                    type="button"
                    onClick={() => handleCompanyClick(company)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <CompanyLogo
                        name={company.name}
                        logoUrl={company.logo_url}
                        website={company.website}
                        size="sm"
                      />
                      <span className="truncate font-medium">{company.name}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-2">
                      <span className="inline-flex items-center justify-center rounded-full bg-primary/10 px-2.5 py-1 text-sm font-bold tabular-nums text-primary">
                        {company.count}
                      </span>
                      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    </span>
                  </button>
                </li>
              ))}
              <li className="flex items-center justify-between bg-muted/40 px-4 py-3.5 font-semibold">
                <span>Total offers</span>
                <span className="text-primary">
                  {visibleStats.reduce((acc, curr) => acc + curr.count, 0)}
                </span>
              </li>
            </ul>
          </>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 pr-6">
              {selectedCompany && (
                <CompanyLogo
                  name={selectedCompany.name}
                  logoUrl={selectedCompany.logo_url}
                  website={selectedCompany.website}
                  size="sm"
                />
              )}
              <span className="truncate">{selectedCompany?.name} Placements</span>
            </DialogTitle>
            <DialogDescription>
              Batch {selectedBatch} • {companyStudents.length}{" "}
              {companyStudents.length === 1 ? "student" : "students"} placed
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            {companyStudents.length === 0 && (
              <p className="py-6 text-center text-sm text-muted-foreground">
                No student details available for this company.
              </p>
            )}
            {companyStudents.map((student) => (
              <div
                key={student.id}
                className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/30 p-4 sm:flex-row sm:items-center"
              >
                <Avatar className="mx-auto h-12 w-12 border border-border sm:mx-0">
                  <AvatarImage src={student.img_url || undefined} alt={student.student_name} />
                  <AvatarFallback className="bg-primary/10 text-sm font-bold text-primary">
                    {getInitials(student.student_name)}
                  </AvatarFallback>
                </Avatar>

                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <h4 className="truncate font-semibold">{student.student_name}</h4>
                  <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground sm:justify-start">
                    {student.role && (
                      <span className="inline-flex items-center gap-1.5">
                        <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                        {student.role}
                      </span>
                    )}
                    {student.package && (
                      <span className="inline-flex items-center gap-1.5 font-medium text-primary">
                        <Banknote className="h-3.5 w-3.5" aria-hidden="true" />
                        {student.package}
                      </span>
                    )}
                  </div>
                </div>

                {student.linkedin_url && (
                  <Button asChild size="sm" variant="outline" className="gap-2 border-border">
                    <a
                      href={student.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${student.student_name} on LinkedIn`}
                    >
                      <Linkedin className="h-4 w-4" aria-hidden="true" />
                      Profile
                    </a>
                  </Button>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};
