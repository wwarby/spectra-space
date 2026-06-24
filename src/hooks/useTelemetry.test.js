import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useTelemetry from "./useTelemetry";
import { invoke } from "../utils";
import * as Sentry from "@sentry/react";

const { mockCount, mockDistribution, mockSetTag } = vi.hoisted(() => ({
  mockCount: vi.fn(),
  mockDistribution: vi.fn(),
  mockSetTag: vi.fn()
}));

vi.mock("@sentry/react", () => ({
  setTag: mockSetTag,
  metrics: {
    count: mockCount,
    distribution: mockDistribution
  }
}));

vi.mock("../utils", () => ({
  invoke: vi.fn()
}));

vi.mock("../i18n", () => ({
  getActiveLanguage: vi.fn().mockReturnValue("en")
}));

describe("useTelemetry", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(invoke).mockResolvedValue({
      os_version: "macOS 14.0",
      device_model: "MacBook Pro",
      device_arch: "arm64"
    });
  });

  it("fetches system telemetry and sets Sentry tags on mount", async () => {
    renderHook(() => useTelemetry("en"));

    await act(async () => {
      await Promise.resolve();
    });

    expect(invoke).toHaveBeenCalledWith("get_system_telemetry");
    expect(mockSetTag).toHaveBeenCalledWith("os_version", "macOS 14.0");
    expect(mockSetTag).toHaveBeenCalledWith("device", "MacBook Pro (arm64)");
  });

  it("handles get_system_telemetry rejection gracefully", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(invoke).mockRejectedValueOnce(new Error("Telemetry FFI error"));

    renderHook(() => useTelemetry("en"));

    await act(async () => {
      await Promise.resolve();
    });

    expect(consoleSpy).toHaveBeenCalled();
    expect(mockSetTag).toHaveBeenCalledWith("os_version", "macOS Unknown");
    expect(mockSetTag).toHaveBeenCalledWith("device", "Mac");
    
    consoleSpy.mockRestore();
  });

  it("syncs language changes to Sentry", () => {
    const { rerender } = renderHook(({ lang }) => useTelemetry(lang), {
      initialProps: { lang: "en" }
    });

    rerender({ lang: "fr" });
    expect(mockSetTag).toHaveBeenCalledWith("language", "fr");
  });

  it("sends telemetry session events on outcomes", () => {
    const { result } = renderHook(() => useTelemetry("en"));

    // Start session
    result.current.activeSessionRef.current = true;
    result.current.scanStartTimeRef.current = performance.now() - 50;

    act(() => {
      result.current.sendTelemetrySessionEvent("completed", {
        isPro: true,
        scanType: "home",
        triggerSource: "button"
      });
    });

    expect(mockCount).toHaveBeenCalledWith(
      "scan_sessions_total",
      1,
      expect.objectContaining({
        attributes: expect.objectContaining({
          tier: "pro",
          scan_outcome: "completed",
          scan_type: "home",
          scan_trigger: "button"
        })
      })
    );
    expect(mockDistribution).toHaveBeenCalledWith(
      "scan_session_duration_ms",
      expect.any(Number),
      expect.any(Object)
    );
  });

  it("tracks file/folder deletion stats", () => {
    const { result } = renderHook(() => useTelemetry("en"));
    
    const file1 = { path: "/root/a.txt", is_dir: false, size: 100 };
    const file2 = { path: "/root/b/c.txt", is_dir: false, size: 200 };
    const dir = { path: "/root/b", is_dir: true, size: 200, children: [file2] };
    const root = { path: "/root", is_dir: true, size: 300, children: [file1, dir] };

    act(() => {
      result.current.trackDeletion(root);
    });

    // Start session to send events
    result.current.activeSessionRef.current = true;
    act(() => {
      result.current.sendTelemetrySessionEvent("completed");
    });

    expect(mockDistribution).toHaveBeenCalledWith(
      "scan_session_deleted_files",
      2,
      expect.any(Object)
    );
    expect(mockDistribution).toHaveBeenCalledWith(
      "scan_session_deleted_folders",
      2,
      expect.any(Object)
    );
    expect(mockDistribution).toHaveBeenCalledWith(
      "scan_session_deleted_bytes",
      300,
      expect.any(Object)
    );
  });

  it("attaches beforeunload listener and triggers telemetry event on unmount", () => {
    const addSpy = vi.spyOn(window, "addEventListener");
    const removeSpy = vi.spyOn(window, "removeEventListener");

    const { result, unmount } = renderHook(() => useTelemetry("en"));
    expect(addSpy).toHaveBeenCalledWith("beforeunload", expect.any(Function));

    result.current.activeSessionRef.current = true;
    
    // Manually dispatch beforeunload to fire listener callback
    window.dispatchEvent(new Event("beforeunload"));
    
    // session event should have been sent for app_closed
    expect(mockCount).toHaveBeenCalledWith(
      "scan_sessions_total",
      1,
      expect.objectContaining({
        attributes: expect.objectContaining({
          scan_outcome: "app_closed"
        })
      })
    );

    unmount();
    expect(removeSpy).toHaveBeenCalledWith("beforeunload", expect.any(Function));
  });
});
