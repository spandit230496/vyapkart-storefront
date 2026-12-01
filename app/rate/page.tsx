"use client";

import { useState } from "react";
import InfoPage from "@/components/InfoPage";

export default function RateMrsDealPage() {
  const [rating, setRating] = useState(0);
  const [submitted, setSubmitted] = useState(false);

  return (
    <InfoPage title="Rate MrsDeal" icon="⭐">
      <div className="text-center py-4">
        <div className="text-3xl mb-2">🛍️</div>
        <p className="font-semibold text-gray-800 mb-1">How was your experience?</p>
        <p className="text-xs text-gray-500 mb-4">Your feedback helps us improve MrsDeal.</p>
        <div className="flex justify-center gap-2 mb-4">
          {[1, 2, 3, 4, 5].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setRating(s);
                setSubmitted(true);
              }}
              className="text-3xl transition-transform"
              aria-label={`${s} star`}
            >
              <span style={{ filter: s <= rating ? "none" : "grayscale(1)", opacity: s <= rating ? 1 : 0.35 }}>⭐</span>
            </button>
          ))}
        </div>
        {submitted ? (
          <p className="text-sm text-meesho-green font-semibold">Thank you! You rated MrsDeal {rating}/5.</p>
        ) : (
          <p className="text-xs text-gray-400">Tap a star to rate.</p>
        )}
      </div>
    </InfoPage>
  );
}
