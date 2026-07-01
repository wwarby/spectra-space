import React from "react";
import ReactDOM from "react-dom/client";
import * as Sentry from "@sentry/react";
import AppShell from "./AppShell";
import "./index.css";
import { initDevErrorOverlay, DevErrorBoundary, showDevErrorOverlay } from "./utils/devErrorOverlay";

// Register dev error overlay early
if (import.meta.env.DEV) {
  initDevErrorOverlay();
}

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
const isDev = import.meta.env.DEV;
const appVersion = import.meta.env.VITE_APP_VERSION || "0.0.0";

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

    // Clean up old entries to prevent memory leaks/bloat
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

if (isDev) {
  // Always initialize Sentry in dev mode, using placeholder if DSN is missing
  Sentry.init({
    dsn: SENTRY_DSN || "https://placeholder@sentry.io/123456",
    environment: "development",
    release: `spectra-space@${appVersion}`,
    beforeSend(event, hint) {
      const rawErr = hint?.originalException || window.__lastRawError;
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
    },
  });
} else if (SENTRY_DSN) {
  // Under production builds (App Store or TestFlight), retrieve actual environment from Rust
  import("@tauri-apps/api/core").then(({ invoke }) => {
    invoke("get_sentry_environment").then((env) => {
      Sentry.init({
        dsn: SENTRY_DSN,
        environment: env,
        release: `spectra-space@${appVersion}`,
        beforeSend(event) {
          if (!shouldReportError(event)) return null;
          return event;
        },
      });
    }).catch((err) => {
      console.error("Failed to retrieve Sentry environment:", err);
      Sentry.init({
        dsn: SENTRY_DSN,
        environment: "production",
        release: `spectra-space@${appVersion}`,
        beforeSend(event) {
          if (!shouldReportError(event)) return null;
          return event;
        },
      });
    });
  }).catch((err) => {
    console.error("Failed to import Tauri core:", err);
    Sentry.init({
      dsn: SENTRY_DSN,
      environment: "production",
      release: `spectra-space@${appVersion}`,
      beforeSend(event) {
        if (!shouldReportError(event)) return null;
        return event;
      },
    });
  });
}

// Intercept browser default context menu
document.addEventListener("contextmenu", (e) => {
  // Allow default context menu (inspect element) in dev mode with modifier keys
  if (import.meta.env.DEV && (e.altKey || e.metaKey || e.ctrlKey)) {
    return;
  }
  e.preventDefault();
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <DevErrorBoundary>
      <AppShell />
    </DevErrorBoundary>
  </React.StrictMode>,
);

