"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import ProductGrid from "@/components/ProductGrid";

export default function CategoryPage() {
  const params = useParams<{ name: string }>();
  const name = decodeURIComponent(params?.name || "");

  return (
    <div className="max-w-6xl mx-auto px-3 lg:px-6 py-4">
      <nav className="text-xs text-gray-400 mb-3">
        <Link href="/" className="hover:text-meesho-pink">Home</Link>
        <span className="mx-1">/</span>
        <span className="text-gray-600">Categories</span>
        <span className="mx-1">/</span>
        <span className="text-gray-600">{name}</span>
      </nav>
      <ProductGrid category={name} title={name} showFilters />
    </div>
  );
}
