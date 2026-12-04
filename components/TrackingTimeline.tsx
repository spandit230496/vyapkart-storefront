"use client";

import { useState } from "react";
import type { LogisticsTracking } from "@/lib/api";

/** Ordered tracking steps. "Placed" is always the first step. */
const STEPS = ["Placed", "Accepted", "Picked Up", "In Transit", "Out for Delivery", "Delivered"];

/** Statuses that end the journey (no further steps get highlighted). */
const TERMINAL = new Set(["Delivered", "Failed", "Cancelled"]);

const STEP_ICONS: Record<string, string> = {
  Placed: "🧾",
  Accepted: "📦",
  "Picked Up": "📤",
  "In Transit": "🚚",
  "Out for Delivery": "🛵",
  Delivered: "✅",
};

function stepIndex(status: string | null | undefined): number {
  if (!status) return 0;
  const idx = STEPS.indexOf(status);
  return idx === -1 ? 0 : idx;
}

function fmtDate(ts?: string | null): string {
  if (!ts) return "";
  const d = new Date(ts);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function TrackingTimeline({ logistics }: { logistics?: LogisticsTracking | null }) {
  const [open, setOpen] = useState(true);
  if (!logistics) return null;

  // Source the current step from fulfillment_status when present, else logistics.
  const status =
    logistics.fulfillment_status ||
    logistics.logistics_status ||
    null;
  const log = (logistics.status_log || []).filter((e) => e && e.status);
  const current = stepIndex(status);
  const terminal = status ? TERMINAL.has(status) : false;
  const sentToLogistics = !!status && status !== "Not Sent to Logistics";
  const hasLog = log.length > 0;

  // Build one entry per step, pulling the matching log row (latest wins).
  const entries = STEPS.map((step, i) => {
    const match = [...log].reverse().find((e) => e.status === step);
    return { step, i, log: match };
  });

  // Warehouse/hub = the last non-null location seen before the current status.
  const warehouseLocations = log.filter((e) => e.location).map((e) => e.location);
  const lastLocation = warehouseLocations[warehouseLocations.length - 1] || null;

  if (!sentToLogistics && !hasLog) {
    return (
      <div className="bg-white border border-gray-100 rounded-lg mb-4 overflow-hidden">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 text-left"
          aria-expanded={open}
        >
          <span className="font-bold text-gray-900 text-sm">Track your order</span>
          <Chevron open={open} />
        </button>
        {open && (
          <div className="px-4 pb-3 text-sm text-gray-500">
            <span className="mr-1.5">📦</span> Your order is being prepared. Tracking will appear once
            it&apos;s sent to logistics.
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-100 rounded-lg mb-4 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-bold text-gray-900 text-sm">Track your order</span>
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full font-medium shrink-0 ${
              status === "Delivered"
                ? "bg-meesho-green text-white"
                : status === "Failed" || status === "Cancelled"
                ? "bg-red-100 text-red-700"
                : "bg-meesho-pink/10 text-meesho-pink"
            }`}
          >
            {status || "In progress"}
          </span>
        </div>
        <Chevron open={open} />
      </button>

      {open && (
        <div className="px-4 pb-4">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-xs text-gray-500 truncate">
              {logistics.logistics_provider ? (
                <>
                  Shipping via{" "}
                  <span className="font-medium text-gray-700">{logistics.logistics_provider}</span>
                </>
              ) : (
                "Logistics partner will be assigned shortly"
              )}
            </span>
            {logistics.tracking_number && (
              <span className="text-[11px] text-gray-500 shrink-0">
                AWB:{" "}
                <span className="font-mono font-medium text-gray-700">
                  {logistics.tracking_number}
                </span>
              </span>
            )}
          </div>

          {/* Current status banner */}
          <div className="mt-2">
            <div className="text-sm font-semibold text-gray-900">{status || "Order placed"}</div>
            {status === "Delivered" && (
              <div className="text-xs text-meesho-green font-medium">
                Your order has been delivered 🎉
              </div>
            )}
            {status === "Out for Delivery" && (
              <div className="text-xs text-gray-500">
                Your rider is on the way — keep your phone handy.
              </div>
            )}
            {status === "In Transit" && (
              <div className="text-xs text-gray-500">
                {logistics.logistics_provider ? (
                  <>
                    Your parcel is on the move with{" "}
                    <span className="font-semibold text-gray-800">{logistics.logistics_provider}</span>.
                  </>
                ) : (
                  "Your parcel is moving through our network."
                )}
              </div>
            )}
          </div>

          {/* Warehouse / hub chip */}
          {lastLocation && (
            <div className="flex items-center gap-1.5 text-xs text-gray-600 bg-gray-50 border border-gray-100 rounded-md px-2.5 py-1.5 mt-2">
              <span>🏬</span>
              <span>
                {status === "Delivered"
                  ? "Delivered from"
                  : status === "Out for Delivery"
                  ? "Out for delivery from"
                  : "Current hub"}
                : <span className="font-semibold text-gray-800">{lastLocation}</span>
              </span>
            </div>
          )}

          {/* Timeline */}
          <ol className="mt-4">
            {entries.map(({ step, i, log: entry }) => {
              const isCurrent = i === current && !terminal;
              const done = i < current || (i === current && terminal);
              const active = done || isCurrent;
              return (
                <li key={step} className="flex gap-3 pb-4 last:pb-0">
                  {/* Icon + connector */}
                  <div className="flex flex-col items-center shrink-0">
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-[13px] border-2 ${
                        done
                          ? "bg-meesho-green border-meesho-green text-white"
                          : isCurrent
                          ? "bg-meesho-pink border-meesho-pink text-white shadow-sm"
                          : "bg-white border-gray-300 text-gray-300"
                      }`}
                    >
                      {done ? "✓" : STEP_ICONS[step] || "•"}
                    </span>
                    {i < STEPS.length - 1 && (
                      <span
                        className={`w-0.5 flex-1 mt-1 rounded ${done ? "bg-meesho-green" : "bg-gray-200"}`}
                      />
                    )}
                  </div>
                  {/* Text */}
                  <div className={`pt-0.5 min-w-0 ${active ? "" : "opacity-45"}`}>
                    <div
                      className={`text-sm font-medium ${
                        isCurrent ? "text-meesho-pink" : done ? "text-gray-900" : "text-gray-400"
                      }`}
                    >
                      {step}
                      {isCurrent && (
                        <span className="ml-1.5 text-[10px] font-semibold text-meesho-pink">
                          • Current
                        </span>
                      )}
                    </div>
                    {entry?.timestamp && (
                      <div className="text-[11px] text-gray-500 mt-0.5">{fmtDate(entry.timestamp)}</div>
                    )}
                    {entry?.location && (
                      <div className="text-[11px] text-gray-400 mt-0.5">📍 {entry.location}</div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {status === "Failed" || status === "Cancelled" ? (
            <div className="mt-1 text-xs text-red-600 bg-red-50 border border-red-100 rounded-md px-2.5 py-1.5">
              {status === "Failed"
                ? "Delivery failed — our team will contact you."
                : "This order was cancelled."}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`text-gray-400 transition-transform shrink-0 ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
