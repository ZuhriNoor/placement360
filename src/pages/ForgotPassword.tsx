import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { AuthShell, FieldError, FormAlert } from "@/components/AuthShell";
import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ForgotPassword = () => {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | undefined>();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(undefined);

    if (!email.trim()) {
      setEmailError("Email is required.");
      return;
    }
    if (!emailPattern.test(email.trim())) {
      setEmailError("Enter a valid email address.");
      return;
    }
    setEmailError(undefined);

    setLoading(true);
    try {
      await resetPassword(email.trim());
      setSentTo(email.trim());
    } catch (error: unknown) {
      setFormError(
        error instanceof Error ? error.message : "Could not send the reset email.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Forgot Password"
      description="Enter your email address to receive a password reset link."
      backTo="/auth"
      backLabel="Back to Login"
    >
      {sentTo ? (
        <div className="space-y-5 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-1.5">
            <p className="font-semibold">Check your inbox</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              If an account exists for <span className="font-medium text-foreground">{sentTo}</span>,
              a password reset link is on its way. Check your spam folder if you do not see it.
            </p>
          </div>
          <Button asChild variant="outline" className="w-full gap-2 border-border">
            <Link to="/auth">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Login
            </Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (emailError) setEmailError(undefined);
              }}
              className="h-11 bg-secondary/60"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "email-error" : undefined}
            />
            <FieldError id="email-error" message={emailError} />
          </div>
          <Button type="submit" disabled={loading} className="h-11 w-full font-semibold">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Sending...
              </>
            ) : (
              "Send Reset Link"
            )}
          </Button>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
