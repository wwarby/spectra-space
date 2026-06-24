import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useTrashActions, { syncPathWithTree } from "./useTrashActions";
import * as utils from "../utils";

// Mock Sentry and Tauri IPC
vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));

const { mockInvoke } = vi.hoisted(() => ({
  mockInvoke: vi.fn().mockResolvedValue(undefined)
}));

vi.mock("../utils", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    invoke: mockInvoke
  };
});

// Setup localStorage mock
const localStorageStore = {};
const localStorageMock = {
  getItem: vi.fn((key) => localStorageStore[key] || null),
  setItem: vi.fn((key, value) => {
    localStorageStore[key] = String(value);
  }),
  clear: vi.fn(() => {
    for (const key in localStorageStore) {
      delete localStorageStore[key];
    }
  }),
  removeItem: vi.fn((key) => {
    delete localStorageStore[key];
  })
};
Object.defineProperty(global, "localStorage", { value: localStorageMock, writable: true });
Object.defineProperty(window, "localStorage", { value: localStorageMock, writable: true });

function makeTrashProps(overrides = {}) {
  const checkedItems = overrides.checkedItems ?? [];
  const navigationPath = overrides.navigationPath ?? [];
  const scanResult = overrides.scanResult ?? { path: "/Users/testuser", is_dir: true, children: [] };
  const homePathRef = { current: overrides.homePath ?? "/Users/testuser" };
  const modalRef = { current: { open: vi.fn(), close: vi.fn() } };
  const viewPathsRef = {
    current: {
      column: [],
      list: [],
      treemap: [],
      sunburst: [],
      ...overrides.viewPaths
    }
  };
  const scanResultRef = { current: scanResult };
  const navigationPathRef = { current: navigationPath };
  const demoData = {
    useDemoDataRef: { current: overrides.useDemoData ?? false }
  };
  const telemetry = overrides.telemetry ?? {
    trackDeletion: vi.fn()
  };

  return {
    checkedItems,
    setCheckedItems: vi.fn(),
    scanResult,
    setScanResult: vi.fn(),
    navigationPath,
    setNavigationPath: vi.fn(),
    viewMode: overrides.viewMode ?? "column",
    homePathRef,
    modalRef,
    viewPathsRef,
    scanResultRef,
    navigationPathRef,
    demoData,
    telemetry
  };
}

describe("syncPathWithTree()", () => {
  it("returns [newTree] when path has only the root", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const result = syncPathWithTree([root], root);
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(root);
  });

  it("returns empty array when newTree is null", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    expect(syncPathWithTree([root], null)).toEqual([]);
  });

  it("follows children by path match through multiple levels", () => {
    const grandchild = { path: "/root/child/grandchild", is_dir: false };
    const child = { path: "/root/child", is_dir: true, children: [grandchild] };
    const root = { path: "/root", is_dir: true, children: [child] };

    const pathArr = [root, child, grandchild];
    const result = syncPathWithTree(pathArr, root);

    expect(result).toHaveLength(3);
    expect(result[0]).toBe(root);
    expect(result[1]).toBe(child);
    expect(result[2]).toBe(grandchild);
  });

  it("stops and returns partial path when a child node is not found", () => {
    const deletedChild = { path: "/root/deleted-child", is_dir: false };
    const root = { path: "/root", is_dir: true, children: [] };

    const pathArr = [root, deletedChild];
    const result = syncPathWithTree(pathArr, root);

    expect(result).toHaveLength(1);
    expect(result[0]).toBe(root);
  });
});

describe("useTrashActions - triggerTrash", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("does nothing when checkedItems is empty", () => {
    const props = makeTrashProps({ checkedItems: [] });
    const { result } = renderHook(() => useTrashActions(props));

    act(() => {
      result.current.triggerTrash();
    });

    expect(props.modalRef.current.open).not.toHaveBeenCalled();
  });

  it("opens blocked modal if any path is blocked", () => {
    const props = makeTrashProps({
      checkedItems: [{ path: "/System" }] // blocked path
    });
    const { result } = renderHook(() => useTrashActions(props));

    act(() => {
      result.current.triggerTrash();
    });

    expect(props.modalRef.current.open).toHaveBeenCalledWith("blocked");
  });

  it("opens trash modal if path is safe", () => {
    const props = makeTrashProps({
      checkedItems: [{ path: "/Users/testuser/Downloads/file.txt" }]
    });
    const { result } = renderHook(() => useTrashActions(props));

    act(() => {
      result.current.triggerTrash();
    });

    expect(props.modalRef.current.open).toHaveBeenCalledWith("trash");
  });
});

describe("useTrashActions - confirmTrash", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("opens sternWarning modal if path warrants warning and skip is not set", () => {
    const props = makeTrashProps({
      checkedItems: [{ path: "/System/Library/Fonts/Arial.ttf" }] // triggers warning
    });
    const { result } = renderHook(() => useTrashActions(props));

    act(() => {
      result.current.confirmTrash();
    });

    expect(props.modalRef.current.close).toHaveBeenCalledWith("trash");
    expect(props.modalRef.current.open).toHaveBeenCalledWith("sternWarning");
  });

  it("skips sternWarning modal if skip warning preference is set", () => {
    localStorage.setItem("spectraspace_skip_stern_warning", "true");
    const props = makeTrashProps({
      checkedItems: [{ path: "/System/Library/Fonts/Arial.ttf" }]
    });
    const { result } = renderHook(() => useTrashActions(props));

    act(() => {
      result.current.confirmTrash();
    });

    expect(props.modalRef.current.close).toHaveBeenCalledWith("trash");
    expect(props.modalRef.current.close).toHaveBeenCalledWith("sternWarning");
  });

  it("skips warning if path does not trigger it", () => {
    const props = makeTrashProps({
      checkedItems: [{ path: "/Users/testuser/Downloads/file.txt" }]
    });
    const { result } = renderHook(() => useTrashActions(props));

    act(() => {
      result.current.confirmTrash();
    });

    expect(props.modalRef.current.close).toHaveBeenCalledWith("trash");
    expect(props.modalRef.current.close).toHaveBeenCalledWith("sternWarning");
  });
});

describe("useTrashActions - executeActualTrash", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue(undefined);
  });

  it("does nothing if itemsToDelete length is 0", async () => {
    const props = makeTrashProps({ checkedItems: [] });
    const { result } = renderHook(() => useTrashActions(props));

    await act(async () => {
      await result.current.executeActualTrash();
    });

    expect(mockInvoke).not.toHaveBeenCalled();
  });

  it("invokes trash_items and deletes locally", async () => {
    const fileNode = { path: "/Users/testuser/Downloads/file.txt", size: 100 };
    const rootNode = {
      path: "/Users/testuser",
      is_dir: true,
      size: 100,
      children: [fileNode]
    };
    const props = makeTrashProps({
      checkedItems: [fileNode],
      scanResult: rootNode
    });

    const { result } = renderHook(() => useTrashActions(props));

    await act(async () => {
      await result.current.executeActualTrash();
    });

    expect(mockInvoke).toHaveBeenCalledWith("trash_items", {
      paths: ["/Users/testuser/Downloads/file.txt"]
    });
    expect(props.telemetry.trackDeletion).toHaveBeenCalledWith(fileNode);
    expect(props.setScanResult).toHaveBeenCalled();
  });

  it("handles invoke errors gracefully and does not update local tree", async () => {
    mockInvoke.mockRejectedValue(new Error("Mock invoke failure"));
    const fileNode = { path: "/Users/testuser/Downloads/file.txt", size: 100 };
    const rootNode = {
      path: "/Users/testuser",
      is_dir: true,
      size: 100,
      children: [fileNode]
    };
    const props = makeTrashProps({
      checkedItems: [fileNode],
      scanResult: rootNode
    });

    const { result } = renderHook(() => useTrashActions(props));

    await act(async () => {
      await result.current.executeActualTrash();
    });

    expect(mockInvoke).toHaveBeenCalled();
    expect(props.setScanResult).not.toHaveBeenCalled();
  });

  it("handles local deletion errors gracefully", async () => {
    const spy = vi.spyOn(utils, "removePathAndRecalculate").mockImplementationOnce(() => {
      throw new Error("Local delete error");
    });
    const fileNode = { path: "/Users/testuser/Downloads/file.txt", size: 100 };
    const rootNode = {
      path: "/Users/testuser",
      is_dir: true,
      size: 100,
      children: [fileNode]
    };
    const props = makeTrashProps({
      checkedItems: [fileNode],
      scanResult: rootNode
    });

    const { result } = renderHook(() => useTrashActions(props));

    await act(async () => {
      await result.current.executeActualTrash();
    });

    expect(props.setScanResult).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

describe("useTrashActions - trashPaths", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockInvoke.mockResolvedValue(undefined);
  });

  it("does nothing if paths is empty", async () => {
    const props = makeTrashProps();
    const { result } = renderHook(() => useTrashActions(props));

    await act(async () => {
      await result.current.trashPaths([]);
    });

    expect(mockInvoke).not.toHaveBeenCalled();
  });

  it("invokes trash_items for paths and updates state recursively", async () => {
    const fileNode = { path: "/Users/testuser/Downloads/file.txt", size: 100 };
    const rootNode = {
      path: "/Users/testuser",
      is_dir: true,
      size: 100,
      children: [fileNode]
    };
    const props = makeTrashProps({
      scanResult: rootNode,
      navigationPath: [rootNode]
    });

    const { result } = renderHook(() => useTrashActions(props));

    await act(async () => {
      await result.current.trashPaths(["/Users/testuser/Downloads/file.txt"]);
    });

    expect(mockInvoke).toHaveBeenCalledWith("trash_items", {
      paths: ["/Users/testuser/Downloads/file.txt"]
    });
    expect(props.setScanResult).toHaveBeenCalled();
    expect(props.setNavigationPath).toHaveBeenCalled();
  });

  it("resets navigation and checked items if tree becomes null after deletion", async () => {
    const rootNode = {
      path: "/Users/testuser",
      is_dir: true,
      size: 100,
      children: []
    };
    const props = makeTrashProps({
      scanResult: rootNode,
      navigationPath: [rootNode]
    });

    const { result } = renderHook(() => useTrashActions(props));

    await act(async () => {
      // Removing the root path itself makes the tree null
      await result.current.trashPaths(["/Users/testuser"]);
    });

    expect(props.setScanResult).toHaveBeenCalledWith(null);
    expect(props.setNavigationPath).toHaveBeenCalledWith([]);
    expect(props.setCheckedItems).toHaveBeenCalledWith([]);
  });

  it("throws error and does not update state if invoke fails", async () => {
    mockInvoke.mockRejectedValue(new Error("Mock invoke failure"));
    const props = makeTrashProps();
    const { result } = renderHook(() => useTrashActions(props));

    await expect(async () => {
      await act(async () => {
        await result.current.trashPaths(["/Users/testuser/Downloads/file.txt"]);
      });
    }).rejects.toThrow("Mock invoke failure");

    expect(props.setScanResult).not.toHaveBeenCalled();
  });
});
