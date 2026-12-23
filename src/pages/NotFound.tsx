import { Link, useLocation } from "react-router-dom";
import { useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Building2, Compass } from "lucide-react";

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error("404 Error: User attempted to access non-existent route:", location.pathname);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Navbar />
      <main className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-12">
        <div
          aria-hidden="true"
          className="hero-surface pointer-events-none absolute inset-0 opacity-70"
        />
        <div className="relative flex max-w-md flex-col items-center gap-5 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary">
            <Compass className="h-7 w-7" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <p className="gradient-text text-6xl font-extrabold tracking-tight sm:text-7xl">
              404
            </p>
            <h1 className="text-2xl font-bold">Page not found</h1>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
              The page you are looking for does not exist or may have moved.
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <Button asChild className="gap-2 font-semibold sm:min-w-36">
              <Link to="/">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Return Home
              </Link>
            </Button>
            <Button asChild variant="outline" className="gap-2 border-border sm:min-w-36">
              <Link to="/companies">
                <Building2 className="h-4 w-4" aria-hidden="true" />
                Browse Companies
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </div>
  );
};

export default NotFound;
