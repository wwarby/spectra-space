import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useMenuListeners from "./useMenuListeners";

vi.mock("@sentry/react", () => ({ captureException: vi.fn(), getClient: vi.fn() }));
vi.mock("../utils/devErrorOverlay", () => ({ showDevErrorOverlay: vi.fn() }));

// Mock listen() so we can capture the registered handlers in __mockEventListeners
vi.mock("../utils", () => ({
  invoke: vi.fn().mockResolvedValue(undefined),
  listen: vi.fn().mockImplementation(async (event, handler) => {
    if (!global.__mockMenuListeners) global.__mockMenuListeners = {};
    global.__mockMenuListeners[event] = handler;
    return () => {};
  }),
  isPathUndeletable: vi.fn().mockReturnValue(false)
}));

// Helper to dispatch a simulated menu event via the window.__triggerMenuEvent bridge
function triggerMenu(event, payload) {
  window.__triggerMenuEvent?.(event, payload);
}

function makeContext(overrides = {}) {
  const modal = { open: vi.fn(), close: vi.fn() };
  const handle = {
    selectDirectory: vi.fn(),
    scanWholeDisk: vi.fn(),
    scanHome: vi.fn(),
    selectAllInActiveColumn: vi.fn(),
    triggerTrash: vi.fn(),
    changeLanguage: vi.fn(),
    resetWarnings: vi.fn(),
    columnSelect: vi.fn(),
    navigateToDepth: vi.fn()
  };
  const appState = {
    scanTriggerSourceRef: { current: null },
    scanStateRef: { current: "results" },
    checkedItemsRef: { current: [] },
    scanResultRef: { current: null },
    isSandboxedRef: { current: false },
    handle
  };
  const proStatus = { isPro: false, isProRef: { current: false }, setIsPro: vi.fn() };
  const demoData = {
    useDemoData: false,
    useDemoDataRef: { current: false },
    setUseDemoData: vi.fn()
  };
  return { modal, appState, handle, proStatus, demoData };
}

describe("useMenuListeners — menu event dispatch", () => {
  beforeEach(() => {
    global.__mockMenuListeners = {};
    vi.clearAllMocks();
  });

  afterEach(() => {
    delete global.__mockMenuListeners;
    delete window.__triggerMenuEvent;
  });

  it("registers window.__triggerMenuEvent bridge", () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    expect(typeof window.__triggerMenuEvent).toBe("function");
  });

  it("menu-about opens the 'about' modal", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));

    // Allow the async setupMenuListeners to complete
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-about");
    expect(modal.open).toHaveBeenCalledWith("about");
  });

  it("menu-settings opens the 'settings' modal", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-settings");
    expect(modal.open).toHaveBeenCalledWith("settings");
  });

  it("menu-select-folder sets scan trigger source and calls selectDirectory", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-select-folder");
    expect(appState.scanTriggerSourceRef.current).toBe("menu");
    expect(appState.handle.selectDirectory).toHaveBeenCalled();
  });

  it("menu-scan-whole-disk sets scan trigger source and calls scanWholeDisk", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-scan-whole-disk");
    expect(appState.scanTriggerSourceRef.current).toBe("menu");
    expect(appState.handle.scanWholeDisk).toHaveBeenCalled();
  });

  it("menu-scan-home sets scan trigger source and calls scanHome", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-scan-home");
    expect(appState.scanTriggerSourceRef.current).toBe("menu");
    expect(appState.handle.scanHome).toHaveBeenCalled();
  });

  it("menu-select-all calls selectAllInActiveColumn when no input is focused", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    // Ensure no input is focused (document.activeElement defaults to body)
    triggerMenu("menu-select-all");
    expect(appState.handle.selectAllInActiveColumn).toHaveBeenCalled();
  });

  it("menu-set-pro calls proStatus.setIsPro with the event payload", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-set-pro", true);
    expect(proStatus.setIsPro).toHaveBeenCalledWith(true);
  });

  it("menu-set-demo-data calls demoData.setUseDemoData with the event payload", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-set-demo-data", true);
    expect(demoData.setUseDemoData).toHaveBeenCalledWith(true);
  });

  it("menu-change-lang calls handle.changeLanguage with the event payload", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-change-lang", "fr");
    expect(appState.handle.changeLanguage).toHaveBeenCalledWith("fr");
  });

  it("menu-reset-warnings calls handle.resetWarnings", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-reset-warnings");
    expect(appState.handle.resetWarnings).toHaveBeenCalled();
  });

  it("menu-move-to-trash calls triggerTrash when in results state with checked items", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];
    appState.scanResultRef.current = { path: "/Users/test" };

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-move-to-trash");
    expect(appState.handle.triggerTrash).toHaveBeenCalledWith([item]);
  });

  it("menu-select-all delegates to focused element if it is input or textarea", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    const selectSpy = vi.fn();
    const mockInput = {
      tagName: "INPUT",
      select: selectSpy
    };
    vi.spyOn(document, "activeElement", "get").mockReturnValue(mockInput);

    triggerMenu("menu-select-all");
    expect(selectSpy).toHaveBeenCalled();
    expect(appState.handle.selectAllInActiveColumn).not.toHaveBeenCalled();
  });

  it("menu-move-to-trash reveals in Finder if single item is undeletable", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const item = { path: "/System/Library" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];
    appState.isSandboxedRef.current = false;
    
    const { isPathUndeletable, invoke } = await import("../utils");
    vi.mocked(isPathUndeletable).mockReturnValue(true);

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-move-to-trash");
    expect(invoke).toHaveBeenCalledWith("quicklook_item", { paths: ["/System/Library"] });
    expect(appState.handle.triggerTrash).not.toHaveBeenCalled();

    vi.mocked(isPathUndeletable).mockReturnValue(false);
  });

  it("menu-move-to-trash does nothing if selection has undeletable in multi-selection", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const item1 = { path: "/System/Library" };
    const item2 = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item1, item2];
    appState.isSandboxedRef.current = false;

    const { isPathUndeletable } = await import("../utils");
    vi.mocked(isPathUndeletable).mockReturnValue(true);

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-move-to-trash");
    expect(appState.handle.triggerTrash).not.toHaveBeenCalled();
    vi.mocked(isPathUndeletable).mockReturnValue(false); // Restore
  });

  it("menu-move-to-trash does nothing if selection contains the root node", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const rootItem = { path: "/Users/test" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [rootItem];
    appState.scanResultRef.current = rootItem;

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-move-to-trash");
    expect(appState.handle.triggerTrash).not.toHaveBeenCalled();
  });

  it("menu-move-to-trash triggers __triggerDuplicateClean when in duplicate-finder state", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    appState.scanStateRef.current = "duplicate-finder";
    appState.checkedItemsRef.current = [{ path: "/Users/test/file.txt" }];

    const triggerSpy = vi.fn();
    window.__triggerDuplicateClean = triggerSpy;

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-move-to-trash");
    expect(triggerSpy).toHaveBeenCalled();
    delete window.__triggerDuplicateClean;
  });

  it("menu-open invokes open_item when in results state and single item is selected", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];

    const { invoke } = await import("../utils");

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-open");
    expect(invoke).toHaveBeenCalledWith("open_item", { path: "/Users/test/file.txt" });
  });

  it("menu-reveal invokes quicklook_item with paths when in results state and single item is selected", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];

    const { invoke } = await import("../utils");

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-reveal");
    expect(invoke).toHaveBeenCalledWith("quicklook_item", { paths: ["/Users/test/file.txt"] });
  });

  it("menu-quick-view invokes quicklook_preview when in results state and single item is selected", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];

    const { invoke } = await import("../utils");

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-quick-view");
    expect(invoke).toHaveBeenCalledWith("quicklook_preview", { path: "/Users/test/file.txt" });
  });

  it("menu-copy-path copies path to clipboard when in results state and single item is selected", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];

    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextSpy },
      configurable: true,
      writable: true
    });

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-copy-path");
    expect(writeTextSpy).toHaveBeenCalledWith("/Users/test/file.txt");
  });

  it("menu-trigger-js-error throws a TypeError", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    expect(() => triggerMenu("menu-trigger-js-error")).toThrow();
  });

  it("menu-trigger-comms-error captures exception to Sentry or shows dev error overlay", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const { invoke } = await import("../utils");
    const { showDevErrorOverlay } = await import("../utils/devErrorOverlay");
    const Sentry = await import("@sentry/react");

    vi.mocked(invoke).mockImplementation(async (cmd) => {
      if (cmd === "non_existent_command_to_trigger_comms_failure") {
        throw new Error("Comms failed");
      }
      return undefined;
    });

    vi.mocked(Sentry.getClient).mockReturnValue(null); // No client -> devErrorOverlay

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-trigger-comms-error");
    // Allow promise to reject
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });

    expect(showDevErrorOverlay).toHaveBeenCalledWith(expect.any(Error));
  });

  it("menu-trigger-rust-error captures exception to Sentry if client exists", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const { invoke } = await import("../utils");
    const Sentry = await import("@sentry/react");

    vi.mocked(invoke).mockImplementation(async (cmd) => {
      if (cmd === "trigger_rust_error") {
        throw new Error("Rust failed");
      }
      return undefined;
    });

    vi.mocked(Sentry.getClient).mockReturnValue({}); // Client exists -> Sentry

    renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-trigger-rust-error");
    await act(async () => { await new Promise((r) => setTimeout(r, 10)); });

    expect(Sentry.captureException).toHaveBeenCalledWith(expect.any(Error));
  });

  it("cleans up listeners on unmount", async () => {
    const { modal, appState, proStatus, demoData } = makeContext();
    const { listen } = await import("../utils");
    const mockUnlisten = vi.fn();
    vi.mocked(listen).mockResolvedValue(mockUnlisten);

    const { unmount } = renderHook(() => useMenuListeners({ appState, proStatus, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    unmount();
    expect(mockUnlisten).toHaveBeenCalled();
  });
});
