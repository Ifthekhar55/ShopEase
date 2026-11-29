import { Star } from "lucide-react";

/** Read-only star rating (supports halves visually via a clipped overlay). */
export function Stars({ value, size = 16, label }: { value: number; size?: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100));
  return (
    <span className="stars" role="img" aria-label={label ?? `Rated ${value.toFixed(1)} out of 5`}>
      <span className="stars-base">
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} size={size} />
        ))}
      </span>
      <span className="stars-fill" style={{ width: `${pct}%` }}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Star key={i} size={size} fill="currentColor" />
        ))}
      </span>
    </span>
  );
}

/** Interactive 1-5 star picker. */
export function RatingInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="rating-input" role="radiogroup" aria-label="Your rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className={n <= value ? "on" : ""}
          onClick={() => onChange(n)}
        >
          <Star size={28} fill={n <= value ? "currentColor" : "none"} />
        </button>
      ))}
    </div>
  );
}
