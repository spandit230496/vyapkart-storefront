"use client";

/** A clickable 5-star rating control (Meesho-style). */
export default function StarRating({
  value,
  onChange,
  size = 20,
  disabled = false,
}: {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={disabled}
          aria-label={`${star} star`}
          onClick={() => onChange?.(star)}
          className={`${disabled ? "cursor-default" : "cursor-pointer"} transition-transform ${!disabled && star <= value ? "scale-105" : ""}`}
        >
          <svg width={size} height={size} viewBox="0 0 24 24" fill={star <= value ? "#f5a623" : "none"} stroke={star <= value ? "#f5a623" : "#d1d5db"} strokeWidth="1.8">
            <path d="M12 2l2.9 6.26L21 9.27l-4.5 4.38L17.8 20 12 16.5 6.2 20l1.3-6.35L3 9.27l6.1-1.01z" />
          </svg>
        </button>
      ))}
    </div>
  );
}
