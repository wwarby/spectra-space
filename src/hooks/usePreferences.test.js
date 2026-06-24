import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import usePreferences from "./usePreferences";
import { setLanguage } from "../i18n";

const { mockCount, mockSetTag } = vi.hoisted(() => ({
  mockCount: vi.fn(),
  mockSetTag: vi.fn()
}));

vi.mock("@sentry/react", () => {
  return {
    setTag: mockSetTag,
    metrics: {
      count: mockCount
    }
  };
});

vi.mock("../i18n", () => ({
  t: (key) => key,
  setLanguage: vi.fn()
}));

describe("usePreferences", () => {
  let props;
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
      }),
      clear: vi.fn(() => {
        for (const k in store) delete store[k];
      })
    };
    global.localStorage = mockLocalStorage;

    props = {
      activeLanguage: "en",
      setActiveLanguage: vi.fn(),
      setCheckedItems: vi.fn().mockImplementation((fn) => {
        if (typeof fn === "function") fn([]);
      }),
      setSkipSternWarning: vi.fn(),
      nudgeTriggerSourceRef: { current: "test" },
      telemetry: {
        telemetryInfoRef: { current: { language: "en", appVersion: "1.0.0" } }
      }
    };
  });

  it("syncs language to localStorage, telemetry, and Sentry on mount/change", async () => {
    renderHook(() => usePreferences(props));

    expect(mockLocalStorage.setItem).toHaveBeenCalledWith("spectra-space-language", "en");
    expect(props.telemetry.telemetryInfoRef.current.language).toBe("en");
    
    await act(async () => {
      await Promise.resolve();
    });
    expect(mockSetTag).toHaveBeenCalledWith("language", "en");
  });

  it("changeLanguage updates state, i18n and checkedItems", () => {
    const { result } = renderHook(() => usePreferences(props));

    act(() => {
      result.current.changeLanguage("es");
    });

    expect(setLanguage).toHaveBeenCalledWith("es");
    expect(props.setActiveLanguage).toHaveBeenCalledWith("es");
    expect(props.setCheckedItems).toHaveBeenCalled();
  });

  it("resetWarnings clears warning preference in localStorage and state", () => {
    const alertSpy = vi.spyOn(window, "alert").mockImplementation(() => {});
    const { result } = renderHook(() => usePreferences(props));

    act(() => {
      result.current.resetWarnings();
    });

    expect(mockLocalStorage.removeItem).toHaveBeenCalledWith("spectraspace_skip_stern_warning");
    expect(props.setSkipSternWarning).toHaveBeenCalledWith(false);
    expect(alertSpy).toHaveBeenCalledWith("warnings_reset_msg");
    
    alertSpy.mockRestore();
  });

  it("handleSkipSternWarningChange updates warning preference state and localStorage", () => {
    const { result } = renderHook(() => usePreferences(props));

    act(() => {
      result.current.handleSkipSternWarningChange(true);
    });

    expect(props.setSkipSternWarning).toHaveBeenCalledWith(true);
    expect(mockLocalStorage.setItem).toHaveBeenCalledWith("spectraspace_skip_stern_warning", "true");
  });

  it("trackUpgradeInterest sends count metric to Sentry", async () => {
    const { result } = renderHook(() => usePreferences(props));

    let promise;
    act(() => {
      promise = result.current.trackUpgradeInterest();
    });

    await act(async () => {
      await promise;
    });

    expect(mockCount).toHaveBeenCalledWith(
      "pro_purchase_interest",
      1,
      {
        attributes: {
          nudge_trigger: "test",
          language: "en",
          appVersion: "1.0.0"
        }
      }
    );
  });
});
