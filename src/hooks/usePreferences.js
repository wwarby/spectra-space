import { useEffect } from "react";
import { t, setLanguage } from "../i18n";

/**
 * Language and warning preferences.
 *
 * Owns no state — receives atoms and setters from AppStateProvider.
 */
export default function usePreferences({
  activeLanguage, setActiveLanguage,
  setCheckedItems,
  setSkipSternWarning
}) {
  // --- Language sync ---
  useEffect(() => {
    localStorage.setItem("spectra-space-language", activeLanguage);
  }, [activeLanguage]);

  return {
    changeLanguage: (langCode) => {
      setLanguage(langCode);
      setActiveLanguage(langCode);
      setCheckedItems(prev => [...prev]);
    },

    resetWarnings: () => {
      localStorage.removeItem("spectraspace_skip_stern_warning");
      setSkipSternWarning(false);
      alert(t("warnings_reset_msg"));
    },

    handleSkipSternWarningChange: (checked) => {
      setSkipSternWarning(checked);
      localStorage.setItem("spectraspace_skip_stern_warning", checked ? "true" : "false");
    }
  };
}
