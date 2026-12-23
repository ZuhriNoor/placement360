import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

type AuthShellProps = {
  title: string;
  description: string;
  children: React.ReactNode;
  backTo?: string;
  backLabel?: string;
};

export const AuthShell = ({
  title,
  description,
  children,
  backTo = "/",
  backLabel = "Back to Home",
}: AuthShellProps) => (
  <div className="min-h-screen bg-background">
    <Navbar />
    <main className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="hero-surface pointer-events-none absolute inset-0 opacity-80"
      />
      <div className="container relative mx-auto py-8 md:py-14">
        <div className="mx-auto max-w-md space-y-4">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="-ml-2 gap-2 text-muted-foreground hover:text-foreground"
          >
            <Link to={backTo}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {backLabel}
            </Link>
          </Button>

          <div className="rounded-2xl border border-border bg-card/90 p-5 shadow-xl shadow-black/20 backdrop-blur-sm sm:p-7">
            <div className="mb-5 space-y-1.5 text-center">
              <span
                aria-hidden="true"
                className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl border border-primary/40 bg-primary/10 text-xs font-extrabold tracking-tight text-primary"
              >
                360
              </span>
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
            {children}
          </div>
        </div>
      </div>
    </main>
  </div>
);

export const FieldError = ({ id, message }: { id: string; message?: string }) => {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="text-xs font-medium text-destructive">
      {message}
    </p>
  );
};

export const FormAlert = ({
  tone,
  children,
}: {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
}) => {
  const toneClass =
    tone === "error"
      ? "border-destructive/40 bg-destructive/10 text-red-200"
      : tone === "success"
        ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
        : "border-primary/25 bg-primary/10 text-primary";
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-3 py-2.5 text-sm leading-relaxed ${toneClass}`}
    >
      {children}
    </div>
  );
};
