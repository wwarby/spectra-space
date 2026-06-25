import { describe, it, expect, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";

/**
 * Tests for useNavigation.js
 *
 * useNavigation uses React hooks (useCallback), so we need renderHook
 * to provide the React context.
 */

vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));
vi.mock("../utils", () => ({
  invoke: vi.fn().mockResolvedValue(null)
}));

import useNavigation from "./useNavigation";

// Build a minimal navigation context for testing
function makeNavProps(overrides = {}) {
  const navigationPath = overrides.navigationPath ?? [];
  const viewPathsRef = { current: { column: [], list: [], treemap: [], sunburst: [], ...overrides.viewPaths } };
  const scanStateRef = { current: overrides.scanState ?? "results" };
  const scanResultRef = { current: overrides.scanResult ?? null };
  const checkedItemsRef = { current: overrides.checkedItems ?? [] };
  const navigationPathRef = { current: navigationPath };
  const pendingLoadsRef = { current: new Map() };

  return {
    navigationPath,
    setNavigationPath: vi.fn(),
    setCheckedItems: vi.fn(),
    scanResult: overrides.scanResult ?? null,
    setScanResult: vi.fn(),
    setScanPath: vi.fn(),
    viewMode: overrides.viewMode ?? "column",
    setViewMode: vi.fn(),
    setLoadTrigger: vi.fn(),
    setScanState: vi.fn(),
    viewPathsRef,
    scanStateRef,
    scanResultRef,
    checkedItemsRef,
    navigationPathRef,
    pendingLoadsRef
  };
}

// ----- navigateToDepth() -----

describe("navigateToDepth()", () => {
  it("slices navigationPath to depth+1 and sets checkedItems to the last element", () => {
    const nodeA = { path: "/a", is_dir: true, children: [] };
    const nodeB = { path: "/a/b", is_dir: true, children: [] };
    const nodeC = { path: "/a/b/c", is_dir: false };

    const props = makeNavProps({
      navigationPath: [nodeA, nodeB, nodeC],
      viewMode: "column"
    });

    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.navigateToDepth(1); // depth=1 → slice to [0..2) = [nodeA, nodeB]
    });

    expect(props.setNavigationPath).toHaveBeenCalledWith([nodeA, nodeB]);
    expect(props.setCheckedItems).toHaveBeenCalledWith([nodeB]);
    expect(props.viewPathsRef.current.column).toEqual([nodeA, nodeB]);
  });

  it("navigates to depth 0 (root)", () => {
    const nodeA = { path: "/a", is_dir: true, children: [] };
    const nodeB = { path: "/a/b", is_dir: false };

    const props = makeNavProps({ navigationPath: [nodeA, nodeB] });

    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.navigateToDepth(0);
    });

    expect(props.setNavigationPath).toHaveBeenCalledWith([nodeA]);
    expect(props.setCheckedItems).toHaveBeenCalledWith([nodeA]);
  });
});

// ----- columnSelect() -----

describe("columnSelect()", () => {
  it("truncates path to colIdx+1 and does not set checkedItems when item is null (whitespace click)", async () => {
    const nodeA = { path: "/a", is_dir: true, children: [] };
    const nodeB = { path: "/a/b", is_dir: true, children: [] };

    const props = makeNavProps({
      navigationPath: [nodeA, nodeB],
      viewMode: "column"
    });

    const { result } = renderHook(() => useNavigation(props));

    await act(async () => {
      await result.current.columnSelect(0, null); // click whitespace in column 0
    });

    expect(props.setNavigationPath).toHaveBeenCalledWith([nodeA]);
    expect(props.viewPathsRef.current.column).toEqual([nodeA]);
    // setCheckedItems should NOT be called for null item
    expect(props.setCheckedItems).not.toHaveBeenCalled();
  });

  it("appends the file item to nav path and sets checkedItems when item is a file", async () => {
    const fileItem = { path: "/a/file.txt", is_dir: false };
    const nodeA = { path: "/a", is_dir: true, children: [fileItem] };

    const props = makeNavProps({
      navigationPath: [nodeA],
      viewMode: "column"
    });

    const { result } = renderHook(() => useNavigation(props));

    await act(async () => {
      await result.current.columnSelect(0, fileItem);
    });

    expect(props.setNavigationPath).toHaveBeenCalledWith([nodeA, fileItem]);
    expect(props.setCheckedItems).toHaveBeenCalledWith([fileItem]);
  });
});

// ----- handleViewModeChange() -----

describe("handleViewModeChange()", () => {
  it("is a no-op if the new mode is the same as current", () => {
    const nodeA = { path: "/a", is_dir: true, children: [] };
    const props = makeNavProps({
      navigationPath: [nodeA],
      viewMode: "column"
    });

    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.handleViewModeChange("column"); // same mode
    });

    expect(props.setNavigationPath).not.toHaveBeenCalled();
    expect(props.setViewMode).not.toHaveBeenCalled();
  });

  it("always resets to root [scanResult] when switching to list mode", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const nodeB = { path: "/root/b", is_dir: true, children: [] };

    const props = makeNavProps({
      navigationPath: [root, nodeB],
      viewMode: "column",
      scanResult: root
    });

    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.handleViewModeChange("list");
    });

    expect(props.setNavigationPath).toHaveBeenCalledWith([root]);
  });

  it("restores previously saved path when switching to a mode that has a saved path", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const treemapDeep = { path: "/root/subdir", is_dir: true, children: [] };

    const props = makeNavProps({
      navigationPath: [root],
      viewMode: "column",
      scanResult: root,
      viewPaths: { treemap: [root, treemapDeep] }
    });

    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.handleViewModeChange("treemap");
    });

    expect(props.setNavigationPath).toHaveBeenCalledWith([root, treemapDeep]);
  });

  it("shares drilldown state between treemap and sunburst modes", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const folderA = { path: "/root/folderA", is_dir: true, children: [] };

    const props = makeNavProps({
      navigationPath: [root, folderA],
      viewMode: "sunburst",
      scanResult: root,
      viewPaths: {
        column: [root],
        list: [root],
        treemap: [root],
        sunburst: [root, folderA]
      }
    });

    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.handleViewModeChange("treemap");
    });

    expect(props.setNavigationPath).toHaveBeenCalledWith([root, folderA]);
  });

  it("calls setViewMode with the new mode", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const props = makeNavProps({
      navigationPath: [root],
      viewMode: "column",
      scanResult: root
    });

    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.handleViewModeChange("treemap");
    });

    expect(props.setViewMode).toHaveBeenCalledWith("treemap");
  });
});

// ----- selectAllInActiveColumn() -----

describe("selectAllInActiveColumn()", () => {
  it("does nothing if scan state is not 'results'", () => {
    const root = { path: "/root", is_dir: true, children: [{ path: "/root/a", is_dir: false }] };
    const props = makeNavProps({
      navigationPath: [root],
      scanResult: root,
      scanState: "welcome"
    });

    const { result } = renderHook(() => useNavigation(props));
    props.scanStateRef.current = "welcome"; // not results

    act(() => {
      result.current.selectAllInActiveColumn();
    });

    expect(props.setCheckedItems).not.toHaveBeenCalled();
  });

  it("selects all children in the last directory column when no items are checked", () => {
    const child1 = { path: "/root/a", is_dir: false };
    const child2 = { path: "/root/b", is_dir: false };
    const root = { path: "/root", is_dir: true, children: [child1, child2] };

    const props = makeNavProps({
      navigationPath: [root],
      scanResult: root,
      scanState: "results",
      checkedItems: []
    });

    const { result } = renderHook(() => useNavigation(props));
    props.scanStateRef.current = "results";
    props.scanResultRef.current = root;

    act(() => {
      result.current.selectAllInActiveColumn();
    });

    // With no checked items and root (dir) as last node, should select root's children
    expect(props.setCheckedItems).toHaveBeenCalledWith([child1, child2]);
  });

  it("selects all children in active column when some items are already checked", () => {
    const child1 = { path: "/root/a", is_dir: false };
    const child2 = { path: "/root/b", is_dir: false };
    const root = { path: "/root", is_dir: true, children: [child1, child2] };

    const props = makeNavProps({
      navigationPath: [root],
      scanResult: root,
      scanState: "results",
      checkedItems: [child1]
    });

    const { result } = renderHook(() => useNavigation(props));
    props.scanStateRef.current = "results";
    props.scanResultRef.current = root;
    props.navigationPathRef.current = [root];
    props.checkedItemsRef.current = [child1];

    act(() => {
      result.current.selectAllInActiveColumn();
    });

    expect(props.setCheckedItems).toHaveBeenCalledWith([child1, child2]);
  });

  it("selects all children in active column when the last node in navigationPath is a file", () => {
    const child1 = { path: "/root/a", is_dir: false };
    const child2 = { path: "/root/b", is_dir: false };
    const root = { path: "/root", is_dir: true, children: [child1, child2] };

    const props = makeNavProps({
      navigationPath: [root, child1],
      scanResult: root,
      scanState: "results",
      checkedItems: []
    });

    const { result } = renderHook(() => useNavigation(props));
    props.scanStateRef.current = "results";
    props.scanResultRef.current = root;
    props.navigationPathRef.current = [root, child1];
    props.checkedItemsRef.current = [];

    act(() => {
      result.current.selectAllInActiveColumn();
    });

    expect(props.setCheckedItems).toHaveBeenCalledWith([child1, child2]);
  });
});

describe("initScanResultState()", () => {
  it("initialises scan result and navigation path", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const props = makeNavProps();
    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.initScanResultState(root);
    });

    expect(props.setScanResult).toHaveBeenCalledWith(root);
    expect(props.setNavigationPath).toHaveBeenCalledWith([root]);
    expect(props.setCheckedItems).toHaveBeenCalledWith([root]);
    expect(props.viewPathsRef.current.column).toEqual([root]);
  });
});

describe("clearState()", () => {
  it("clears all state and resets to welcome screen", () => {
    const props = makeNavProps();
    props.pendingLoadsRef.current.set("key", Promise.resolve());
    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.clearState();
    });

    expect(props.setScanResult).toHaveBeenCalledWith(null);
    expect(props.setNavigationPath).toHaveBeenCalledWith([]);
    expect(props.setCheckedItems).toHaveBeenCalledWith([]);
    expect(props.setScanPath).toHaveBeenCalledWith("");
    expect(props.setScanState).toHaveBeenCalledWith("welcome");
    expect(props.pendingLoadsRef.current.size).toBe(0);
  });
});

describe("columnSelect() - directories", () => {
  it("loads directory children from backend if not already loaded", async () => {
    const dirItem = { path: "/a/subdir", is_dir: true, children: null };
    const nodeA = { path: "/a", is_dir: true, children: [dirItem] };

    const props = makeNavProps({
      navigationPath: [nodeA],
      viewMode: "column"
    });

    const { invoke } = await import("../utils");
    const mockChildren = [{ path: "/a/subdir/file.txt", is_dir: false }];
    vi.mocked(invoke).mockResolvedValueOnce(mockChildren);

    const { result } = renderHook(() => useNavigation(props));

    await act(async () => {
      await result.current.columnSelect(0, dirItem);
    });

    expect(invoke).toHaveBeenCalledWith("get_directory_children", { path: "/a/subdir" });
    expect(dirItem.children).toEqual(mockChildren);
    expect(props.setNavigationPath).toHaveBeenCalledWith([nodeA, dirItem]);
  });

  it("handles directory loading failure gracefully", async () => {
    const dirItem = { path: "/a/subdir", is_dir: true, children: null };
    const nodeA = { path: "/a", is_dir: true, children: [dirItem] };

    const props = makeNavProps({
      navigationPath: [nodeA],
      viewMode: "column"
    });

    const { invoke } = await import("../utils");
    vi.mocked(invoke).mockRejectedValueOnce(new Error("Failed to load"));

    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const { result } = renderHook(() => useNavigation(props));

    await act(async () => {
      await result.current.columnSelect(0, dirItem);
    });

    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  it("reuses pending load promise if directory is already loading", async () => {
    const dirItem = { path: "/a/subdir", is_dir: true, children: null };
    const nodeA = { path: "/a", is_dir: true, children: [dirItem] };

    const props = makeNavProps({
      navigationPath: [nodeA],
      viewMode: "column"
    });

    const { invoke } = await import("../utils");
    let resolvePromise;
    const promise = new Promise((resolve) => { resolvePromise = resolve; });
    vi.mocked(invoke).mockReturnValueOnce(promise);

    const { result } = renderHook(() => useNavigation(props));

    // Start loading first time
    let p1;
    act(() => {
      p1 = result.current.loadDirectory(dirItem);
    });

    // Attempt to load second time
    let p2;
    act(() => {
      p2 = result.current.loadDirectory(dirItem);
    });

    expect(p1).toBe(p2); // Should be the same promise

    await act(async () => {
      resolvePromise([]);
      await p1;
    });
  });

  it("eager loads children of directory's children", async () => {
    const grandchild = { path: "/a/subdir/subsubdir", is_dir: true, children: null };
    const dirItem = { path: "/a/subdir", is_dir: true, children: [grandchild] };
    const nodeA = { path: "/a", is_dir: true, children: [dirItem] };

    const props = makeNavProps({
      navigationPath: [nodeA],
      viewMode: "column"
    });

    const { invoke } = await import("../utils");
    vi.mocked(invoke).mockResolvedValue([]);

    const { result } = renderHook(() => useNavigation(props));

    await act(async () => {
      await result.current.columnSelect(0, dirItem);
    });

    // Should eager load grandchild because it's a directory and children is null
    expect(invoke).toHaveBeenCalledWith("get_directory_children", { path: "/a/subdir/subsubdir" });
  });

  it("loadDirectory returns resolved promise with children if already loaded", async () => {
    const mockChildren = [{ path: "/a/subdir/file.txt", is_dir: false }];
    const dirItem = { path: "/a/subdir", is_dir: true, children: mockChildren };
    const props = makeNavProps();
    const { result } = renderHook(() => useNavigation(props));

    let res;
    await act(async () => {
      res = await result.current.loadDirectory(dirItem);
    });
    expect(res).toBe(mockChildren);
  });

  it("clears checkedItems if new mode has no saved path and scanResult is null", () => {
    const props = makeNavProps({
      navigationPath: [],
      viewMode: "column",
      scanResult: null,
      viewPaths: { treemap: [] }
    });

    const { result } = renderHook(() => useNavigation(props));

    act(() => {
      result.current.handleViewModeChange("treemap");
    });

    expect(props.setCheckedItems).toHaveBeenCalledWith([]);
  });
});
