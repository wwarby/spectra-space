import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useScanEngine from "./useScanEngine";

vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));

const { mockListen } = vi.hoisted(() => ({
  mockListen: vi.fn().mockResolvedValue(() => {})
}));

vi.mock("../utils", () => ({
  invoke: vi.fn().mockResolvedValue(null),
  listen: mockListen
}));

vi.mock("../i18n", () => ({
  t: vi.fn((key) => key)
}));

import { invoke } from "../utils";

// Build a minimal useScanEngine context
function makeProps(overrides = {}) {
  return {
    setScanState: vi.fn(),
    setScanPath: vi.fn(),
    setDiskStats: vi.fn(),
    setCheckedItems: vi.fn(),
    setProgress: vi.fn(),
    setErrorMsg: vi.fn(),
    setDuplicateResults: vi.fn(),
    setScanResult: vi.fn(),
    setNavigationPath: vi.fn(),
    scanTypeRef: { current: null },
    scanTriggerSourceRef: { current: null },
    nudgeTriggerSourceRef: { current: null },
    targetCleanupModeRef: { current: null },
    homePathRef: { current: "/Users/test" },
    modalRef: { current: { open: vi.fn(), close: vi.fn() } },
    viewPathsRef: { current: { column: [], list: [], treemap: [], sunburst: [] } },
    scanStateRef: { current: "welcome" },
    scanResultRef: { current: null },
    isSandboxedRef: { current: false },
    proStatus: {
      isPro: false,
      isProRef: { current: false }
    },
    telemetry: null,
    demoData: {
      useDemoData: false,
      useDemoDataRef: { current: false },
      getDemoScanTree: vi.fn().mockReturnValue({ path: "/Users/demo-user", size: 100, children: [] }),
      getDemoDiskStats: vi.fn().mockReturnValue({ available: 100, total: 500 })
    },
    nav: {
      initScanResultState: vi.fn(),
      clearState: vi.fn(),
      eagerLoadChildrenOf: vi.fn()
    },
    ...overrides
  };
}

describe("useScanEngine — scan initiation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("startScanWithPath sets scanning state and clears previous results", () => {
    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/Users/test/Documents");
    });

    expect(props.setScanState).toHaveBeenCalledWith("scanning");
    expect(props.setScanPath).toHaveBeenCalledWith("/Users/test/Documents");
    expect(props.setDuplicateResults).toHaveBeenCalledWith(null);
    expect(props.setErrorMsg).toHaveBeenCalledWith("");
    expect(props.setCheckedItems).toHaveBeenCalledWith([]);
  });

  it("startScanWithPath initializes progress state", () => {
    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/some/path");
    });

    expect(props.setProgress).toHaveBeenCalledWith(expect.objectContaining({
      current_path: expect.any(String),
      files_scanned: 0
    }));
  });
});

describe("useScanEngine — cancelScan", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls cancel_scan IPC and clears navigation state", async () => {
    invoke.mockResolvedValue(undefined);
    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.cancelScan();
    });

    expect(invoke).toHaveBeenCalledWith("cancel_scan");
    expect(props.nav.clearState).toHaveBeenCalled();
  });

  it("calls clear_scan_state IPC after cancel", async () => {
    invoke.mockResolvedValue(undefined);
    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.cancelScan();
    });

    // Both cancel_scan and clear_scan_state should be invoked
    const calls = invoke.mock.calls.map(c => c[0]);
    expect(calls).toContain("cancel_scan");
    expect(calls).toContain("clear_scan_state");
  });
});

describe("useScanEngine — scanHome (non-Pro path)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens upgrade modal for non-Pro user trying selectDirectory", async () => {
    const props = makeProps({
      proStatus: { isPro: false, isProRef: { current: false } }
    });
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.selectDirectory();
    });

    expect(props.modalRef.current.open).toHaveBeenCalledWith("upgrade");
  });

  it("opens upgrade modal for non-Pro user trying scanWholeDisk", () => {
    const props = makeProps({
      proStatus: { isPro: false, isProRef: { current: false } }
    });
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.scanWholeDisk();
    });

    expect(props.modalRef.current.open).toHaveBeenCalledWith("upgrade");
  });
});

describe("useScanEngine — scan progress simulation (demo mode)", () => {
  it("in demo mode, startScanWithPath calls initScanResultState with demo tree", async () => {
    vi.useFakeTimers();

    const mockTree = { path: "/Users/demo-user", size: 100, children: [] };
    const props = makeProps({
      demoData: {
        useDemoData: false,
        useDemoDataRef: { current: true }, // demo mode is active
        getDemoScanTree: vi.fn().mockReturnValue(mockTree),
        getDemoDiskStats: vi.fn().mockReturnValue({ available: 100, total: 500 })
      }
    });

    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/Users/demo-user");
    });

    // Fast-forward the setTimeout(100ms) used to initiate the scan
    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(props.nav.initScanResultState).toHaveBeenCalledWith(mockTree);
    expect(props.setScanState).toHaveBeenCalledWith("results");

    vi.useRealTimers();
  });
});
