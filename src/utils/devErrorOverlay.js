import React from "react";
import * as Sentry from "@sentry/react";

// Track if the overlay is already showing to avoid duplicates
let isOverlayShowing = false;

/**
 * Resets the overlay state (used for unit testing).
 */
export function resetOverlayShowingForTesting() {
  isOverlayShowing = false;
}

/**
 * Formats a single Sentry telemetry breadcrumb into HTML.
 */
const formatBreadcrumb = (crumb) => {
  const ts = crumb.timestamp;
  let time = "";
  if (ts) {
    const date = new Date(ts > 1000000000000 ? ts : ts * 1000);
    time = date.toLocaleTimeString();
  }
  const levelColor = crumb.level === "error" ? "#ef4444" : crumb.level === "warning" ? "#f59e0b" : "#9ca3af";
  const typeStr = crumb.category ? `[${crumb.category}]` : crumb.type ? `[${crumb.type}]` : "";
  const msg = crumb.message || (crumb.data ? JSON.stringify(crumb.data) : "");
  return `
    <div style="display: flex; gap: 12px; font-size: 0.8rem; font-family: monospace; border-bottom: 1px solid rgba(255,255,255,0.03); padding: 6px 0; align-items: flex-start;">
      <span style="color: #6b7280; min-width: 80px; flex-shrink: 0;">${time}</span>
      <span style="color: ${levelColor}; font-weight: bold; min-width: 60px; text-transform: uppercase; flex-shrink: 0;">${crumb.level || "info"}</span>
      <span style="color: #3b82f6; font-weight: 500; min-width: 100px; flex-shrink: 0; word-break: break-all;">${typeStr}</span>
      <span style="color: #e5e7eb; flex: 1; word-break: break-all;">${msg}</span>
    </div>
  `;
};



/**
 * Generates and displays a premium, full-screen glassmorphic error overlay.
 * Uses vanilla DOM injection to ensure it renders even if React has crashed.
 * 
 * @param {Error} error The error object
 * @param {Object} context Additional context details (e.g., componentStack, event, hint)
 */
export function showDevErrorOverlay(error, context = {}) {
  if (isOverlayShowing) return;
  isOverlayShowing = true;

  const errorOverlay = document.createElement("div");
  errorOverlay.id = "dev-error-overlay";
  
  // Style the overlay
  Object.assign(errorOverlay.style, {
    position: "fixed",
    top: "0",
    left: "0",
    width: "100vw",
    height: "100vh",
    background: "rgba(10, 10, 15, 0.8)",
    backdropFilter: "blur(12px)",
    WebkitBackdropFilter: "blur(12px)",
    zIndex: "999999",
    color: "#f3f4f6",
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    boxSizing: "border-box",
  });

  // Normalize error parameter to an Error object if it is a string or other type
  let errorObj = error;
  if (!(error instanceof Error)) {
    errorObj = new Error(error ? String(error) : "An unhandled runtime error occurred.");
  }

  const event = context.event;
  const componentStack = context.componentStack || event?.extra?.componentStack || "";
  const breadcrumbs = event?.breadcrumbs || [];

  const errorName = errorObj.name || "Error";
  const rawErrorMessage = errorObj.message || "An unhandled runtime error occurred.";
  const stackTrace = errorObj.stack || "No stack trace available.";

  // Extract Rust backtrace if present in the error message
  let errorMessage = rawErrorMessage;
  let rustBacktrace = "";
  if (rawErrorMessage.includes("Rust Backtrace:")) {
    const parts = rawErrorMessage.split("Rust Backtrace:");
    errorMessage = parts[0].trim();
    rustBacktrace = parts[1] ? parts[1].trim() : "";
  }

  // Build metadata
  const metadata = {
    "App Version": import.meta.env.VITE_APP_VERSION || "0.1.45 (Dev)",
    "Environment": "Development (Local Mode)",
    "Platform": navigator.platform,
    "User Agent": navigator.userAgent,
    "Screen Resolution": `${window.screen.width}x${window.screen.height}`,
    "Window Size": `${window.innerWidth}x${window.innerHeight}`,
    "Time": new Date().toLocaleString(),
  };

  if (event) {
    if (event.tags) {
      Object.entries(event.tags).forEach(([key, val]) => {
        metadata[`Tag: ${key}`] = val;
      });
    }
    if (event.user) {
      metadata["User"] = typeof event.user === "object" ? JSON.stringify(event.user) : String(event.user);
    }
    if (event.extra) {
      Object.entries(event.extra).forEach(([key, val]) => {
        // Skip componentStack since it is displayed in its own section
        if (key === "componentStack") return;
        metadata[`Extra: ${key}`] = typeof val === "object" ? JSON.stringify(val) : String(val);
      });
    }
  }

  // HTML content of the overlay card
  errorOverlay.innerHTML = `
    <style>
      #btn-reload-app:hover {
        background: #dc2626 !important;
      }
      #btn-copy-error:hover {
        background: rgba(255, 255, 255, 0.12) !important;
      }
      /* Custom scrollbar styling for dev overlay */
      .dev-error-scroll::-webkit-scrollbar {
        width: 8px;
        height: 8px;
      }
      .dev-error-scroll::-webkit-scrollbar-track {
        background: rgba(0, 0, 0, 0.2);
        border-radius: 4px;
      }
      .dev-error-scroll::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.1);
        border-radius: 4px;
      }
      .dev-error-scroll::-webkit-scrollbar-thumb:hover {
        background: rgba(255, 255, 255, 0.2);
      }
    </style>
    <div style="
      background: rgba(25, 25, 35, 0.65);
      border: 1px solid rgba(239, 68, 68, 0.25);
      border-radius: 16px;
      width: 100%;
      max-width: 1000px;
      height: 90vh;
      display: flex;
      flex-direction: column;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
      overflow: hidden;
    ">
      <!-- Header -->
      <div style="
        padding: 20px 24px;
        background: rgba(239, 68, 68, 0.1);
        border-bottom: 1px solid rgba(239, 68, 68, 0.2);
        display: flex;
        justify-content: space-between;
        align-items: center;
      ">
        <div style="display: flex; align-items: center; gap: 12px; min-width: 0; flex: 1; margin-right: 16px;">
          <div style="
            background: #ef4444;
            color: #fff;
            font-size: 0.75rem;
            font-weight: 700;
            padding: 4px 8px;
            border-radius: 6px;
            letter-spacing: 0.05em;
            flex-shrink: 0;
          ">CRASH REPORT</div>
          <h2 style="margin: 0; font-size: 1.15rem; font-weight: 700; color: #fca5a5; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
            ${errorName}: ${errorMessage}
          </h2>
        </div>
        <div style="display: flex; gap: 10px; flex-shrink: 0;">
          <button id="btn-copy-error" style="
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.1);
            color: #d1d5db;
            padding: 8px 16px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 0.85rem;
            font-weight: 600;
            transition: background 0.2s;
          ">Copy Details</button>
          <button id="btn-reload-app" style="
            background: #ef4444;
            border: none;
            color: white;
            padding: 8px 16px;
            border-radius: 8px;
            cursor: pointer;
            font-size: 0.85rem;
            font-weight: 600;
            transition: background 0.2s;
          ">Reload App</button>
        </div>
      </div>

      <!-- Main Body -->
      <div class="dev-error-scroll" style="
        padding: 24px;
        overflow-y: auto;
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 20px;
      ">
        <!-- Rust Backtrace Section -->
        ${rustBacktrace ? `
        <div>
          <h3 style="margin: 0 0 10px 0; font-size: 0.95rem; text-transform: uppercase; letter-spacing: 0.05em; color: #fca5a5;">
            Rust Backtrace
          </h3>
          <pre class="dev-error-scroll" style="
            margin: 0;
            background: rgba(127, 29, 29, 0.15);
            border: 1px solid rgba(239, 68, 68, 0.25);
            border-radius: 8px;
            padding: 16px;
            color: #fca5a5;
            font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
            font-size: 0.85rem;
            line-height: 1.5;
            overflow-x: auto;
            white-space: pre-wrap;
          ">${rustBacktrace}</pre>
        </div>
        ` : ''}

        <!-- Stack Trace Section -->
        <div>
          <h3 style="margin: 0 0 10px 0; font-size: 0.95rem; text-transform: uppercase; letter-spacing: 0.05em; color: #9ca3af;">
            JavaScript Stack Trace
          </h3>
          <pre class="dev-error-scroll" style="
            margin: 0;
            background: rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(255, 255, 255, 0.05);
            border-radius: 8px;
            padding: 16px;
            color: #fda4af;
            font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
            font-size: 0.85rem;
            line-height: 1.5;
            overflow-x: auto;
            white-space: pre-wrap;
          ">${stackTrace}</pre>
        </div>

        <!-- React Component Stack -->
        ${componentStack ? `
        <div>
          <h3 style="margin: 0 0 10px 0; font-size: 0.95rem; text-transform: uppercase; letter-spacing: 0.05em; color: #9ca3af;">
            React Component Stack
          </h3>
          <pre class="dev-error-scroll" style="
            margin: 0;
            background: rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(255, 255, 255, 0.05);
            border-radius: 8px;
            padding: 16px;
            color: #cbd5e1;
            font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
            font-size: 0.85rem;
            line-height: 1.5;
            overflow-x: auto;
            white-space: pre-wrap;
          ">${componentStack}</pre>
        </div>
        ` : ''}

        <!-- Telemetry Breadcrumbs -->
        ${breadcrumbs.length > 0 ? `
        <div>
          <h3 style="margin: 0 0 10px 0; font-size: 0.95rem; text-transform: uppercase; letter-spacing: 0.05em; color: #9ca3af;">
            Telemetry Breadcrumbs (Last 10 Actions)
          </h3>
          <div class="dev-error-scroll" style="
            margin: 0;
            background: rgba(0, 0, 0, 0.35);
            border: 1px solid rgba(255, 255, 255, 0.05);
            border-radius: 8px;
            padding: 12px 16px;
            max-height: 220px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
          ">
            ${breadcrumbs.slice(-10).map(formatBreadcrumb).join('')}
          </div>
        </div>
        ` : ''}

        <!-- Environment Metadata Grid -->
        <div>
          <h3 style="margin: 0 0 10px 0; font-size: 0.95rem; text-transform: uppercase; letter-spacing: 0.05em; color: #9ca3af;">
            Environment & Sentry Context Details
          </h3>
          <div style="
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 12px;
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid rgba(255, 255, 255, 0.05);
            border-radius: 8px;
            padding: 16px;
          ">
            ${Object.entries(metadata).map(([key, val]) => `
              <div style="display: flex; flex-direction: column; gap: 4px;">
                <span style="font-size: 0.75rem; color: #6b7280; text-transform: uppercase; font-weight: 600;">${key}</span>
                <span style="font-size: 0.85rem; color: #e5e7eb; word-break: break-all;">${val}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
      
      <!-- Footer Info -->
      <div style="
        padding: 12px 24px;
        background: rgba(0, 0, 0, 0.2);
        border-top: 1px solid rgba(255, 255, 255, 0.05);
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 0.8rem;
        color: #6b7280;
      ">
        <span>Sentry telemetry intercepted and bypassed locally. No quota consumed.</span>
        <span>SpectraSpace Local Dev Overlay</span>
      </div>
    </div>
  `;

  document.body.appendChild(errorOverlay);

  // Attach button event handlers
  document.getElementById("btn-reload-app")?.addEventListener("click", () => {
    window.location.reload();
  });

  document.getElementById("btn-copy-error")?.addEventListener("click", () => {
    const crumbsText = breadcrumbs.length > 0
      ? breadcrumbs
          .slice(-10)
          .map((c) => {
            const dateStr = c.timestamp
              ? new Date(c.timestamp > 1000000000000 ? c.timestamp : c.timestamp * 1000).toLocaleTimeString()
              : "";
            return `- [${dateStr}] [${c.level || "info"}] [${c.category || c.type || ""}] ${c.message || JSON.stringify(c.data)}`;
          })
          .join("\n")
      : "No telemetry breadcrumbs available.";

    const metadataText = Object.entries(metadata)
      .map(([key, val]) => `- **${key}**: ${val}`)
      .join("\n");

    const copyText = `
# SpectraSpace Crash Report (For LLM Debugging)

Please analyze this runtime crash report and provide a step-by-step resolution/fix.

## Error Summary
- **Type**: ${errorName}
- **Message**: ${errorMessage}
- **Detected Time**: ${new Date().toLocaleString()}

## Environment & Sentry Context
${metadataText}

${rustBacktrace ? `## Rust Backtrace
\`\`\`text
${rustBacktrace}
\`\`\`
` : ""}

## JavaScript Stack Trace
\`\`\`javascript
${stackTrace}
\`\`\`

${componentStack ? `## React Component Stack
\`\`\`jsx
${componentStack}
\`\`\`
` : ""}

## Recent Telemetry Breadcrumbs
${crumbsText}

---
*Generated by SpectraSpace Local Dev Error Overlay*
`.trim();
    
    navigator.clipboard.writeText(copyText).then(() => {
      const btn = document.getElementById("btn-copy-error");
      if (btn) {
        btn.innerText = "Copied!";
        setTimeout(() => btn.innerText = "Copy Details", 2000);
      }
    });
  });
}

/**
 * Registers global listeners for window errors and unhandled promise rejections.
 */
export function initDevErrorOverlay() {
  if (!import.meta.env.DEV) return;

  window.addEventListener("error", (event) => {
    if (event.error) {
      window.__lastRawError = event.error;
    }
    // If Sentry is initialized, let Sentry's beforeSend handle it
    if (Sentry.getClient()) return;

    // Ignore resource loading errors (like images) which don't have an error object
    if (event.error) {
      showDevErrorOverlay(event.error);
    }
  });

  window.addEventListener("unhandledrejection", (event) => {
    window.__lastRawError = event.reason;
    // If Sentry is initialized, let Sentry's beforeSend handle it
    if (Sentry.getClient()) return;

    const reason = event.reason;
    const error = reason instanceof Error ? reason : new Error(String(reason));
    showDevErrorOverlay(error);
  });
}

/**
 * React Error Boundary class component that intercepts render failures
 * and redirects them to the Sentry capture client or vanilla DOM overlay.
 */
export class DevErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    if (import.meta.env.DEV) {
      if (Sentry.getClient()) {
        // Log error with componentStack context so Sentry handles it,
        // which triggers beforeSend and displays the overlay with breadcrumbs.
        Sentry.captureException(error, {
          extra: { componentStack: errorInfo.componentStack }
        });
      } else {
        // Fallback if Sentry is not initialized
        showDevErrorOverlay(error, { componentStack: errorInfo.componentStack });
      }
    }
  }

  render() {
    if (this.state.hasError && import.meta.env.DEV) {
      // Return null to prevent React from cascading the crash,
      // the raw DOM overlay takes care of the screen.
      return null;
    }
    return this.props.children;
  }
}
