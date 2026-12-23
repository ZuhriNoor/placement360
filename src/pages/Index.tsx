import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  PenLine,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { PlacementStats } from "@/components/PlacementStats";
import { Button } from "@/components/ui/button";

const highlights = [
  "Real interview rounds",
  "Batch placement stats",
  "Work culture insights",
];

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main>
        {/* Hero */}
        <section className="hero-surface relative overflow-hidden border-b border-border/60">
          <div
            aria-hidden="true"
            className="hero-grid pointer-events-none absolute inset-0 opacity-40"
          />
          <div className="container relative mx-auto py-14 sm:py-20 md:py-24">
            <div className="mx-auto max-w-3xl animate-slide-up text-center">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Exclusively for CET MCA Students
              </span>

              <h1 className="mt-6 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
                Your guide to campus{" "}
                <span className="gradient-text">placement success</span>
              </h1>

              <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg">
                Real experiences from students who have been through the process.
                Learn the interview rounds, assessments, and company culture before
                you apply.
              </p>

              <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
                <Button asChild size="lg" className="gap-2 font-semibold shadow-lg shadow-primary/10">
                  <Link to="/companies">
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    Browse Companies
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="outline"
                  className="gap-2 border-border bg-card/40 hover:border-primary/50 hover:bg-card"
                >
                  <Link to="/write">
                    <PenLine className="h-4 w-4" aria-hidden="true" />
                    Write a Review
                  </Link>
                </Button>
              </div>

              <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground sm:text-sm">
                {highlights.map((item) => (
                  <li key={item} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-primary" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Feature cards */}
            <div className="mx-auto mt-12 grid max-w-4xl gap-4 sm:mt-16 md:grid-cols-2 md:gap-6">
              <Link
                to="/companies"
                className="group flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card/70 p-6 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-card hover:shadow-[0_16px_40px_-20px_hsl(var(--primary)/0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:p-7"
              >
                <div className="space-y-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="text-xl font-bold md:text-2xl">For Students</h2>
                  <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                    Preparing for placements? Read detailed reviews about interview
                    processes, assessment patterns, coding questions, and preparation
                    tips from seniors.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                  Browse Reviews
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>

              <Link
                to="/write"
                className="group flex flex-col justify-between gap-5 rounded-2xl border border-border bg-card/70 p-6 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/45 hover:bg-card hover:shadow-[0_16px_40px_-20px_hsl(var(--primary)/0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background md:p-7"
              >
                <div className="space-y-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                    <PenLine className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="text-xl font-bold md:text-2xl">For Contributors</h2>
                  <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                    Share your placement journey and work experience. Help the
                    community by detailing interview rounds, company culture, and
                    career growth.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-primary">
                  Write a Review
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            </div>
          </div>
        </section>

        {/* Placement Statistics */}
        <div className="container mx-auto py-12 md:py-16">
          <div className="mb-6 flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <BarChart3 className="h-4 w-4 text-primary" aria-hidden="true" />
            Placement Statistics
          </div>
          <PlacementStats />
        </div>
      </main>
    </div>
  );
};

export default Index;
