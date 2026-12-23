import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  GraduationCap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";

const options = [
  {
    type: "placement",
    to: "/write/placement",
    title: "Placement Process Review",
    description:
      "Detail the assessment tests, coding rounds, and interviews you went through to help others prepare effectively.",
    points: ["Company and role details", "Round-by-round timeline", "Difficulty and preparation tips"],
    icon: GraduationCap,
  },
  {
    type: "work",
    to: "/write/work",
    title: "Work Experience Review",
    description:
      "Describe your role, work-life balance, learning opportunities, and the overall company culture.",
    points: ["Job title and duration", "Work-life balance ratings", "Pros, cons, and growth"],
    icon: Briefcase,
  },
];

const WriteReview = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const companySlug = searchParams.get("company");
  const suffix = companySlug ? `?company=${encodeURIComponent(companySlug)}` : "";

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="container mx-auto py-8 md:py-10">
        <div className="mx-auto max-w-4xl space-y-8">
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="gap-2 border-border hover:border-primary/50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </Button>

          <div className="space-y-2 text-center">
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
              Share Your Experience
            </h1>
            <p className="mx-auto max-w-2xl text-sm text-muted-foreground md:text-base">
              Your insights help the community grow. Choose the type of review you
              want to submit.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 md:gap-6">
            {options.map((option) => (
              <div
                key={option.type}
                className="flex flex-col justify-between gap-6 rounded-2xl border border-border bg-card p-5 transition-all duration-200 hover:border-primary/45 hover:shadow-[0_16px_40px_-24px_hsl(var(--primary)/0.35)] sm:p-7"
              >
                <div className="space-y-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary">
                    <option.icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-2">
                    <h2 className="text-xl font-bold md:text-2xl">{option.title}</h2>
                    <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
                      {option.description}
                    </p>
                  </div>
                  <ul className="space-y-1.5 text-sm text-muted-foreground">
                    {option.points.map((point) => (
                      <li key={point} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
                <Button asChild className="w-full gap-2 font-semibold">
                  <Link to={`${option.to}${suffix}`}>
                    Start Writing
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-muted-foreground">
            All reviews are checked by an admin before they are published.
          </p>
        </div>
      </main>
    </div>
  );
};

export default WriteReview;
