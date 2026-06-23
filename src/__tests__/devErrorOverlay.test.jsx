import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { showDevErrorOverlay, initDevErrorOverlay, resetOverlayShowingForTesting } from "../utils/devErrorOverlay";
import * as Sentry from "@sentry/react";

// Mock @sentry/react
vi.mock("@sentry/react", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getClient: vi.fn(),
    captureException: vi.fn()
  };
});

describe("DevErrorOverlay", () => {
  let mockElement;
  let mockBody;
  let mockWindowListeners = {};

  beforeEach(() => {
    resetOverlayShowingForTesting();
    
    mockElement = {
      id: "",
      style: {},
      innerHTML: "",
      addEventListener: vi.fn()
    };

    mockBody = {
      appendChild: vi.fn()
    };

    vi.stubGlobal("document", {
      createElement: vi.fn().mockReturnValue(mockElement),
      body: mockBody,
      getElementById: vi.fn().mockReturnValue({ addEventListener: vi.fn() })
    });

    mockWindowListeners = {};
    vi.stubGlobal("window", {
      addEventListener: vi.fn().mockImplementation((event, callback) => {
        mockWindowListeners[event] = callback;
      }),
      location: { reload: vi.fn() },
      screen: { width: 1920, height: 1080 },
      innerWidth: 1024,
      innerHeight: 768
    });

    vi.stubGlobal("navigator", {
      platform: "MacIntel",
      userAgent: "Test User Agent",
      clipboard: {
        writeText: vi.fn().mockResolvedValue()
      }
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it("injects the error overlay into DOM", () => {
    const testError = new Error("Simulated Error");
    showDevErrorOverlay(testError);

    expect(document.createElement).toHaveBeenCalledWith("div");
    expect(mockElement.id).toBe("dev-error-overlay");
    expect(mockBody.appendChild).toHaveBeenCalledWith(mockElement);
    expect(mockElement.innerHTML).toContain("Simulated Error");
    expect(mockElement.innerHTML).toContain("JavaScript Stack Trace");
  });

  it("extracts and displays Sentry breadcrumbs if available", () => {
    const testError = new Error("Telemetry Error");
    const mockContext = {
      event: {
        breadcrumbs: [
          {
            timestamp: 1782051840,
            category: "ui.click",
            message: "User clicked purchase button",
            level: "info"
          }
        ]
      }
    };

    showDevErrorOverlay(testError, mockContext);
    expect(mockElement.innerHTML).toContain("Telemetry Breadcrumbs (Last 10 Actions)");
    expect(mockElement.innerHTML).toContain("User clicked purchase button");
    expect(mockElement.innerHTML).toContain("[ui.click]");
  });

  it("extracts and displays Sentry tags and extra details", () => {
    const testError = new Error("Metadata Error");
    const mockContext = {
      event: {
        tags: {
          tier: "pro",
          scan_trigger: "automatic"
        },
        extra: {
          scanned_files_count: 42
        }
      }
    };

    showDevErrorOverlay(testError, mockContext);
    expect(mockElement.innerHTML).toContain("Tag: tier");
    expect(mockElement.innerHTML).toContain("pro");
    expect(mockElement.innerHTML).toContain("Tag: scan_trigger");
    expect(mockElement.innerHTML).toContain("automatic");
    expect(mockElement.innerHTML).toContain("Extra: scanned_files_count");
    expect(mockElement.innerHTML).toContain("42");
  });

  it("extracts and displays Rust backtrace if present in the error message", () => {
    const errorWithBacktrace = new Error(
      "Rust Runtime Exception: Access Denied\n\nRust Backtrace:\n   0: std::backtrace::Backtrace::force_capture\n   1: trigger_rust_error"
    );
    showDevErrorOverlay(errorWithBacktrace);

    expect(mockElement.innerHTML).toContain("Rust Backtrace");
    expect(mockElement.innerHTML).toContain("trigger_rust_error");
    expect(mockElement.innerHTML).toContain("Access Denied");
    // The main error title should show only the description, not the backtrace
    expect(mockElement.innerHTML).toContain("Access Denied");
  });

  it("registers global listeners under initDevErrorOverlay and calls showDevErrorOverlay on error", () => {
    vi.mocked(Sentry.getClient).mockReturnValue(null); // Sentry not active
    initDevErrorOverlay();

    expect(window.addEventListener).toHaveBeenCalledWith("error", expect.any(Function));
    expect(window.addEventListener).toHaveBeenCalledWith("unhandledrejection", expect.any(Function));

    // Simulate window error event
    const errorEvent = { error: new Error("Window Event Error") };
    mockWindowListeners["error"](errorEvent);

    expect(document.createElement).toHaveBeenCalledWith("div");
    expect(mockElement.innerHTML).toContain("Window Event Error");
  });

  it("skips raw window error overlay if Sentry client is active", () => {
    const mockSentryClient = {};
    vi.mocked(Sentry.getClient).mockReturnValue(mockSentryClient);
    initDevErrorOverlay();

    // Simulate window error event
    const errorEvent = { error: new Error("Window Event Error") };
    mockWindowListeners["error"](errorEvent);

    expect(document.createElement).not.toHaveBeenCalled();
  });
});
