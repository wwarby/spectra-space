import { useEffect } from "react";
import * as Sentry from "@sentry/react";
import { t, setLanguage } from "../i18n";

/**
 * Language, warning preferences, and upgrade interest tracking.
 *
 * Owns no state — receives atoms and setters from AppStateProvider.
 */
export default function usePreferences({
  activeLanguage, setActiveLanguage,
  setCheckedItems,
  setSkipSternWarning,
  // Refs
  nudgeTriggerSourceRef,
  // External
  telemetry
}) {
  // --- Language sync ---
  useEffect(() => {
    localStorage.setItem("spectra-space-language", activeLanguage);
    if (telemetry) {
      telemetry.telemetryInfoRef.current.language = activeLanguage;
    }
    Sentry.setTag("language", activeLanguage);
  }, [activeLanguage, telemetry]);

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
    },

    trackUpgradeInterest: () => {
      Sentry.metrics.count("pro_purchase_interest", 1, {
        attributes: {
          nudge_trigger: nudgeTriggerSourceRef.current,
          ...(telemetry ? telemetry.telemetryInfoRef.current : {})
        }
      });
      return Promise.resolve();
    }
  };
}
