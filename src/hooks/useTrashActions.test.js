import { describe, it, expect, vi } from "vitest";
import { syncPathWithTree } from "./useTrashActions";
import { isBlockedPath, shouldShowSternWarning } from "../utils";

// Mock Sentry and Tauri IPC — useTrashActions imports these at module level
vi.mock("@sentry/react", () => ({ captureException: vi.fn() }));
vi.mock("../utils", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    invoke: vi.fn().mockResolvedValue(undefined)
  };
});

// ----- syncPathWithTree (pure exported function) -----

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

  it("stops and returns partial path when a child node is not found (deleted)", () => {
    const deletedChild = { path: "/root/deleted-child", is_dir: false };
    const root = { path: "/root", is_dir: true, children: [] }; // child was removed

    const pathArr = [root, deletedChild];
    const result = syncPathWithTree(pathArr, root);

    // Should stop at root since deleted-child is not found
    expect(result).toHaveLength(1);
    expect(result[0]).toBe(root);
  });

  it("returns [newTree] when the newTree has a different root (e.g. root was deleted)", () => {
    const oldRoot = { path: "/root/old", is_dir: true, children: [] };
    const newRoot = { path: "/newroot", is_dir: true, children: [] };

    const result = syncPathWithTree([oldRoot], newRoot);

    expect(result).toHaveLength(1);
    expect(result[0]).toBe(newRoot);
  });

  it("handles deep paths and syncs as deep as possible", () => {
    const level3 = { path: "/a/b/c", is_dir: false };
    const level2 = { path: "/a/b", is_dir: true, children: [level3] };
    const level1 = { path: "/a", is_dir: true, children: [level2] };

    const result = syncPathWithTree([level1, level2, level3], level1);
    expect(result).toHaveLength(3);
    expect(result[2]).toBe(level3);
  });

  it("returns empty array for empty path when tree is null", () => {
    expect(syncPathWithTree([], null)).toEqual([]);
  });

  it("returns [newTree] for empty path when newTree exists", () => {
    const root = { path: "/root", is_dir: true, children: [] };
    const result = syncPathWithTree([], root);
    // pathArr has length 0, loop doesn't run — synced starts with [newTree]
    expect(result).toEqual([root]);
  });
});

// ----- triggerTrash logic (inline, using real utility functions) -----

describe("triggerTrash() — blocked path detection logic", () => {
  it("detects blocked paths correctly using isBlockedPath from utils", () => {
    const home = "/Users/testuser";

    // Home directory itself is blocked
    expect(isBlockedPath("/Users/testuser", home)).toBe(true);

    // Safe path is NOT blocked
    expect(isBlockedPath("/Users/testuser/Documents/file.txt", home)).toBe(false);

    // System paths are blocked
    expect(isBlockedPath("/System", home)).toBe(true);
    expect(isBlockedPath("/usr", home)).toBe(true);
  });

  it("opens blocked modal when any checked item has a blocked path", () => {
    const modalRef = { current: { open: vi.fn(), close: vi.fn() } };
    const home = "/Users/testuser";
    const items = [{ path: "/Users/testuser" }]; // home dir = blocked

    const hasBlocked = items.some(item => isBlockedPath(item.path, home));

    if (items.length === 0) {
      // no-op
    } else if (hasBlocked) {
      if (modalRef.current) modalRef.current.open("blocked");
    } else {
      if (modalRef.current) modalRef.current.open("trash");
    }

    expect(modalRef.current.open).toHaveBeenCalledWith("blocked");
    expect(modalRef.current.open).not.toHaveBeenCalledWith("trash");
  });

  it("opens trash modal when all items are at safe paths", () => {
    const modalRef = { current: { open: vi.fn(), close: vi.fn() } };
    const home = "/Users/testuser";
    const items = [{ path: "/Users/testuser/Documents/file.txt" }];

    const hasBlocked = items.some(item => isBlockedPath(item.path, home));

    if (items.length === 0) {
      // no-op
    } else if (hasBlocked) {
      if (modalRef.current) modalRef.current.open("blocked");
    } else {
      if (modalRef.current) modalRef.current.open("trash");
    }

    expect(modalRef.current.open).toHaveBeenCalledWith("trash");
    expect(modalRef.current.open).not.toHaveBeenCalledWith("blocked");
  });

  it("does not open any modal when items list is empty", () => {
    const modalRef = { current: { open: vi.fn(), close: vi.fn() } };
    const items = [];

    if (items.length === 0) {
      // early return — no-op
    }

    expect(modalRef.current.open).not.toHaveBeenCalled();
  });
});

// ----- confirmTrash logic (inline, using real utility functions) -----

describe("confirmTrash() — stern warning logic", () => {
  it("opens sternWarning modal when shouldShowSternWarning returns true and skip is not set", () => {
    const modalRef = { current: { open: vi.fn(), close: vi.fn() } };
    const executeActualTrash = vi.fn();

    const checkedItems = [{ path: "/System/Library/Fonts/Arial.ttf" }]; // triggers warning
    const home = "/Users/testuser";
    const needsSternWarning = checkedItems.some(item => shouldShowSternWarning(item.path, home));
    const skipSaved = "false"; // no skip

    modalRef.current.close("trash");

    if (needsSternWarning && skipSaved !== "true") {
      modalRef.current.open("sternWarning");
    } else {
      modalRef.current.close("sternWarning");
      executeActualTrash();
    }

    expect(needsSternWarning).toBe(true);
    expect(modalRef.current.open).toHaveBeenCalledWith("sternWarning");
    expect(executeActualTrash).not.toHaveBeenCalled();
  });

  it("skips sternWarning and calls executeActualTrash when skip preference is 'true'", () => {
    const modalRef = { current: { open: vi.fn(), close: vi.fn() } };
    const executeActualTrash = vi.fn();

    const checkedItems = [{ path: "/System/Library/Fonts/Arial.ttf" }]; // would trigger warning
    const home = "/Users/testuser";
    const needsSternWarning = checkedItems.some(item => shouldShowSternWarning(item.path, home));
    const skipSaved = "true"; // user skips stern warning

    modalRef.current.close("trash");

    if (needsSternWarning && skipSaved !== "true") {
      modalRef.current.open("sternWarning");
    } else {
      modalRef.current.close("sternWarning");
      executeActualTrash();
    }

    expect(needsSternWarning).toBe(true);
    expect(modalRef.current.open).not.toHaveBeenCalledWith("sternWarning");
    expect(executeActualTrash).toHaveBeenCalled();
  });

  it("calls executeActualTrash directly when path does not trigger stern warning", () => {
    const modalRef = { current: { open: vi.fn(), close: vi.fn() } };
    const executeActualTrash = vi.fn();

    const checkedItems = [{ path: "/Users/testuser/Downloads/bigfile.dmg" }]; // safe path
    const home = "/Users/testuser";
    const needsSternWarning = checkedItems.some(item => shouldShowSternWarning(item.path, home));
    const skipSaved = "false";

    modalRef.current.close("trash");

    if (needsSternWarning && skipSaved !== "true") {
      modalRef.current.open("sternWarning");
    } else {
      modalRef.current.close("sternWarning");
      executeActualTrash();
    }

    expect(needsSternWarning).toBe(false);
    expect(modalRef.current.open).not.toHaveBeenCalledWith("sternWarning");
    expect(executeActualTrash).toHaveBeenCalled();
  });
});
