import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useDemoData from "./useDemoData";
import { invoke } from "../utils";

vi.mock("../utils", () => ({
  invoke: vi.fn().mockResolvedValue(undefined),
  prepareTree: vi.fn((tree) => tree)
}));

describe("useDemoData", () => {
  let mockLocalStorage;

  beforeEach(() => {
    vi.clearAllMocks();

    const store = {};
    mockLocalStorage = {
      getItem: vi.fn((key) => store[key] || null),
      setItem: vi.fn((key, val) => {
        store[key] = String(val);
      }),
      removeItem: vi.fn((key) => {
        delete store[key];
      })
    };
    vi.stubGlobal("localStorage", mockLocalStorage);
  });

  it("initialises flag from localStorage and sets it in effect", () => {
    mockLocalStorage.setItem("spectra-space-demo-data", "true");
    
    const { result } = renderHook(() => useDemoData());

    expect(result.current.useDemoData).toBe(true);
    expect(result.current.useDemoDataRef.current).toBe(true);

    expect(mockLocalStorage.setItem).toHaveBeenCalledWith("spectra-space-demo-data", true);
    expect(invoke).toHaveBeenCalledWith("update_demo_data_status", { isDemo: true });
  });

  it("handles getDemoScanTree, getDemoDiskStats, and getDemoDuplicates", () => {
    const { result } = renderHook(() => useDemoData());

    const tree = result.current.getDemoScanTree();
    expect(tree).toBeDefined();
    expect(tree.name).toBe("demo-user");

    const stats = result.current.getDemoDiskStats(100);
    expect(stats.total).toBe(512000000000);
    expect(stats.available).toBe(512000000000 - 100);

    const duplicates = result.current.getDemoDuplicates();
    expect(duplicates).toBeDefined();
    expect(Array.isArray(duplicates)).toBe(true);
  });

  it("getDemoDuplicates uses window.__demoDuplicates if defined", () => {
    const { result } = renderHook(() => useDemoData());
    const mockDupes = [{ size: 10, files: [] }];
    window.__demoDuplicates = mockDupes;

    expect(result.current.getDemoDuplicates()).toBe(mockDupes);
    delete window.__demoDuplicates;
  });

  it("updates demo data status state and invokes backend update", () => {
    const { result } = renderHook(() => useDemoData());

    act(() => {
      result.current.setUseDemoData(true);
    });

    expect(result.current.useDemoData).toBe(true);
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith("spectra-space-demo-data", true);
    expect(invoke).toHaveBeenCalledWith("update_demo_data_status", { isDemo: true });
  });

  it("handles invoke failure gracefully when updating demo status", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(invoke).mockRejectedValueOnce(new Error("Invoke failed"));

    const { result } = renderHook(() => useDemoData());

    act(() => {
      result.current.setUseDemoData(true);
    });

    await act(async () => {
      await Promise.resolve();
    });

    expect(consoleSpy).toHaveBeenCalled();
    consoleSpy.mockRestore();
  });
});
