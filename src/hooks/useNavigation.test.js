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
});
