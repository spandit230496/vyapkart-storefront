"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  getPaymentHistory,
  getReturnRequests,
  createReturnRequest,
  getOrder,
  type PaymentHistoryItem,
  type ReturnRequest,
} from "@/lib/api";
import { formatINR } from "@/lib/format";

type Tab = "all" | "paid" | "pending" | "failed" | "refund";

export default function PaymentsPage() {
  const [payments, setPayments] = useState<PaymentHistoryItem[]>([]);
  const [returns, setReturns] = useState<ReturnRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [filter, setFilter] = useState<Tab>("all");
  const [showModal, setShowModal] = useState(false);
  const [modalOrder, setModalOrder] = useState<string | null>(null);
  const [orderItems, setOrderItems] = useState<{ product: string; item_name: string; qty: number; image?: string }[]>([]);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const [reqType, setReqType] = useState<"Return" | "Replace">("Return");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const refresh = () => {
    return Promise.all([getPaymentHistory(), getReturnRequests()])
      .then(([ph, rr]) => {
        setPayments(ph.payments || []);
        setReturns(rr.requests || []);
        setLoggedIn(true);
      })
      .catch(() => setLoggedIn(false))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = payments.filter((p) => {
    if (filter === "all") return true;
    if (filter === "paid") return p.type === "payment" && p.status === "Paid";
    if (filter === "pending") return p.type === "payment" && (p.status === "Pending" || p.status === "Unpaid");
    if (filter === "failed") return p.type === "payment" && (p.status === "Failed" || p.status === "Refunded");
    if (filter === "refund") return p.type === "refund";
    return false;
  });

  const totalPaid = payments.filter((p) => p.type === "payment" && p.status === "Paid").reduce((s, p) => s + (p.amount || 0), 0);
  const totalRefund = returns.filter((r) => r.status === "Approved" || r.status === "Completed").reduce((s, r) => s + (r.refund_amount || 0), 0);

  const openReturn = async (order: string) => {
    setModalOrder(order);
    setSelected({});
    setReason("");
    setReqType("Return");
    setShowModal(true);
    try {
      const d = await getOrder(order);
      setOrderItems((d.items || []).map((it: any) => ({ product: it.product, item_name: it.item_name, qty: it.qty, image: it.image })));
    } catch {
      setOrderItems([]);
    }
  };

  const submitReturn = async () => {
    if (!modalOrder) return;
    const items = Object.entries(selected)
      .filter(([, v]) => v)
      .map(([product]) => ({ product, qty: 1 }));
    if (items.length === 0) {
      alert("Select at least one item to return or replace.");
      return;
    }
    setSubmitting(true);
    try {
      await createReturnRequest(modalOrder, reqType, reason, items);
      setShowModal(false);
      await refresh();
    } catch (e: any) {
      alert(e?.message || "Could not submit return request");
    } finally {
      setSubmitting(false);
    }
  };

  const statusBadge = (s: string) => {
    const map: Record<string, string> = {
      Pending: "bg-amber-100 text-amber-700",
      Approved: "bg-blue-100 text-blue-700",
      Completed: "bg-green-100 text-green-700",
      Rejected: "bg-red-100 text-red-700",
      Cancelled: "bg-gray-100 text-gray-500",
    };
    return map[s] || "bg-gray-100 text-gray-600";
  };

  if (loading) {
    return <div className="max-w-md mx-auto px-4 py-20 text-center text-gray-400">Loading…</div>;
  }

  if (!loggedIn) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="text-5xl mb-4">🔒</div>
        <p className="text-gray-500 mb-4">Please log in to view payments.</p>
        <Link href="/account" className="text-meesho-pink font-semibold">Log in</Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto px-4 py-6">
      <nav className="text-xs text-gray-400 mb-3">
        <Link href="/account" className="hover:text-meesho-pink">Account</Link>
        <span className="mx-1">/</span>
        <span className="text-gray-600">Payment & Refund</span>
      </nav>

      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold text-gray-900">Payment & Refund</h1>
        <span className="text-xs font-semibold text-meesho-green">{formatINR(totalPaid)} paid</span>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto no-scrollbar">
        {(["all", "paid", "pending", "failed", "refund"] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setFilter(t)}
            className={`px-3 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap ${
              filter === t ? "bg-meesho-pink text-white" : "bg-gray-100 text-gray-700"
            }`}
          >
            {t === "all" ? "All" : t === "paid" ? "Paid" : t === "pending" ? "Pending" : t === "failed" ? "Failed" : `Refund (${returns.length})`}
          </button>
        ))}
      </div>

      {/* Refund tab */}
      {filter === "refund" ? (
        returns.length > 0 ? (
          <div className="space-y-3">
            <div className="bg-white border border-gray-100 rounded-lg p-4 flex items-center justify-between">
              <span className="text-sm text-gray-600">Total refunded</span>
              <span className="font-bold text-meesho-green">{formatINR(totalRefund)}</span>
            </div>
            {returns.map((r) => (
              <div key={r.name} className="bg-white border border-gray-100 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{r.request_type === "Replace" ? "🔄" : "↩️"}</span>
                    <div>
                      <span className="text-sm font-semibold text-gray-900">{r.order}</span>
                      <div className="text-[11px] text-gray-400">{r.request_type} · {r.date}</div>
                    </div>
                  </div>
                  <span className="font-bold text-sm">{formatINR(r.refund_amount)}</span>
                </div>
                <div className="flex items-center justify-between mt-2">
                  <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${statusBadge(r.status)}`}>{r.status}</span>
                  <Link href={`/orders/${r.order}`} className="text-[11px] text-meesho-pink">View order →</Link>
                </div>
                {r.reason && <p className="text-[12px] text-gray-500 mt-2">Reason: {r.reason}</p>}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">↩️</div>
            <p className="text-sm">No refunds yet.</p>
          </div>
        )
      ) : filtered.length > 0 ? (
        <div className="space-y-3">
          {filtered.map((p, idx) => (
            <div key={p.order + idx} className="bg-white border border-gray-100 rounded-lg p-4">
              <Link href={`/orders/${p.order}`} className="block">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{p.type === "refund" ? "↩️" : p.method === "COD" ? "💵" : "💳"}</span>
                    <span className="text-sm font-semibold text-gray-900">{p.order}</span>
                  </div>
                  <span className="font-bold text-sm">{formatINR(p.amount)}</span>
                </div>
                <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                  <span>{p.type === "refund" ? "Refund" : p.method} · {new Date(p.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
                  <span className={`font-semibold ${p.status === "Paid" ? "text-meesho-green" : p.status === "Pending" || p.status === "Unpaid" ? "text-amber-600" : p.status === "Failed" ? "text-red-600" : "text-gray-500"}`}>
                    {p.status}
                  </span>
                </div>
                {(p.transaction_id || p.razorpay_payment_id || p.refund_request) && (
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-gray-400">
                    <span className="font-mono truncate max-w-[70%]">
                      Tx ID: {p.transaction_id || p.razorpay_payment_id || p.refund_request}
                    </span>
                    {p.gateway && <span className="shrink-0">{p.gateway}</span>}
                  </div>
                )}
                {p.refunded && (
                  <div className="mt-1 text-[11px] font-semibold text-meesho-green">
                    Refunded {formatINR(p.refund_amount || p.amount)}
                  </div>
                )}
              </Link>
              {/* Return / Replace action — only for PAID orders; never for Pending or Failed. */}
              {p.type === "payment" && p.status === "Paid" && p.order_status && p.order_status !== "Cancelled" && (
                <button
                  type="button"
                  onClick={() => openReturn(p.order)}
                  className="mt-2.5 w-full text-center text-[12px] font-semibold text-meesho-pink border border-meesho-pink/30 rounded-md py-2 hover:bg-meesho-pink/5"
                >
                  Return / Replace
                </button>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">💳</div>
          <p className="text-sm">No {filter !== "all" ? filter : ""} payments yet.</p>
        </div>
      )}

      {/* Return / Replace modal */}
      {showModal && modalOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center">
          <div className="bg-white w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-bold text-gray-900">Return / Replace</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-gray-400 text-xl leading-none">×</button>
            </div>
            <div className="text-xs text-gray-500 mb-3">Order {modalOrder}</div>

            <div className="mb-3">
              <div className="text-[12px] font-semibold text-gray-700 mb-1.5">Select items</div>
              {orderItems.length === 0 ? (
                <p className="text-[12px] text-gray-400">No items found.</p>
              ) : (
                <div className="space-y-2">
                  {orderItems.map((it) => (
                    <label key={it.product} className="flex items-center gap-3 border border-gray-100 rounded-md p-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!selected[it.product]}
                        onChange={(e) => setSelected((prev) => ({ ...prev, [it.product]: e.target.checked }))}
                        className="accent-meesho-pink"
                      />
                      <span className="text-[13px] text-gray-800 flex-1 line-clamp-1">{it.item_name}</span>
                      <span className="text-[12px] text-gray-500">Qty {it.qty}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="mb-3">
              <div className="text-[12px] font-semibold text-gray-700 mb-1.5">Request type</div>
              <div className="flex gap-2">
                {(["Return", "Replace"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setReqType(t)}
                    className={`flex-1 py-2 rounded-md text-[12px] font-semibold border ${
                      reqType === t ? "border-meesho-pink text-meesho-pink bg-meesho-pink/5" : "border-gray-200 text-gray-600"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-4">
              <div className="text-[12px] font-semibold text-gray-700 mb-1.5">Reason</div>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Tell us why you want to return or replace (e.g. damaged, wrong item)"
                rows={3}
                className="w-full text-[13px] border border-gray-200 rounded-md px-2.5 py-2 outline-none focus:border-meesho-pink resize-none"
              />
            </div>

            <button
              type="button"
              onClick={submitReturn}
              disabled={submitting}
              className="w-full py-2.5 rounded-md bg-meesho-pink text-white text-[13px] font-semibold disabled:opacity-50"
            >
              {submitting ? "Submitting…" : "Submit Request"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
