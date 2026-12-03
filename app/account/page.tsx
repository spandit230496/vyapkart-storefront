"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { getCurrentUser, sendOtp, verifyOtpLogin, logoutUser, getCustomerProfile, resolveFileUrl, resetCsrfToken } from "@/lib/api";
import { useStorefrontBrand } from "@/lib/storefront-brand";

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="max-w-md mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>}>
      <AccountContent />
    </Suspense>
  );
}

function AccountContent() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/account";
  const { config } = useStorefrontBrand();
  const brandName = config.brand_name || "Vyapkart";
  const [user, setUser] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ customer_name: string; phone?: string | null; profile_image?: string | null } | null>(null);
  const [loaded, setLoaded] = useState(false);

  // Capture a referral code from ?ref= and keep it in sessionStorage so it
  // survives the login round-trip (only applied on first-time signup).
  useEffect(() => {
    const ref = params.get("ref");
    if (ref && ref.trim()) {
      try {
        sessionStorage.setItem("vyapkart_ref", ref.trim());
      } catch {
        /* ignore */
      }
    }
  }, [params]);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [testOtp, setTestOtp] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = () =>
    getCurrentUser()
      .then((u) => {
        setUser(u);
        if (u) {
          return getCustomerProfile()
            .then((r) => setProfile(r.profile))
            .catch(() => setProfile(null));
        }
        setProfile(null);
      })
      .catch(() => {
        setUser(null);
        setProfile(null);
      })
      .finally(() => setLoaded(true));

  useEffect(() => {
    refresh();
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  // Redirect to `next` after successful login.
  useEffect(() => {
    if (user && loaded && next && next !== "/account" && next !== "/login" && next !== "/logout") {
      router.replace(next);
    }
  }, [user, loaded, next, router]);

  const startCooldown = (seconds: number) => {
    setCooldown(seconds);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          if (timer.current) clearInterval(timer.current);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  };

  const requestOtp = async () => {
    setError(null);
    setMsg(null);
    setTestOtp(null);
    const digits = phone.replace(/\D/g, "");
    if (!/^[6-9]\d{9}$/.test(digits)) {
      setError("Please enter a valid 10-digit Indian mobile number.");
      return;
    }
    setBusy(true);
    try {
      const res = await sendOtp(digits);
      setMsg(res.message || "OTP sent.");
      if (res.test && res.test_otp) {
        // Test mode: auto-fill the OTP field for convenience.
        setOtp(res.test_otp);
        setTestOtp("Test mode — OTP auto-filled (not sent via real SMS).");
      } else if (res.test) {
        setTestOtp("Test mode — check the server log (Error Log) for the OTP.");
      }
      setStep("otp");
      startCooldown(30);
    } catch (e: any) {
      setError(e.message || "Could not send OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setError(null);
    setMsg(null);
    const digits = phone.replace(/\D/g, "");
    if (!/^\d{4,8}$/.test(otp.trim())) {
      setError("Please enter the OTP you received.");
      return;
    }
    setBusy(true);
    try {
      // Apply a captured referral code (if any) on this first-time signup.
      let refCode: string | undefined;
      try {
        const stored = sessionStorage.getItem("vyapkart_ref");
        if (stored) refCode = stored;
      } catch {
        /* ignore */
      }
      const res = await verifyOtpLogin(digits, otp.trim(), refCode);
      setMsg(res.message || "Logged in successfully.");
      setOtp("");
      // Consume the referral code so it is not re-applied on future logins.
      try {
        sessionStorage.removeItem("vyapkart_ref");
      } catch {
        /* ignore */
      }
      resetCsrfToken(); // new session -> refetch CSRF token for the logged-in session
      await refresh();
      router.refresh();
      if (next && next !== "/account") router.replace(next);
    } catch (e: any) {
      setError(e.message || "Invalid OTP. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    try {
      await logoutUser();
    } catch {
      /* ignore */
    }
    resetCsrfToken(); // session gone -> refetch (guest) token on next POST
    setUser(null);
    setStep("phone");
    router.refresh();
  };

  const input =
    "w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-meesho-pink";

  if (!loaded) {
    return <div className="max-w-md mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>;
  }

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      {user ? (
        <div className="pb-6">
          {/* Profile header (Meesho-style) — click to edit */}
          <Link href="/profile" className="flex items-center gap-3 py-3 px-1">
            <div className="w-14 h-14 rounded-full bg-meesho-pink-light flex items-center justify-center text-2xl relative overflow-hidden shrink-0">
              {profile?.profile_image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={resolveFileUrl(profile.profile_image)} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                (profile?.customer_name || user.split("@")[0]).slice(0, 1).toUpperCase()
              )}
              <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-[10px]">
                📷
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-lg font-bold text-gray-900 truncate">
                {profile?.customer_name || user.split("@")[0]}
              </div>
              <div className="text-xs text-gray-500 truncate">{profile?.phone ? `+91 ${profile.phone}` : user}</div>
            </div>
            <span className="text-gray-300">›</span>
          </Link>

          {/* Quick actions */}
          <div className="grid grid-cols-2 gap-3 mb-5">
            <Link href="/help" className="flex items-center gap-2 bg-white border border-gray-100 rounded-lg p-3 text-sm font-semibold text-gray-800">
              <span className="text-lg">📞</span> Help Centre
            </Link>
            <Link href="/refer" className="flex items-center gap-2 bg-white border border-gray-100 rounded-lg p-3 text-sm font-semibold text-gray-800">
              <span className="text-lg">🎁</span> Refer &amp; Earn
            </Link>
          </div>

          {/* My Payments */}
          <Section title="My Payments">
            <MenuRow icon="💳" label="Bank & UPI Details" href="/bank-upi" />
            <MenuRow icon="💰" label="Payment & Refund" href="/payments" />
          </Section>

          {/* My Activity */}
          <Section title="My Activity">
            <MenuRow icon="📦" label="My Orders" href="/orders" />
            <MenuRow icon="📋" label="My Enquiries" href="/my-enquiries" />
            <MenuRow icon="🛒" label="My Cart" href="/cart" />
            <MenuRow icon="📍" label="My Addresses" href="/addresses" />
            <MenuRow icon="❤️" label="Wishlisted Products" href="/wishlist" />
            <MenuRow icon="🔄" label="Shared Products" href="/shared-products" />
            <MenuRow icon="🏪" label="Followed Shops" href="/followed-shops" badge="New" />
          </Section>

          {/* Others */}
          <Section title="Others">
            <MenuRow icon="🎁" label="Refer & Earn" href="/refer" />
            <MenuRow icon="🏢" label="Become a Supplier" href="/become-a-seller" badge="New" />
            <MenuRow icon="⚙️" label="Settings" href="/settings" />
            <MenuRow icon="⭐" label={`Rate ${brandName}`} href="/rate" />
            <MenuRow icon="📜" label="Legal and Policies" href="/legal" />
            <MenuRow icon="🚪" label="Logout" onClick={() => setConfirmLogout(true)} danger />
          </Section>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl p-6">
          <h1 className="text-lg font-bold text-gray-900 text-center mb-1">Login or Sign up</h1>
          <p className="text-xs text-gray-500 text-center mb-5">
            {step === "phone"
              ? "We'll send a one-time password to your mobile number."
              : `Enter the OTP sent to +91 ${phone.replace(/\D/g, "")}`}
          </p>

          {step === "phone" ? (
            <div className="space-y-3">
              <div className="flex items-center border border-gray-300 rounded-md overflow-hidden focus-within:border-meesho-pink">
                <span className="pl-3 pr-2 text-sm text-gray-500 border-r border-gray-200">+91</span>
                <input
                  placeholder="10-digit mobile number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                  className="flex-1 px-3 py-2 text-sm focus:outline-none"
                  inputMode="numeric"
                  maxLength={10}
                  autoFocus
                />
              </div>
              {error && <div className="text-xs text-meesho-red bg-meesho-pink-light p-2 rounded">{error}</div>}
              <button
                type="button"
                onClick={requestOtp}
                disabled={busy}
                className="w-full py-2.5 rounded-md font-semibold text-white bg-meesho-pink hover:bg-meesho-pink-bright disabled:opacity-60"
              >
                {busy ? "Sending OTP…" : "Send OTP"}
              </button>
              <p className="text-[11px] text-gray-400 text-center">
                New customers are registered automatically on first login.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <input
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 8))}
                className={input}
                inputMode="numeric"
                maxLength={8}
                autoFocus
              />
              {msg && <div className="text-xs text-meesho-green bg-green-50 p-2 rounded">{msg}</div>}
              {testOtp && <div className="text-xs text-amber-700 bg-amber-50 p-2 rounded">{testOtp}</div>}
              {error && <div className="text-xs text-meesho-red bg-meesho-pink-light p-2 rounded">{error}</div>}
              <button
                type="button"
                onClick={verify}
                disabled={busy}
                className="w-full py-2.5 rounded-md font-semibold text-white bg-meesho-pink hover:bg-meesho-pink-bright disabled:opacity-60"
              >
                {busy ? "Verifying…" : "Verify & Login"}
              </button>
              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setStep("phone");
                    setOtp("");
                    setError(null);
                    setMsg(null);
                    setTestOtp(null);
                  }}
                  className="text-gray-500 hover:text-meesho-pink"
                >
                  ← Change number
                </button>
                <button
                  type="button"
                  onClick={requestOtp}
                  disabled={busy || cooldown > 0}
                  className="text-meesho-pink font-semibold disabled:text-gray-300"
                >
                  {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
                </button>
              </div>
            </div>
          )}

          <p className="text-[11px] text-gray-400 mt-5 text-center">
            By continuing you agree to {brandName}&apos;s Terms &amp; Privacy Policy.
          </p>
        </div>
      )}

      {/* Logout confirm modal */}
      {confirmLogout && user && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4" onClick={() => setConfirmLogout(false)}>
          <div className="bg-white rounded-2xl p-5 w-full max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl mb-2">🚪</div>
            <h3 className="font-bold text-gray-900 mb-1">Log out?</h3>
            <p className="text-[13px] text-gray-500 mb-4">You will be logged out of {brandName} on this device.</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => setConfirmLogout(false)} className="flex-1 py-2.5 rounded-md border border-gray-200 text-gray-700 text-sm font-semibold">
                Cancel
              </button>
              <button type="button" onClick={logout} className="flex-1 py-2.5 rounded-md bg-meesho-red text-white text-sm font-semibold">
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1 px-1">{title}</h2>
      <div className="bg-white border border-gray-100 rounded-lg overflow-hidden">
        {children}
      </div>
    </div>
  );
}

function MenuRow({
  icon,
  label,
  href,
  badge,
  onClick,
  danger,
}: {
  icon: string;
  label: string;
  href?: string;
  badge?: string;
  onClick?: () => void;
  danger?: boolean;
}) {
  const inner = (
    <span className="flex items-center justify-between w-full px-4 py-3.5 text-left">
      <span className="flex items-center gap-3 text-sm font-semibold text-gray-800">
        <span className="text-lg w-6 text-center">{icon}</span>
        {label}
        {badge && (
          <span className="text-[10px] font-bold text-meesho-pink bg-meesho-pink-light rounded px-1.5 py-0.5">
            {badge}
          </span>
        )}
      </span>
      <span className={`${danger ? "text-meesho-red" : "text-gray-300"} text-lg`}>›</span>
    </span>
  );
  const cls = `block w-full border-b border-gray-50 last:border-b-0 hover:bg-gray-50 ${danger ? "text-meesho-red" : ""}`;
  if (href) {
    return (
      <Link href={href} className={cls}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}
