import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useScanEngine from "./useScanEngine";

const listeners = {};
const { mockInvoke, mockListen } = vi.hoisted(() => ({
  mockInvoke: vi.fn(),
  mockListen: vi.fn().mockImplementation((event, callback) => {
    listeners[event] = callback;
    return Promise.resolve(() => {
      delete listeners[event];
    });
  })
}));

vi.mock("../utils", () => ({
  invoke: mockInvoke,
  listen: mockListen
}));

vi.mock("../i18n", () => ({
  t: vi.fn((key) => key)
}));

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
    homePathRef: { current: "/Users/home" },
    modalRef: { current: { open: vi.fn(), close: vi.fn() } },
    viewPathsRef: { current: { column: [], list: [], treemap: [], sunburst: [] } },
    scanStateRef: { current: "welcome" },
    scanResultRef: { current: null },
    pendingLoadsRef: { current: new Map() },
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

describe("useScanEngine — lifecycle and effects", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      if (cmd === "get_disk_space") return Promise.resolve({ available: 10, total: 100 });
      return Promise.resolve(null);
    });
  });

  it("loads disk stats and home dir on mount", async () => {
    const props = makeProps();
    renderHook(() => useScanEngine(props));

    // Wait for promises to resolve
    await new Promise(resolve => setTimeout(resolve, 10));

    expect(mockInvoke).toHaveBeenCalledWith("get_home_dir");
    expect(mockInvoke).toHaveBeenCalledWith("get_disk_space", { path: "/Users/home" });
    expect(props.setDiskStats).toHaveBeenCalledWith({ available: 10, total: 100 });
  });

  it("handles disk stat errors gracefully on mount", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      if (cmd === "get_disk_space") return Promise.reject(new Error("Disk stats fail"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    renderHook(() => useScanEngine(props));

    await new Promise(resolve => setTimeout(resolve, 10));

    expect(props.setDiskStats).not.toHaveBeenCalled();
  });

  it("listens to scan-progress events", async () => {
    const props = makeProps();
    renderHook(() => useScanEngine(props));

    await new Promise(resolve => setTimeout(resolve, 10));

    expect(mockListen).toHaveBeenCalledWith("scan-progress", expect.any(Function));

    // Trigger listeners
    const progressCallback = listeners["scan-progress"];

    expect(progressCallback).toBeDefined();

    act(() => {
      progressCallback({ payload: { current_path: "/a", files_scanned: 10 } });
    });
    expect(props.setProgress).toHaveBeenCalledWith({ current_path: "/a", files_scanned: 10 });
  });

  it("reacts to demo data toggle becoming true", () => {
    const props = makeProps({
      demoData: {
        useDemoData: true, // active
        useDemoDataRef: { current: true },
        getDemoScanTree: vi.fn().mockReturnValue({ path: "/Users/demo-user", size: 100 }),
        getDemoDiskStats: vi.fn().mockReturnValue({ available: 100, total: 500 })
      },
      scanStateRef: { current: "scanning" }
    });

    renderHook(() => useScanEngine(props));

    expect(props.setDiskStats).toHaveBeenCalledWith({ available: 100, total: 500 });
    expect(props.setScanResult).toHaveBeenCalledWith({ path: "/Users/demo-user", size: 100 });
    expect(props.setScanState).toHaveBeenCalledWith("results");
  });

  it("reacts to demo data toggle becoming false", () => {
    const props = makeProps({
      demoData: {
        useDemoData: false,
        useDemoDataRef: { current: false },
        getDemoScanTree: vi.fn(),
        getDemoDiskStats: vi.fn()
      },
      scanResultRef: { current: { path: "/Users/demo-user" } }
    });

    renderHook(() => useScanEngine(props));

    expect(props.setScanResult).toHaveBeenCalledWith(null);
    expect(props.setScanState).toHaveBeenCalledWith("welcome");
  });
});

describe("useScanEngine — startScanWithPath", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sets scanning state and executes non-demo scan successfully", async () => {
    const testTree = { path: "/Users/home", children: [] };
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      if (cmd === "get_disk_space") return Promise.resolve({ available: 80, total: 100 });
      if (cmd === "start_scan") return Promise.resolve({ tree: testTree, blocked_time_ms: 12 });
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/Users/home");
    });

    expect(props.setScanState).toHaveBeenCalledWith("scanning");

    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(mockInvoke).toHaveBeenCalledWith("start_scan", { path: "/Users/home" });
    expect(props.nav.initScanResultState).toHaveBeenCalledWith(testTree);
    expect(props.setScanState).toHaveBeenCalledWith("results");
  });

  it("handles scan backend errors and maps error messages", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      if (cmd === "get_disk_space") return Promise.reject(new Error("Disk stats fail"));
      if (cmd === "start_scan") return Promise.reject(new Error("Path does not exist"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/Users/invalid");
    });

    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(props.setErrorMsg).toHaveBeenCalledWith("err_path_not_exist");
    expect(props.setScanState).toHaveBeenCalledWith("welcome");
  });

  it("handles directory not found or uninitialized mapping", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      if (cmd === "start_scan") return Promise.reject(new Error("Directory not found or scan not initialized"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/Users/invalid");
    });

    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(props.setErrorMsg).toHaveBeenCalledWith("err_dir_not_found_or_uninitialized");
  });

  it("handles statvfs query failure mapping", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      if (cmd === "start_scan") return Promise.reject(new Error("Failed to query disk space via statvfs"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/Users/invalid");
    });

    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(props.setErrorMsg).toHaveBeenCalledWith("err_statvfs_query_failed");
  });

  it("handles home directory resolution failure mapping", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      if (cmd === "start_scan") return Promise.reject(new Error("Could not resolve home directory"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/Users/invalid");
    });

    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(props.setErrorMsg).toHaveBeenCalledWith("err_resolve_home");
  });
});

describe("useScanEngine — scanHome", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("starts scan directly on home directory", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.scanHome();
    });

    expect(mockInvoke).toHaveBeenCalledWith("get_home_dir");
    expect(props.setScanState).toHaveBeenCalledWith("scanning");
  });
});

describe("useScanEngine — selectDirectory", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("opens picker and starts scan", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "select_directory") return Promise.resolve("/Some/Folder");
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.selectDirectory();
    });

    expect(mockInvoke).toHaveBeenCalledWith("select_directory", { defaultPath: null });
    expect(props.setScanState).toHaveBeenCalledWith("scanning");
  });
});

describe("useScanEngine — scanWholeDisk", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("starts scan on root", () => {
    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.scanWholeDisk();
    });

    expect(props.setScanState).toHaveBeenCalledWith("scanning");
  });
});

describe("useScanEngine — reset and selectCleanup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reset clears state and calls clear_scan_state IPC", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "clear_scan_state") return Promise.resolve();
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.reset();
    });

    expect(props.nav.clearState).toHaveBeenCalled();
    expect(mockInvoke).toHaveBeenCalledWith("clear_scan_state");
  });

  it("selectCleanup for duplicate-finder picker", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "select_directory") return Promise.resolve("/Some/Folder");
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.selectCleanup("duplicate-finder");
    });

    expect(mockInvoke).toHaveBeenCalledWith("select_directory", { defaultPath: null });
    expect(props.setScanPath).toHaveBeenCalledWith("/Some/Folder");
    expect(props.setScanState).toHaveBeenCalledWith("duplicate-finder");
  });

  it("selectCleanup for duplicate-finder in demo mode sets demo path and state", async () => {
    const props = makeProps({
      demoData: {
        useDemoDataRef: { current: true }
      }
    });
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.selectCleanup("duplicate-finder");
    });

    expect(props.setScanPath).toHaveBeenCalledWith("/Users/demo-user/Developer");
    expect(props.setScanState).toHaveBeenCalledWith("duplicate-finder");
  });

  it("selectCleanup for duplicate-finder handles picker errors gracefully", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "select_directory") return Promise.reject(new Error("Picker crash"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.selectCleanup("duplicate-finder");
    });

    expect(props.setErrorMsg).toHaveBeenCalledWith("err_open_picker");
  });
});

describe("useScanEngine — additional startScanWithPath/scanHome scenarios", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("startScanWithPath returns to welcome if scan result contains no tree", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.resolve("/Users/home");
      if (cmd === "get_disk_space") return Promise.resolve({ available: 80, total: 100 });
      if (cmd === "start_scan") return Promise.resolve({ tree: null });
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    act(() => {
      result.current.startScanWithPath("/Users/home");
    });

    await act(async () => {
      vi.advanceTimersByTime(200);
    });

    expect(props.setScanState).toHaveBeenCalledWith("welcome");
  });

  it("scanHome handles resolution errors gracefully", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "get_home_dir") return Promise.reject(new Error("Home dir failed"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.scanHome();
    });

    expect(props.setErrorMsg).toHaveBeenCalledWith("err_resolve_home");
  });

  it("selectDirectory handles picker errors gracefully", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "select_directory") return Promise.reject(new Error("Picker fail"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.selectDirectory();
    });

    expect(props.setErrorMsg).toHaveBeenCalledWith("err_open_picker");
  });

  it("reset handles clear_scan_state errors gracefully", async () => {
    mockInvoke.mockImplementation((cmd) => {
      if (cmd === "clear_scan_state") return Promise.reject(new Error("Clear failed"));
      return Promise.resolve(null);
    });

    const props = makeProps();
    const { result } = renderHook(() => useScanEngine(props));

    await act(async () => {
      await result.current.reset();
    });

    expect(props.nav.clearState).toHaveBeenCalled();
  });
});
