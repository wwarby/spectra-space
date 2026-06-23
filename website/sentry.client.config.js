import * as Sentry from "@sentry/nextjs";
import { showDevErrorOverlay, initDevErrorOverlay } from "./src/utils/devErrorOverlay";

const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN;
const isDev = process.env.NODE_ENV === "development";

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
    return event;
  },
});

if (isDev) {
  initDevErrorOverlay();
}
