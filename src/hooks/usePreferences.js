import { useEffect } from "react";
import { t, setLanguage, detectLanguage, getDirection, menuLabels, saveLanguageChoice } from "../i18n";
import { invoke } from "../utils";

/**
 * Language and warning preferences.
 *
 * Owns no state — receives atoms and setters from AppStateProvider.
 */
export default function usePreferences({
  activeLanguage, setActiveLanguage,
  languageChoice, setLanguageChoice,
  setCheckedItems,
  setSkipSternWarning
}) {
  // --- Language sync ---
  useEffect(() => {
    document.documentElement.lang = activeLanguage;
    document.documentElement.dir = getDirection();
    invoke("update_menu_language", { choice: languageChoice, labels: menuLabels() }).catch((err) => {
      console.error("Failed to translate the menu bar:", err);
    });
  }, [activeLanguage, languageChoice]);

  return {
    // A null code follows the system's language
    changeLanguage: (code) => {
      const langCode = code || detectLanguage();
      saveLanguageChoice(code || null);
      setLanguageChoice(code || null);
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
