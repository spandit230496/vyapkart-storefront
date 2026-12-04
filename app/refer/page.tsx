"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { getCurrentUser, getReferralInfo, getStorefrontConfig, type ReferralInfo } from "@/lib/api";

function shareLink(code: string): string {
  // Same-origin share URL with the referral code in ?ref=.
  const base = typeof window !== "undefined" ? window.location.origin : "";
  return `${base}/account?ref=${encodeURIComponent(code)}`;
}

export default function ReferPage() {
  const [info, setInfo] = useState<ReferralInfo | null>(null);
  const [config, setConfig] = useState<{ brand_name: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [notLoggedIn, setNotLoggedIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      // Authoritative auth check FIRST: if the session is a guest, show the
      // login CTA. This avoids a race where getReferralInfo fires before the
      // session cookie settles right after login and 403s, falsely showing
      // "log in to share your referral link" to a signed-in user.
      const user = await getCurrentUser();
      if (!alive) return;
      if (!user) {
        setNotLoggedIn(true);
        setLoading(false);
        return;
      }
      try {
        const [i, c] = await Promise.all([
          getReferralInfo(),
          getStorefrontConfig().catch(() => null),
        ]);
        if (!alive) return;
        setInfo(i);
        setConfig(c ? { brand_name: c.brand_name } : null);
      } catch (e: any) {
        if (!alive) return;
        const msg = e?.message || "";
        const excType = e?.exc_type || "";
        if (
          excType === "PermissionError" ||
          /not permitted|permitted to access|login to access|not whitelisted|log in|permission/i.test(msg)
        ) {
          setNotLoggedIn(true);
        } else {
          setError(msg || "Could not load your referral link.");
        }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const link = info ? shareLink(info.code) : "";

  const copy = useCallback(async () => {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }, [link]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center pb-24 md:pb-8">
        <div className="w-6 h-6 border-2 border-gray-300 border-t-meesho-pink rounded-full animate-spin" />
      </div>
    );
  }

  if (notLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-50 pb-24 md:pb-8">
        <div className="bg-[#87ceeb] text-white px-4 py-4">
          <div className="max-w-2xl mx-auto flex items-center gap-3">
            <Link href="/" className="text-white text-2xl leading-none" aria-label="Back">
              ‹
            </Link>
            <h1 className="text-lg font-bold">Refer &amp; Earn</h1>
          </div>
        </div>
        <div className="max-w-2xl mx-auto px-4 pt-16 text-center">
          <div className="text-5xl mb-3">🎁</div>
          <p className="text-gray-800 font-semibold">Log in to get your referral link</p>
          <p className="text-sm text-gray-500 mt-1">
            Sign in to share your code and earn rewards with friends.
          </p>
          <Link
            href="/account"
            className="inline-block mt-4 px-6 py-2.5 rounded-lg bg-meesho-pink text-white text-sm font-semibold"
          >
            Login / Sign up
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8">
      <div className="bg-[#87ceeb] text-white px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Link href="/account" className="text-white text-2xl leading-none" aria-label="Back">
            ‹
          </Link>
          <h1 className="text-lg font-bold">Refer &amp; Earn</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4">
        {/* Hero */}
        <div className="bg-gradient-to-br from-meesho-pink to-meesho-pink-bright text-white rounded-2xl p-6 text-center shadow-sm">
          <div className="text-4xl mb-2">🎉</div>
          <p className="font-bold text-lg">Refer friends, earn rewards</p>
          <p className="text-sm mt-1 opacity-90">
            Share your link. When a friend signs up, you both earn{" "}
            {info && info.reward_amount > 0 ? `₹${info.reward_amount}` : "a reward"}.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 text-center">
            <div className="text-xl font-bold text-gray-900">{info?.referrals_count ?? 0}</div>
            <div className="text-[11px] text-gray-500">Friends</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 text-center">
            <div className="text-xl font-bold text-gray-900">
              ₹{(info?.reward_earned ?? 0).toFixed(0)}
            </div>
            <div className="text-[11px] text-gray-500">Earned</div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-3 text-center">
            <div className="text-xl font-bold text-gray-900 break-all leading-tight">{info?.code || "—"}</div>
            <div className="text-[11px] text-gray-500">Your code</div>
          </div>
        </div>

        {/* Share link box */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mt-4">
          <div className="text-xs font-semibold text-gray-600 mb-2">Your shareable link</div>
          <div className="bg-gray-50 rounded-md px-3 py-2 text-xs text-gray-700 font-mono break-words whitespace-normal overflow-hidden">
            {link}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
            <button
              type="button"
              onClick={copy}
              className="py-2.5 rounded-lg bg-meesho-pink text-white text-sm font-semibold"
            >
              {copied ? "Copied!" : "Copy"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Join me on ${config?.brand_name || "Vyapkart"} and earn rewards! ${link}`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 rounded-lg bg-green-600 text-white text-sm font-semibold text-center"
            >
              WhatsApp
            </a>
            <a
              href={`sms:?body=${encodeURIComponent(
                `Join me on ${config?.brand_name || "Vyapkart"} and earn rewards! ${link}`
              )}`}
              className="py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold text-center"
            >
              Message
            </a>
            <button
              type="button"
              onClick={() => {
                const text = `Join me on ${config?.brand_name || "Vyapkart"} and earn rewards! ${link}`;
                if (navigator.share) {
                  navigator.share({ title: "Refer & Earn", text }).catch(() => {});
                } else {
                  navigator.clipboard?.writeText(text).then(() => setCopied(true)).catch(() => {});
                }
              }}
              className="py-2.5 rounded-lg bg-gray-900 text-white text-sm font-semibold"
            >
              Share
            </button>
          </div>
        </div>

        {/* How it works */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mt-4">
          <div className="text-sm font-bold text-gray-900 mb-3">How it works</div>
          <ol className="space-y-3 text-sm text-gray-600">
            <li className="flex gap-3">
              <span className="w-5 h-5 rounded-full bg-meesho-pink text-white text-[11px] flex items-center justify-center shrink-0 font-bold">1</span>
              Share your link with friends.
            </li>
            <li className="flex gap-3">
              <span className="w-5 h-5 rounded-full bg-meesho-pink text-white text-[11px] flex items-center justify-center shrink-0 font-bold">2</span>
              They sign up using your link.
            </li>
            <li className="flex gap-3">
              <span className="w-5 h-5 rounded-full bg-meesho-pink text-white text-[11px] flex items-center justify-center shrink-0 font-bold">3</span>
              {info && info.reward_amount > 0
                ? `You earn ₹${info.reward_amount} for every friend.`
                : "You earn rewards for every friend."}
            </li>
          </ol>
        </div>

        {error && <p className="text-xs text-red-500 mt-3">{error}</p>}
      </div>
    </div>
  );
}
