import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useMenuListeners from "./useMenuListeners";

// Mock listen() so we can capture the registered handlers in __mockEventListeners
vi.mock("../utils", () => ({
  invoke: vi.fn().mockResolvedValue(undefined),
  listen: vi.fn().mockImplementation(async (event, handler) => {
    if (!global.__mockMenuListeners) global.__mockMenuListeners = {};
    global.__mockMenuListeners[event] = handler;
    return () => {};
  })
}));

// Helper to dispatch a simulated menu event via the window.__triggerMenuEvent bridge
function triggerMenu(event, payload) {
  window.__triggerMenuEvent?.(event, payload);
}

function makeContext() {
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
    scanStateRef: { current: "results" },
    checkedItemsRef: { current: [] },
    scanResultRef: { current: null },
    handle
  };
  const demoData = {
    useDemoData: false,
    useDemoDataRef: { current: false },
    setUseDemoData: vi.fn()
  };
  return { modal, appState, handle, demoData };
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
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    expect(typeof window.__triggerMenuEvent).toBe("function");
  });

  it("menu-about opens the 'about' modal", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));

    // Allow the async setupMenuListeners to complete
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-about");
    expect(modal.open).toHaveBeenCalledWith("about");
  });

  it("menu-select-folder calls selectDirectory", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-select-folder");
    expect(appState.handle.selectDirectory).toHaveBeenCalled();
  });

  it("menu-scan-whole-disk calls scanWholeDisk", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-scan-whole-disk");
    expect(appState.handle.scanWholeDisk).toHaveBeenCalled();
  });

  it("menu-scan-home calls scanHome", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-scan-home");
    expect(appState.handle.scanHome).toHaveBeenCalled();
  });

  it("menu-select-all calls selectAllInActiveColumn when no input is focused", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    // Ensure no input is focused (document.activeElement defaults to body)
    triggerMenu("menu-select-all");
    expect(appState.handle.selectAllInActiveColumn).toHaveBeenCalled();
  });

  it("menu-set-demo-data calls demoData.setUseDemoData with the event payload", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-set-demo-data", true);
    expect(demoData.setUseDemoData).toHaveBeenCalledWith(true);
  });

  it("menu-change-lang calls handle.changeLanguage with the event payload", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-change-lang", "fr");
    expect(appState.handle.changeLanguage).toHaveBeenCalledWith("fr");
  });

  it("menu-reset-warnings calls handle.resetWarnings", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-reset-warnings");
    expect(appState.handle.resetWarnings).toHaveBeenCalled();
  });

  it("menu-move-to-trash calls triggerTrash when in results state with checked items", async () => {
    const { modal, appState, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];
    appState.scanResultRef.current = { path: "/Users/test" };

    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-move-to-trash");
    expect(appState.handle.triggerTrash).toHaveBeenCalledWith([item]);
  });

  it("menu-select-all delegates to focused element if it is input or textarea", async () => {
    const { modal, appState, demoData } = makeContext();
    renderHook(() => useMenuListeners({ appState, modal, demoData }));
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

  it("menu-move-to-trash does nothing if selection contains the root node", async () => {
    const { modal, appState, demoData } = makeContext();
    const rootItem = { path: "/Users/test" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [rootItem];
    appState.scanResultRef.current = rootItem;

    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-move-to-trash");
    expect(appState.handle.triggerTrash).not.toHaveBeenCalled();
  });

  it("menu-move-to-trash triggers __triggerDuplicateClean when in duplicate-finder state", async () => {
    const { modal, appState, demoData } = makeContext();
    appState.scanStateRef.current = "duplicate-finder";
    appState.checkedItemsRef.current = [{ path: "/Users/test/file.txt" }];

    const triggerSpy = vi.fn();
    window.__triggerDuplicateClean = triggerSpy;

    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-move-to-trash");
    expect(triggerSpy).toHaveBeenCalled();
    delete window.__triggerDuplicateClean;
  });

  it("menu-open invokes open_item when in results state and single item is selected", async () => {
    const { modal, appState, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];

    const { invoke } = await import("../utils");

    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-open");
    expect(invoke).toHaveBeenCalledWith("open_item", { path: "/Users/test/file.txt" });
  });

  it("menu-reveal invokes quicklook_item with paths when in results state and single item is selected", async () => {
    const { modal, appState, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];

    const { invoke } = await import("../utils");

    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-reveal");
    expect(invoke).toHaveBeenCalledWith("quicklook_item", { paths: ["/Users/test/file.txt"] });
  });

  it("menu-quick-view invokes quicklook_preview when in results state and single item is selected", async () => {
    const { modal, appState, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];

    const { invoke } = await import("../utils");

    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-quick-view");
    expect(invoke).toHaveBeenCalledWith("quicklook_preview", { path: "/Users/test/file.txt" });
  });

  it("menu-copy-path copies path to clipboard when in results state and single item is selected", async () => {
    const { modal, appState, demoData } = makeContext();
    const item = { path: "/Users/test/file.txt" };
    appState.scanStateRef.current = "results";
    appState.checkedItemsRef.current = [item];

    const writeTextSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextSpy },
      configurable: true,
      writable: true
    });

    renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    triggerMenu("menu-copy-path");
    expect(writeTextSpy).toHaveBeenCalledWith("/Users/test/file.txt");
  });

  it("cleans up listeners on unmount", async () => {
    const { modal, appState, demoData } = makeContext();
    const { listen } = await import("../utils");
    const mockUnlisten = vi.fn();
    vi.mocked(listen).mockResolvedValue(mockUnlisten);

    const { unmount } = renderHook(() => useMenuListeners({ appState, modal, demoData }));
    await act(async () => { await Promise.resolve(); });

    unmount();
    expect(mockUnlisten).toHaveBeenCalled();
  });
});
