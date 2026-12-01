"use client";

import Link from "next/link";

/** A simple static informational page for the account menu (settings, legal, rate, etc.). */
export default function InfoPage({
  title,
  icon,
  children,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <nav className="text-xs text-gray-400 mb-3">
        <Link href="/account" className="hover:text-meesho-pink">Account</Link>
        <span className="mx-1">/</span>
        <span className="text-gray-600">{title}</span>
      </nav>
      <div className="flex items-center gap-3 mb-4">
        <span className="text-2xl">{icon}</span>
        <h1 className="text-lg font-bold text-gray-900">{title}</h1>
      </div>
      <div className="bg-white border border-gray-100 rounded-lg p-4 text-sm text-gray-600 leading-relaxed">
        {children}
      </div>
    </div>
  );
}
