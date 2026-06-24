import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";

vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));

const { mockInvoke, mockIsPathUndeletable } = vi.hoisted(() => ({
  mockInvoke: vi.fn().mockResolvedValue(undefined),
  mockIsPathUndeletable: vi.fn().mockReturnValue(false)
}));

vi.mock("../utils", () => ({
  invoke: mockInvoke,
  isPathUndeletable: mockIsPathUndeletable
}));

import useKeyboardShortcuts from "./useKeyboardShortcuts";

// Global hook cleanup registry — ensures keydown listeners from one test
// don't fire during the next test's assertions.
const globalUnmounts = [];
afterEach(() => {
  globalUnmounts.forEach(u => u());
  globalUnmounts.length = 0;
  vi.clearAllMocks();
});

// Helper to register renderHook with cleanup
function hookWith(fn) {
  const result = renderHook(fn);
  globalUnmounts.push(result.unmount);
  return result;
}

// Helper to build the appState the hook expects
function makeAppState(overrides = {}) {
  return {
    scanState: overrides.scanState ?? "results",
    checkedItems: overrides.checkedItems ?? [],
    navigationPath: overrides.navigationPath ?? [],
    scanResult: overrides.scanResult ?? null,
    viewMode: overrides.viewMode ?? "column",
    isSandboxed: overrides.isSandboxed ?? false,
    handle: {
      triggerTrash: vi.fn(),
      selectAllInActiveColumn: vi.fn(),
      columnSelect: vi.fn(),
      navigateToDepth: vi.fn(),
      ...(overrides.handle ?? {})
    }
  };
}

// Dispatch a synthetic keydown event on the window
function dispatchKey(key, options = {}) {
  window.dispatchEvent(new KeyboardEvent("keydown", {
    key,
    code: key === " " ? "Space" : key,
    bubbles: true,
    cancelable: true,
    ...options
  }));
}

describe("useKeyboardShortcuts — Delete/Backspace key", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsPathUndeletable.mockReturnValue(false);
  });

  it("calls triggerTrash when Delete is pressed in results state with non-root items", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const file = { path: "/root/file.txt", is_dir: false };
    const appState = makeAppState({
      scanState: "results",
      checkedItems: [file],
      scanResult: root
    });

    hookWith(() => useKeyboardShortcuts({ appState }));
    dispatchKey("Delete");

    expect(appState.handle.triggerTrash).toHaveBeenCalledWith([file]);
  });

  it("calls triggerTrash when Backspace is pressed in results state with non-root items", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const file = { path: "/root/myfile.txt", is_dir: false };
    const appState = makeAppState({
      scanState: "results",
      checkedItems: [file],
      scanResult: root
    });

    hookWith(() => useKeyboardShortcuts({ appState }));
    dispatchKey("Backspace");

    expect(appState.handle.triggerTrash).toHaveBeenCalledWith([file]);
  });

  it("does NOT call triggerTrash when the root node is selected", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const appState = makeAppState({
      scanState: "results",
      checkedItems: [root], // root is selected
      scanResult: root
    });

    hookWith(() => useKeyboardShortcuts({ appState }));
    dispatchKey("Delete");

    expect(appState.handle.triggerTrash).not.toHaveBeenCalled();
  });

  it("does NOT call triggerTrash when scanState is not 'results' or 'duplicate-finder'", () => {
    const file = { path: "/root/file.txt", is_dir: false };
    const appState = makeAppState({
      scanState: "welcome",
      checkedItems: [file]
    });

    hookWith(() => useKeyboardShortcuts({ appState }));
    dispatchKey("Delete");

    expect(appState.handle.triggerTrash).not.toHaveBeenCalled();
  });

  it("does NOT call triggerTrash when an INPUT element has focus", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const file = { path: "/root/file.txt", is_dir: false };
    const appState = makeAppState({
      scanState: "results",
      checkedItems: [file],
      scanResult: root
    });

    hookWith(() => useKeyboardShortcuts({ appState }));

    // Simulate an input being focused
    const input = document.createElement("input");
    document.body.appendChild(input);
    input.focus();

    dispatchKey("Delete");

    expect(appState.handle.triggerTrash).not.toHaveBeenCalled();

    document.body.removeChild(input);
  });
});

describe("useKeyboardShortcuts — Cmd+A shortcut", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls selectAllInActiveColumn when Cmd+A is pressed in results state", () => {
    const appState = makeAppState({ scanState: "results" });
    hookWith(() => useKeyboardShortcuts({ appState }));

    dispatchKey("a", { metaKey: true });

    expect(appState.handle.selectAllInActiveColumn).toHaveBeenCalled();
  });

  it("calls selectAllInActiveColumn when Ctrl+A is pressed", () => {
    const appState = makeAppState({ scanState: "results" });
    hookWith(() => useKeyboardShortcuts({ appState }));

    dispatchKey("a", { ctrlKey: true });

    expect(appState.handle.selectAllInActiveColumn).toHaveBeenCalled();
  });

  it("does NOT call selectAllInActiveColumn when scanState is not 'results'", () => {
    const appState = makeAppState({ scanState: "scanning" });
    hookWith(() => useKeyboardShortcuts({ appState }));

    dispatchKey("a", { metaKey: true });

    expect(appState.handle.selectAllInActiveColumn).not.toHaveBeenCalled();
  });
});

describe("useKeyboardShortcuts — Space key (QuickLook)", () => {
  it("invokes quicklook_preview when Space is pressed with a single item selected in results", () => {
    const file = { path: "/root/file.txt", is_dir: false };
    const appState = makeAppState({
      scanState: "results",
      checkedItems: [file]
    });

    hookWith(() => useKeyboardShortcuts({ appState }));
    dispatchKey(" ");

    expect(mockInvoke).toHaveBeenCalledWith("quicklook_preview", { path: file.path });
  });

  it("does NOT invoke quicklook_preview when more than 1 item is selected", () => {
    const file1 = { path: "/root/file1.txt" };
    const file2 = { path: "/root/file2.txt" };
    const appState = makeAppState({
      scanState: "results",
      checkedItems: [file1, file2]
    });

    hookWith(() => useKeyboardShortcuts({ appState }));
    dispatchKey(" ");

    expect(mockInvoke).not.toHaveBeenCalledWith("quicklook_preview", expect.any(Object));
  });

  it("does NOT invoke quicklook_preview when scanState is not 'results'", () => {
    const file = { path: "/root/file.txt" };
    const appState = makeAppState({
      scanState: "scanning",
      checkedItems: [file]
    });

    hookWith(() => useKeyboardShortcuts({ appState }));
    dispatchKey(" ");

    expect(mockInvoke).not.toHaveBeenCalledWith("quicklook_preview", expect.any(Object));
  });
});

describe("useKeyboardShortcuts — cleanup", () => {
  it("removes keydown event listener on unmount", () => {
    const removeListener = vi.spyOn(window, "removeEventListener");
    const appState = makeAppState();
    const { unmount } = hookWith(() => useKeyboardShortcuts({ appState }));

    unmount();

    expect(removeListener).toHaveBeenCalledWith("keydown", expect.any(Function));
    removeListener.mockRestore();
  });
});
