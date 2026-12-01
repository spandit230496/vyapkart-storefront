"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getCategories, resolveFileUrl, type Category } from "@/lib/api";

const CATEGORY_EMOJI: Record<string, string> = {
  Fashion: "👗",
  Electronics: "📱",
  "Home & Living": "🛋️",
  Beauty: "💄",
  "Baby & Kids": "🧸",
  Sports: "🏏",
  Grocery: "🛒",
  Jewellery: "💍",
  Footwear: "👟",
  "Bags & Luggage": "👜",
};

// Meesho-style varied pastel tile backgrounds, cycled by index.
const CATEGORY_COLORS = [
  "#FFE8E5", // soft pink
  "#E0F2FE", // sky blue
  "#FEF3C7", // amber
  "#DCFCE7", // mint green
  "#F3E8FF", // lilac
  "#FFEDD5", // peach
  "#CCFBF1", // teal
  "#FEE2E2", // rose
  "#E0E7FF", // indigo
  "#CFFAFE", // cyan
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    getCategories()
      .then((res) => alive && setCategories(res.categories || []))
      .catch(() => alive && setCategories([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-3 lg:px-6 py-4">
      <h1 className="text-xl font-bold text-gray-900 mb-4">All Categories</h1>
      {loading ? (
        <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-square bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : categories.length ? (
        <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
          {categories.map((c, i) => (
            <Link
              key={c.name}
              href={`/category/${encodeURIComponent(c.name)}`}
              className="flex flex-col items-center justify-center gap-2 rounded-xl p-4 hover:scale-[1.02] transition-transform"
              style={{ backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
            >
              <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center text-3xl overflow-hidden">
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={resolveFileUrl(c.image)} alt={c.category_name} className="w-16 h-16 rounded-full object-cover" />
                ) : (
                  <span>{CATEGORY_EMOJI[c.category_name] || "🛍️"}</span>
                )}
              </div>
              <span className="text-sm font-medium text-gray-800 text-center">{c.category_name}</span>
              <span className="text-xs text-gray-500">{c.product_count} items</span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🗂️</div>
          <p>No categories yet.</p>
        </div>
      )}
    </div>
  );
}
