import { cn } from "@/lib/utils";
import { ratingLabel } from "@/lib/review-utils";

type RatingDisplayProps = {
  value: number;
  max?: number;
  label?: string;
  className?: string;
};

/** Read-only segmented rating indicator (1-5 scale). */
export const RatingDisplay = ({ value, max = 5, label, className }: RatingDisplayProps) => {
  const safe = Math.max(0, Math.min(max, Math.round(value)));
  return (
    <span
      className={cn("inline-flex items-center gap-1", className)}
      role="img"
      aria-label={`${label ? `${label}: ` : ""}${safe} out of ${max}`}
    >
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: max }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-4 rounded-full transition-colors duration-200",
              i < safe ? "bg-primary" : "bg-secondary",
            )}
          />
        ))}
      </span>
      {label && (
        <span className="ml-1 text-xs text-muted-foreground" aria-hidden="true">
          {safe}/{max}
        </span>
      )}
    </span>
  );
};

type RatingSelectorProps = {
  id: string;
  label: string;
  helper?: string;
  value: number;
  onChange: (value: number) => void;
  lowLabel?: string;
  highLabel?: string;
};

/** Clickable 1-5 rating control used in review forms. */
export const RatingSelector = ({
  id,
  label,
  helper,
  value,
  onChange,
  lowLabel = "Poor",
  highLabel = "Excellent",
}: RatingSelectorProps) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label id={`${id}-label`} className="text-sm font-medium text-foreground">
          {label}
        </label>
        <span className="text-xs font-semibold text-primary">
          {value > 0 ? `${value}/5 · ${ratingLabel(value)}` : "Not rated"}
        </span>
      </div>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        className="grid grid-cols-5 gap-2"
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${label}: ${n} out of 5, ${ratingLabel(n)}`}
              onClick={() => onChange(n)}
              className={cn(
                "h-10 rounded-lg border text-sm font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : "border-border bg-secondary/50 text-muted-foreground hover:border-primary/50 hover:text-foreground",
              )}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{lowLabel}</span>
        <span>{highLabel}</span>
      </div>
      {helper && <p className="text-xs text-muted-foreground">{helper}</p>}
    </div>
  );
};
