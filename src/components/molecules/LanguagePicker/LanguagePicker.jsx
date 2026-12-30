import React from "react";
import { Globe, ChevronDown } from "lucide-react";
import { t, languages } from "../../../i18n";
import useAppStateContext from "../../../providers/useAppStateContext";
import styles from "./LanguagePicker.module.css";

/** Picks the app's language, or follows the Mac's. The menu bar's Language menu does the same. */
export default function LanguagePicker() {
  const { languageChoice, handle } = useAppStateContext();

  return (
    <label className={styles.picker}>
      <Globe size={15} aria-hidden="true" />
      <select
        aria-label={t("language")}
        value={languageChoice ?? ""}
        onChange={(e) => handle.changeLanguage(e.target.value || null)}
      >
        <option value="">{t("language_auto")}</option>
        {languages.map(({ code, name }) => (
          <option key={code} value={code} lang={code}>{name}</option>
        ))}
      </select>
      <ChevronDown size={13} aria-hidden="true" />
    </label>
  );
}
