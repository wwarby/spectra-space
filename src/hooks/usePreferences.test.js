import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import usePreferences from "./usePreferences";
import { setLanguage, saveLanguageChoice } from "../i18n";
import { invoke } from "../utils";

vi.mock("../i18n", () => ({
  t: (key) => key,
  setLanguage: vi.fn(),
  detectLanguage: () => "de",
  getDirection: () => "rtl",
  menuLabels: () => ({ open: "Öffnen" }),
  saveLanguageChoice: vi.fn()
}));
vi.mock("../utils", () => ({ invoke: vi.fn(() => Promise.resolve()) }));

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
    vi.stubGlobal("localStorage", mockLocalStorage);

    props = {
      activeLanguage: "en",
      setActiveLanguage: vi.fn(),
      languageChoice: null,
      setLanguageChoice: vi.fn(),
      setCheckedItems: vi.fn().mockImplementation((fn) => {
        if (typeof fn === "function") fn([]);
      }),
      setSkipSternWarning: vi.fn()
    };
  });

  it("puts the page and the menu bar in the language, without saving it as a choice", () => {
    renderHook(() => usePreferences(props));

    expect(document.documentElement.lang).toBe("en");
    expect(document.documentElement.dir).toBe("rtl");
    expect(invoke).toHaveBeenCalledWith("update_menu_language", { choice: null, labels: { open: "Öffnen" } });
    expect(mockLocalStorage.setItem).not.toHaveBeenCalled();
    document.documentElement.dir = "";
  });

  it("goes back to the system's language", () => {
    const { result } = renderHook(() => usePreferences(props));

    act(() => {
      result.current.changeLanguage(null);
    });

    expect(saveLanguageChoice).toHaveBeenCalledWith(null);
    expect(props.setLanguageChoice).toHaveBeenCalledWith(null);
    expect(setLanguage).toHaveBeenCalledWith("de");
    expect(props.setActiveLanguage).toHaveBeenCalledWith("de");
  });

  it("changeLanguage updates state, i18n and checkedItems", () => {
    const { result } = renderHook(() => usePreferences(props));

    act(() => {
      result.current.changeLanguage("es");
    });

    expect(setLanguage).toHaveBeenCalledWith("es");
    expect(saveLanguageChoice).toHaveBeenCalledWith("es");
    expect(props.setLanguageChoice).toHaveBeenCalledWith("es");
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
});
