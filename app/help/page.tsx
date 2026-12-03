"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getStorefrontConfig,
  submitHelpRequest,
  type StorefrontConfig,
} from "@/lib/api";

const CATEGORIES = ["Order", "Payment", "Return", "Delivery", "Account", "Technical", "Other"];

const inputCls =
  "w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-meesho-pink focus:ring-1 focus:ring-meesho-pink";

export default function HelpPage() {
  const [config, setConfig] = useState<StorefrontConfig | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Support form state
  const [category, setCategory] = useState("Order");
  const [subject, setSubject] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const c = await getStorefrontConfig();
        if (alive) setConfig(c);
      } catch {
        if (alive) setConfig(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const faqs = useMemo(() => config?.help_faqs || [], [config]);
  const supportEmail = config?.support_email || "";
  const supportPhone = config?.support_phone || "";
  const supportWhatsapp = config?.support_whatsapp || "";

  const submit = async () => {
    setError(null);
    if (!subject.trim() || !message.trim()) {
      setError("Please fill in both subject and message.");
      return;
    }
    setBusy(true);
    try {
      await submitHelpRequest({
        subject: subject.trim(),
        message: message.trim(),
        category,
        email: email.trim(),
        phone: phone.trim(),
      });
      setDone(true);
      setSubject("");
      setMessage("");
    } catch (e: any) {
      setError(e?.message || "Could not submit your request. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const telHref = supportPhone ? `tel:${supportPhone.replace(/\D/g, "")}` : null;
  const waHref = supportWhatsapp
    ? `https://wa.me/${supportWhatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hi! I need help with my Vyapkart order.")}`
    : null;

  return (
    <div className="min-h-screen bg-gray-50 pb-24 md:pb-8">
      {/* Header */}
      <div className="bg-meesho-pink text-white px-4 py-4">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <Link href="/" className="text-white text-2xl leading-none" aria-label="Back">
            ‹
          </Link>
          <h1 className="text-lg font-bold">Help &amp; Support</h1>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-5">
        {/* Quick contact cards */}
        <div className="grid grid-cols-2 gap-3">
          {telHref && (
            <a
              href={telHref}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex flex-col items-center text-center"
            >
              <div className="text-2xl mb-1">📞</div>
              <div className="text-sm font-semibold text-gray-900">Call Us</div>
              <div className="text-xs text-gray-500 mt-0.5">{supportPhone}</div>
            </a>
          )}
          {waHref && (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex flex-col items-center text-center"
            >
              <div className="text-2xl mb-1">💬</div>
              <div className="text-sm font-semibold text-gray-900">WhatsApp</div>
              <div className="text-xs text-gray-500 mt-0.5">Chat with us</div>
            </a>
          )}
          {supportEmail && (
            <a
              href={`mailto:${supportEmail}`}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex flex-col items-center text-center"
            >
              <div className="text-2xl mb-1">✉️</div>
              <div className="text-sm font-semibold text-gray-900">Email</div>
              <div className="text-xs text-gray-500 mt-0.5">{supportEmail}</div>
            </a>
          )}
          <Link
            href="/refer"
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 flex flex-col items-center text-center"
          >
            <div className="text-2xl mb-1">🎁</div>
            <div className="text-sm font-semibold text-gray-900">Refer &amp; Earn</div>
            <div className="text-xs text-gray-500 mt-0.5">Share &amp; get rewards</div>
          </Link>
        </div>

        {/* Help center URL */}
        {config?.help_url && (
          <a
            href={config.help_url}
            target="_blank"
            rel="noopener noreferrer"
            className="block bg-white rounded-xl shadow-sm border border-gray-100 p-4 text-center"
          >
            <div className="text-sm font-semibold text-meesho-pink">Visit our Help Center →</div>
          </a>
        )}

        {/* FAQ accordion */}
        {faqs.length > 0 && (
          <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 font-bold text-gray-900 text-sm">
              Frequently Asked Questions
            </div>
            <div className="divide-y divide-gray-100">
              {faqs.map((f, i) => (
                <div key={i}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left"
                  >
                    <span className="text-sm font-medium text-gray-800">{f.question}</span>
                    <span className="text-gray-400 shrink-0">{openFaq === i ? "−" : "+"}</span>
                  </button>
                  {openFaq === i && (
                    <p className="px-4 pb-3 text-sm text-gray-600 leading-relaxed">{f.answer}</p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Support request form */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 font-bold text-gray-900 text-sm">
            Raise a Support Request
          </div>
          <div className="p-4 space-y-3">
            {done ? (
              <div className="text-center py-8">
                <div className="text-4xl mb-2">✅</div>
                <p className="text-gray-900 font-semibold">Request submitted!</p>
                <p className="text-sm text-gray-500 mt-1">
                  Our support team will get back to you shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setDone(false)}
                  className="mt-4 px-5 py-2 rounded-lg bg-meesho-pink text-white text-sm font-semibold"
                >
                  Raise another
                </button>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={inputCls}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Where is my order?"
                    className={inputCls}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Email</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1">Mobile</label>
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/[^\d]/g, "").slice(0, 10))}
                      placeholder="10-digit mobile"
                      className={inputCls}
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    rows={4}
                    placeholder="Describe your issue…"
                    className={inputCls}
                  />
                </div>
                {error && <p className="text-xs text-red-500">{error}</p>}
                <button
                  type="button"
                  onClick={submit}
                  disabled={busy}
                  className="w-full py-2.5 rounded-lg bg-meesho-pink text-white text-sm font-semibold disabled:opacity-60"
                >
                  {busy ? "Submitting…" : "Submit Request"}
                </button>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
