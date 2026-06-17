import React from "react";
import ReactDOM from "react-dom/client";
import * as Sentry from "@sentry/react";
import AppShell from "./AppShell";
import "./index.css";

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
if (SENTRY_DSN) {
  const isDev = import.meta.env.DEV;
  const appVersion = import.meta.env.VITE_APP_VERSION || "0.0.0";
  if (isDev) {
    Sentry.init({
      dsn: SENTRY_DSN,
      environment: "development",
      release: `spectra-space@${appVersion}`, // Dynamic app version matching package.json
    });
  } else {
    // Under production builds (App Store or TestFlight), retrieve actual environment from Rust
    import("@tauri-apps/api/core").then(({ invoke }) => {
      invoke("get_sentry_environment").then((env) => {
        Sentry.init({
          dsn: SENTRY_DSN,
          environment: env,
          release: `spectra-space@${appVersion}`,
        });
      }).catch((err) => {
        console.error("Failed to retrieve Sentry environment:", err);
        Sentry.init({
          dsn: SENTRY_DSN,
          environment: "production",
          release: `spectra-space@${appVersion}`,
        });
      });
    }).catch((err) => {
      console.error("Failed to import Tauri core:", err);
      Sentry.init({
        dsn: SENTRY_DSN,
        environment: "production",
        release: `spectra-space@${appVersion}`,
      });
    });
  }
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
    <AppShell />
  </React.StrictMode>,
);
