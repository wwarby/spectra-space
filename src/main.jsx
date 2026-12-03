import React from "react";
import ReactDOM from "react-dom/client";
import AppShell from "./AppShell";
import "./index.css";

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
