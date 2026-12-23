import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { getInitials } from "@/lib/review-utils";

const getFallbackFavicon = (website?: string | null) => {
  if (!website) return null;
  try {
    const url = new URL(website.startsWith("http") ? website : `https://${website}`);
    if (!url.hostname) return null;
    return `https://www.google.com/s2/favicons?domain=${url.hostname}&sz=128`;
  } catch {
    return null;
  }
};

type CompanyLogoProps = {
  name: string;
  logoUrl?: string | null;
  website?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses: Record<NonNullable<CompanyLogoProps["size"]>, string> = {
  sm: "w-9 h-9 rounded-md p-1 text-xs",
  md: "w-11 h-11 rounded-lg p-1.5 text-sm",
  lg: "w-14 h-14 md:w-20 md:h-20 rounded-xl p-2 text-xl md:text-2xl",
};

/**
 * Company logo with a reliable fallback chain:
 * logo_url -> website favicon -> initials.
 */
export const CompanyLogo = ({
  name,
  logoUrl,
  website,
  size = "md",
  className,
}: CompanyLogoProps) => {
  const candidates = [logoUrl, getFallbackFavicon(website)].filter(
    (src): src is string => Boolean(src),
  );
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setAttempt(0);
    setFailed(false);
  }, [logoUrl, website]);

  const src = !failed ? candidates[attempt] : undefined;

  if (!src) {
    return (
      <div
        role="img"
        aria-label={`${name} logo`}
        className={cn(
          "flex shrink-0 items-center justify-center border border-primary/25 bg-primary/10 font-bold tracking-tight text-primary",
          sizeClasses[size],
          className,
        )}
      >
        <span aria-hidden="true">{getInitials(name)}</span>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden border border-white/10 bg-white shadow-sm",
        sizeClasses[size],
        className,
      )}
    >
      <img
        src={src}
        alt={`${name} logo`}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => {
          if (attempt + 1 < candidates.length) {
            setAttempt(attempt + 1);
          } else {
            setFailed(true);
          }
        }}
        className="h-full w-full object-contain"
      />
    </div>
  );
};
