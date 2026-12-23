import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import {
  Building2,
  Home,
  LogOut,
  Menu,
  PenLine,
  ShieldCheck,
  User,
} from "lucide-react";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "relative inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
    isActive
      ? "text-primary"
      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
  );

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
    isActive
      ? "bg-primary/10 text-primary"
      : "text-muted-foreground hover:bg-secondary hover:text-foreground",
  );

export const Navbar = () => {
  const { user, signOut } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [isAdmin, setIsAdmin] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const checkAdminStatus = async () => {
      if (!user) {
        setIsAdmin(false);
        return;
      }

      const { data } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("role", "admin")
        .maybeSingle();

      if (!cancelled) setIsAdmin(Boolean(data));
    };

    checkAdminStatus();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
    navigate("/auth");
  };

  const desktopLinks = (
    <>
      <NavLink to="/" end className={navLinkClass}>
        {({ isActive }) => (
          <>
            <Home className="h-4 w-4" aria-hidden="true" />
            <span>Home</span>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute inset-x-3 -bottom-[15px] hidden h-0.5 rounded-full bg-primary md:block"
              />
            )}
          </>
        )}
      </NavLink>
      <NavLink to="/companies" className={navLinkClass}>
        {({ isActive }) => (
          <>
            <Building2 className="h-4 w-4" aria-hidden="true" />
            <span>Companies</span>
            {isActive && (
              <span
                aria-hidden="true"
                className="absolute inset-x-3 -bottom-[15px] hidden h-0.5 rounded-full bg-primary md:block"
              />
            )}
          </>
        )}
      </NavLink>
      {user && (
        <NavLink to="/write" className={navLinkClass}>
          {({ isActive }) => (
            <>
              <PenLine className="h-4 w-4" aria-hidden="true" />
              <span>Write</span>
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 -bottom-[15px] hidden h-0.5 rounded-full bg-primary md:block"
                />
              )}
            </>
          )}
        </NavLink>
      )}
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-md supports-[backdrop-filter]:bg-background/70">
      <div className="container mx-auto flex h-16 items-center justify-between gap-3">
        <Link
          to="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          aria-label="Placement360 home"
        >
          <span className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-primary/40 bg-primary/10 text-xs font-extrabold tracking-tight text-primary transition-colors duration-200 group-hover:border-primary/70 group-hover:bg-primary/20">
            360
          </span>
          <span className="text-lg font-bold tracking-tight md:text-xl">
            Placement<span className="text-primary">360</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {desktopLinks}
        </nav>

        <div className="flex items-center gap-2">
          {/* Desktop account controls */}
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <>
                {isAdmin && (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-primary hover:bg-primary/10 hover:text-primary"
                  >
                    <Link to="/admin">
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      <span>Admin</span>
                    </Link>
                  </Button>
                )}
                <span
                  className="flex max-w-[200px] items-center gap-2 rounded-full border border-border bg-secondary/60 px-3 py-1.5 text-xs text-muted-foreground"
                  title={user.email ?? undefined}
                >
                  <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{user.email}</span>
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 border-border hover:border-primary/50"
                  onClick={handleSignOut}
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span>Logout</span>
                </Button>
              </>
            ) : (
              <Button
                asChild
                size="sm"
                className="font-semibold"
              >
                <Link to="/auth">Login</Link>
              </Button>
            )}
          </div>

          {/* Mobile menu */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="h-10 w-10 border-border md:hidden"
                aria-label="Open navigation menu"
                aria-expanded={menuOpen}
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[85vw] max-w-xs flex-col gap-0 p-0">
              <SheetHeader className="border-b border-border px-5 py-4 text-left">
                <SheetTitle className="flex items-center gap-2 text-base">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-primary/40 bg-primary/10 text-[11px] font-extrabold text-primary">
                    360
                  </span>
                  Placement<span className="text-primary">360</span>
                </SheetTitle>
              </SheetHeader>

              <nav aria-label="Mobile" className="flex-1 space-y-1 overflow-y-auto p-3">
                <SheetClose asChild>
                  <NavLink to="/" end className={mobileLinkClass}>
                    <Home className="h-4 w-4" aria-hidden="true" />
                    Home
                  </NavLink>
                </SheetClose>
                <SheetClose asChild>
                  <NavLink to="/companies" className={mobileLinkClass}>
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                    Companies
                  </NavLink>
                </SheetClose>
                {user && (
                  <SheetClose asChild>
                    <NavLink to="/write" className={mobileLinkClass}>
                      <PenLine className="h-4 w-4" aria-hidden="true" />
                      Write a Review
                    </NavLink>
                  </SheetClose>
                )}
                {user && isAdmin && (
                  <SheetClose asChild>
                    <NavLink to="/admin" className={mobileLinkClass}>
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Admin Dashboard
                    </NavLink>
                  </SheetClose>
                )}
              </nav>

              <div className="space-y-3 border-t border-border p-4">
                {user ? (
                  <>
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/50 px-3 py-2 text-xs text-muted-foreground">
                      <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="truncate">{user.email}</span>
                    </div>
                    <Button
                      variant="outline"
                      className="w-full gap-2 border-border hover:border-primary/50"
                      onClick={handleSignOut}
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      Logout
                    </Button>
                  </>
                ) : (
                  <SheetClose asChild>
                    <Button asChild className="w-full font-semibold">
                      <Link to="/auth">Login</Link>
                    </Button>
                  </SheetClose>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
};
