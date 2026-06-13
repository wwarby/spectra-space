import React from "react";
import ReactDOM from "react-dom/client";
import * as Sentry from "@sentry/react";
import App from "./App";

const SENTRY_DSN = import.meta.env.VITE_SENTRY_DSN;
if (SENTRY_DSN) {
  const isDev = import.meta.env.DEV;
  Sentry.init({
    dsn: SENTRY_DSN,
    environment: isDev ? "development" : "production",
    release: `spectra-space@0.1.0`, // Hardcoded app version matching tauri.conf.json
  });
}

// Intercept browser default context menu in production / release mode
if (process.env.NODE_ENV === "production" || !import.meta.env.DEV) {
  document.addEventListener("contextmenu", (e) => {
    e.preventDefault();
  });
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
