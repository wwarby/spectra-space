import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import useBuyProLabel from "./useBuyProLabel";
import useProStatus from "../providers/useProStatus";

vi.mock("../providers/useProStatus", () => ({
  default: vi.fn()
}));

vi.mock("../i18n", () => ({
  t: (key, options) => {
    if (key === "buy_pro_price") return `Buy Pro: ${options?.price}`;
    if (key === "upgrade_button") return "Upgrade";
    return key;
  }
}));

describe("useBuyProLabel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns localized price label if price exists", () => {
    vi.mocked(useProStatus).mockReturnValue({ localizedPrice: "$9.99" });
    const { result } = renderHook(() => useBuyProLabel());
    expect(result.current).toBe("Buy Pro: $9.99");
  });

  it("returns upgrade button label if price does not exist", () => {
    vi.mocked(useProStatus).mockReturnValue({ localizedPrice: null });
    const { result } = renderHook(() => useBuyProLabel());
    expect(result.current).toBe("Upgrade");
  });
});
