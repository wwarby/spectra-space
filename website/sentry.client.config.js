import * as Sentry from "@sentry/nextjs";
import { showDevErrorOverlay, initDevErrorOverlay } from "./src/utils/devErrorOverlay";

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN;
const isDev = process.env.NODE_ENV === "development";

const appVersion = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA || "web-1.0.0";

function shouldReportError(event) {
  try {
    if (typeof window === "undefined" || typeof localStorage === "undefined") {
      return true;
    }
    const value = event.exception?.values?.[0]?.value || event.message || "";
    const type = event.exception?.values?.[0]?.type || "Error";
    const key = `${type}:${value}`;
    if (!value) return true;

    const storageKey = "spectra-space-reported-errors";
    let reported = {};
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        reported = JSON.parse(stored);
      }
    } catch {
      reported = {};
    }

    // If we already reported this error signature in this version, don't report it again
    if (reported[key] && reported[key].version === appVersion) {
      return false;
    }

    // Mark as reported
    reported[key] = {
      version: appVersion,
      timestamp: Date.now()
    };

    // Clean up old entries
    const cleanReported = {};
    for (const [k, v] of Object.entries(reported)) {
      if (v && v.version === appVersion) {
        cleanReported[k] = v;
      }
    }

    try {
      localStorage.setItem(storageKey, JSON.stringify(cleanReported));
    } catch {
      return true;
    }
  } catch {
    return true;
  }
  return true;
}

Sentry.init({
  dsn: SENTRY_DSN || "https://placeholder@sentry.io/123456",
  environment: process.env.NODE_ENV || "development",
  beforeSend(event, hint) {
    if (isDev) {
      const rawErr = hint?.originalException || (typeof window !== "undefined" ? window.__lastRawError : null);
      let originalError;
      if (rawErr instanceof Error) {
        originalError = rawErr;
      } else if (rawErr) {
        originalError = new Error(String(rawErr));
      } else {
        originalError = new Error(event.exception?.values?.[0]?.value || "Unknown Error");
      }
      showDevErrorOverlay(originalError, { event, hint });
      return null; // Prevents transmitting the error to Sentry's servers
    }
    if (!shouldReportError(event)) {
      return null;
    }
    return event;
  },
});

if (isDev) {
  initDevErrorOverlay();
}
