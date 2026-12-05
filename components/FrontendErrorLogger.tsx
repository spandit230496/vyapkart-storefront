"use client";

import { useEffect } from "react";
import { logFrontendError } from "@/lib/api";

/**
 * Installs global browser error handlers that report uncaught exceptions and
 * unhandled promise rejections to the backend's `log_frontend_error` endpoint
 * (which writes them into the Frappe Error Log). Mount this once, high in the
 * tree (app/layout.tsx), as a side-effect-only component.
 *
 * Light dedup: the same error message+source within a short window is reported
 * once, so a render loop can't spam the log.
 */
export default function FrontendErrorLogger() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    const seen = new Map<string, number>();
    const REPORT_WINDOW_MS = 30_000;
    const MAX_PER_WINDOW = 3;

    const shouldReport = (key: string): boolean => {
      const now = Date.now();
      const count = seen.get(key) ?? 0;
      if (count >= MAX_PER_WINDOW) return false;
      seen.set(key, count + 1);
      // Schedule cleanup of the window so the map doesn't grow unbounded.
      setTimeout(() => seen.delete(key), REPORT_WINDOW_MS);
      return true;
    };

    const report = (payload: {
      message?: string | null;
      source?: string | null;
      lineno?: number | null;
      colno?: number | null;
      stack?: string | null;
    }) => {
      const key = `${payload.source ?? ""}:${payload.lineno ?? ""}:${payload.message ?? ""}`;
      if (!shouldReport(key)) return;
      const path =
        typeof window !== "undefined" ? window.location.pathname + window.location.search : undefined;
      void logFrontendError({ ...payload, path });
    };

    const onError = (event: ErrorEvent) => {
      report({
        message: event.message || (event.error ? String(event.error) : "Unknown error"),
        source: event.filename || undefined,
        lineno: event.lineno || undefined,
        colno: event.colno || undefined,
        stack: event.error && event.error.stack ? String(event.error.stack) : undefined,
      });
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      let message: string;
      let stack: string | undefined;
      if (reason instanceof Error) {
        message = reason.message;
        stack = reason.stack;
      } else if (typeof reason === "string") {
        message = reason;
      } else {
        try {
          message = JSON.stringify(reason);
        } catch {
          message = String(reason);
        }
      }
      report({ message, stack });
    };

    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return null;
}
