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
});
