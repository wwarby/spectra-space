import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useDuplicateFinder, { SIZE_STEPS } from "./useDuplicateFinder";

// Mock dependencies
vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));
vi.mock("../utils", () => ({
  invoke: vi.fn().mockResolvedValue([]),
  isPathUndeletable: vi.fn().mockReturnValue(false)
}));
vi.mock("../i18n", () => ({
  t: vi.fn((key) => key) // returns key name as translation
}));

// ----- localStorage mock -----

const localStorageMock = (() => {
  let store = {};
  return {
    getItem: vi.fn((key) => store[key] ?? null),
    setItem: vi.fn((key, value) => { store[key] = String(value); }),
    removeItem: vi.fn((key) => { delete store[key]; }),
    clear: vi.fn(() => { store = {}; }),
    _getStore: () => store
  };
})();

vi.stubGlobal("localStorage", localStorageMock);

// ----- Test fixture helpers -----

function makeGroup(id, size, fileCount = 2) {
  return {
    id: `group-${id}`,
    size,
    files: Array.from({ length: fileCount }, (_, i) => ({
      path: `/path/group-${id}/file-${i}.txt`,
      size
    }))
  };
}

function makeProps(overrides = {}) {
  return {
    scanPath: "/Users/test",
    duplicateResults: null,
    onSaveDuplicateResults: vi.fn(),
    onTrashPaths: vi.fn().mockResolvedValue(undefined),
    getDemoDuplicates: vi.fn().mockReturnValue([]),
    useDemoData: false,
    ...overrides
  };
}

// =====================================================================

describe("SIZE_STEPS", () => {
  it("has the correct number of steps", () => {
    expect(SIZE_STEPS.length).toBe(12);
  });

  it("has monotonically increasing values", () => {
    for (let i = 1; i < SIZE_STEPS.length; i++) {
      expect(SIZE_STEPS[i].value).toBeGreaterThanOrEqual(SIZE_STEPS[i - 1].value);
    }
  });

  it("default index 2 corresponds to 10 MB", () => {
    expect(SIZE_STEPS[2].label).toBe("10 MB");
    expect(SIZE_STEPS[2].value).toBe(10 * 1000 * 1000);
  });

  it("first step is 0 B", () => {
    expect(SIZE_STEPS[0].value).toBe(0);
  });
});

describe("useDuplicateFinder — initialisation and localStorage", () => {
  beforeEach(() => {
    localStorageMock.clear();
    localStorageMock.getItem.mockClear();
    localStorageMock.setItem.mockClear();
  });

  it("defaults to minSizeStepIdx = 2 (10 MB) when localStorage is empty", () => {
    localStorageMock.getItem.mockReturnValueOnce(null);
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));
    expect(result.current.minSizeStepIdx).toBe(2);
  });

  it("restores minSizeStepIdx from localStorage on initialization", () => {
    localStorageMock.getItem.mockReturnValueOnce("5");
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));
    expect(result.current.minSizeStepIdx).toBe(5);
  });

  it("ignores invalid localStorage values and falls back to 2", () => {
    localStorageMock.getItem.mockReturnValueOnce("not-a-number");
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));
    expect(result.current.minSizeStepIdx).toBe(2);
  });

  it("persists minSizeStepIdx to localStorage when setMinSizeStepIdx is called", () => {
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));

    act(() => {
      result.current.setMinSizeStepIdx(4);
    });

    expect(localStorageMock.setItem).toHaveBeenCalledWith("spectra-space-dup-min-size-idx", "4");
    expect(result.current.minSizeStepIdx).toBe(4);
  });
});

describe("useDuplicateFinder — handle.toggleFile()", () => {
  it("adds path to selectedPaths if not already present", () => {
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));

    act(() => {
      result.current.handle.toggleFile("/some/path/file.txt");
    });

    expect(result.current.selectedPaths.has("/some/path/file.txt")).toBe(true);
  });

  it("removes path from selectedPaths if already present", () => {
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));

    act(() => {
      result.current.handle.toggleFile("/some/path/file.txt");
    });
    act(() => {
      result.current.handle.toggleFile("/some/path/file.txt");
    });

    expect(result.current.selectedPaths.has("/some/path/file.txt")).toBe(false);
  });

  it("clears warningMsg when toggling", () => {
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));

    act(() => {
      result.current.handle.toggleFile("/some/path/file.txt");
    });

    // warningMsg should be empty after toggle
    expect(result.current.warningMsg).toBe("");
  });
});

describe("useDuplicateFinder — handle.toggleGroup()", () => {
  it("selects all files in a group if none are selected", () => {
    const group = makeGroup("A", 5000000, 3);
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));

    act(() => {
      result.current.handle.toggleGroup(group);
    });

    for (const file of group.files) {
      expect(result.current.selectedPaths.has(file.path)).toBe(true);
    }
  });

  it("deselects all files in a group if all are already selected", () => {
    const group = makeGroup("B", 5000000, 2);
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));

    // Select all first
    act(() => { result.current.handle.toggleGroup(group); });
    // Then toggle again to deselect all
    act(() => { result.current.handle.toggleGroup(group); });

    for (const file of group.files) {
      expect(result.current.selectedPaths.has(file.path)).toBe(false);
    }
  });

  it("clears warningMsg when toggling a group", () => {
    const group = makeGroup("C", 5000000, 2);
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));

    act(() => { result.current.handle.toggleGroup(group); });
    expect(result.current.warningMsg).toBe("");
  });
});

describe("useDuplicateFinder — handle.requestClean() safety guard", () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it("does nothing (warningMsg stays empty, modal stays closed) when 0 paths are selected", () => {
    const { result } = renderHook(() => useDuplicateFinder(makeProps()));
    // No selections — requestClean does nothing
    act(() => {
      result.current.handle.requestClean();
    });
    expect(result.current.showConfirmModal).toBe(false);
    expect(result.current.warningMsg).toBe("");
  });

  it("sets warningMsg when ALL copies in a visible group are selected (data-loss prevention)", async () => {
    vi.useFakeTimers();
    const { invoke } = await import("../utils");
    const group = makeGroup("dangerous", 15000000, 2); // 2 files, 15MB > 10MB threshold
    vi.mocked(invoke).mockResolvedValueOnce([group]);

    const { result } = renderHook(() => useDuplicateFinder(makeProps({ scanPath: "/test" })));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    // Select ALL files in the group (dangerous — would delete all copies)
    act(() => {
      result.current.handle.toggleGroup(group);
    });

    act(() => {
      result.current.handle.requestClean();
    });

    expect(result.current.showConfirmModal).toBe(false);
    expect(result.current.warningMsg).toBe("warning_all_copies_selected");
    vi.useRealTimers();
  });

  it("opens showConfirmModal when only a safe subset (not all copies) are selected", async () => {
    vi.useFakeTimers();
    const { invoke } = await import("../utils");
    const group = makeGroup("partial", 15000000, 3); // 3 files, 15MB
    vi.mocked(invoke).mockResolvedValueOnce([group]);

    const { result } = renderHook(() => useDuplicateFinder(makeProps({ scanPath: "/test" })));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    // Flush any remaining async state updates
    await act(async () => {});

    // autoSelect pre-selects files[1] and files[2]. First clear all selections,
    // then select only files[1] (one copy, keeping files[0] and files[2]) — safe subset.
    act(() => {
      result.current.handle.unselectAll();
    });

    act(() => {
      result.current.handle.toggleFile(group.files[1].path);
    });

    act(() => {
      result.current.handle.requestClean();
    });

    expect(result.current.showConfirmModal).toBe(true);
    expect(result.current.warningMsg).toBe("");
    vi.useRealTimers();
  });
});

describe("useDuplicateFinder — handle.unselectAll()", () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it("removes only paths in visible (above-threshold) groups from selection", async () => {
    vi.useFakeTimers();
    const { invoke } = await import("../utils");
    const bigGroup = makeGroup("big", 50000000, 2); // 50MB — visible
    const tinyGroup = makeGroup("small", 1000, 2); // 1KB — filtered out
    vi.mocked(invoke).mockResolvedValueOnce([bigGroup, tinyGroup]);

    const { result } = renderHook(() => useDuplicateFinder(makeProps({ scanPath: "/test" })));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    // Manually select one tiny group file (below threshold)
    act(() => {
      result.current.handle.toggleFile(tinyGroup.files[0].path);
    });

    // Unselect all visible
    act(() => {
      result.current.handle.unselectAll();
    });

    // Big group files should be deselected (visible)
    for (const file of bigGroup.files) {
      expect(result.current.selectedPaths.has(file.path)).toBe(false);
    }
    // Tiny group file selected earlier should still be selected (not visible)
    expect(result.current.selectedPaths.has(tinyGroup.files[0].path)).toBe(true);
    vi.useRealTimers();
  });
});

describe("useDuplicateFinder — derived values", () => {
  beforeEach(() => {
    localStorageMock.clear();
  });

  it("totalWastedSpace = sum of size * (files.length - 1) per visible group", async () => {
    vi.useFakeTimers();
    const { invoke } = await import("../utils");
    // group1: 3 files, 15MB → wastes 2 × 15MB = 30MB (visible, above 10MB threshold)
    const group1 = makeGroup("g1", 15000000, 3);
    // group2: 2 files, 1KB → below 10MB threshold, not counted
    const group2 = makeGroup("g2", 1000, 2);
    vi.mocked(invoke).mockResolvedValueOnce([group1, group2]);

    const { result } = renderHook(() => useDuplicateFinder(makeProps({ scanPath: "/test" })));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(result.current.totalWastedSpace).toBe(15000000 * 2); // 30MB
    vi.useRealTimers();
  });

  it("filteredFilesCount = count of files in groups BELOW size threshold", async () => {
    vi.useFakeTimers();
    const { invoke } = await import("../utils");
    const bigGroup = makeGroup("big", 50000000, 3); // visible (50MB)
    const tinyGroup = makeGroup("tiny", 500, 4); // filtered out (500B)
    vi.mocked(invoke).mockResolvedValueOnce([bigGroup, tinyGroup]);

    const { result } = renderHook(() => useDuplicateFinder(makeProps({ scanPath: "/test" })));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(result.current.filteredFilesCount).toBe(4); // tinyGroup has 4 files
    vi.useRealTimers();
  });

  it("totalFilteredSize = sum of size * fileCount for groups below threshold", async () => {
    vi.useFakeTimers();
    const { invoke } = await import("../utils");
    const tinyGroup = makeGroup("tiny", 500, 4); // 500B × 4 = 2000B total
    vi.mocked(invoke).mockResolvedValueOnce([tinyGroup]);

    const { result } = renderHook(() => useDuplicateFinder(makeProps({ scanPath: "/test" })));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    expect(result.current.totalFilteredSize).toBe(500 * 4);
    vi.useRealTimers();
  });

  it("selectedCount counts only selected paths in visible groups after autoSelect", async () => {
    vi.useFakeTimers();
    const { invoke } = await import("../utils");
    const bigGroup = makeGroup("big", 50000000, 3); // visible; autoSelect picks files[1] + files[2]
    vi.mocked(invoke).mockResolvedValueOnce([bigGroup]);

    const { result } = renderHook(() => useDuplicateFinder(makeProps({ scanPath: "/test" })));

    await act(async () => {
      await vi.runAllTimersAsync();
    });

    // autoSelect picks all but the first file → 2 selected (files[1], files[2])
    expect(result.current.selectedCount).toBe(2);
    vi.useRealTimers();
  });
});
