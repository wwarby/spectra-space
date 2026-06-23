import React, { useState, useEffect, useCallback } from "react";
import {
  Key, RefreshCw, CheckCircle,
  ExternalLink, X, Zap, FileText, Heart
} from "lucide-react";
import s from "./SettingsModal.module.css";
import { t } from "../../../i18n";
import useProStatus from "../../../providers/useProStatus";
import useAppStateContext from "../../../providers/useAppStateContext";
import useModal from "../../../providers/useModal";
import { invoke, getWebsiteUrl } from "../../../utils";
import LicenseKeyInput from "../../atoms/LicenseKeyInput/LicenseKeyInput";
import ErrorMessage from "../../atoms/ErrorMessage/ErrorMessage";

const TABS = ["license", "updates"];

// ─── Sub-components defined at MODULE scope ──────────────────────────────────
// IMPORTANT: these must NOT be defined inside SettingsModal's render function.
// Defining components inside a render function causes React to treat them as
// new types on every re-render, which unmounts/remounts them — destroying focus.

function FeatureList() {
  return (
    <ul className={s.featureList}>
      {[1, 2, 3, 4].map(n => (
        <li key={n} className={s.featureItem}>
          <CheckCircle size={13} className={s.featureCheck} aria-hidden="true" />
          {t(`pro_feature_${n}`)}
        </li>
      ))}
    </ul>
  );
}

// State 1 — App Store, not Pro
function AppStoreUpsell({ localizedPrice, isRestoring, purchasePro, restorePurchases, errorMsg }) {
  const buyLabel = localizedPrice
    ? t("buy_pro_price", { price: localizedPrice })
    : t("upgrade_button");

  return (
    <div className={s.upsellCard}>
      <div className={s.upsellHeader}>
        <div className={s.upsellIconBox}><Zap size={22} aria-hidden="true" /></div>
        <div>
          <div className={s.upsellTitle}>{t("settings_upsell_title")}</div>
          <div className={s.upsellTagline}>{t("settings_upsell_tagline")}</div>
        </div>
      </div>
      <FeatureList />
      <button className={s.primaryBtn} onClick={purchasePro} disabled={isRestoring}>
        {buyLabel}
      </button>
      <button className={s.ghostBtn} onClick={restorePurchases} disabled={isRestoring}>
        {isRestoring ? t("restoring") : t("restore_purchases")}
      </button>
      <ErrorMessage message={errorMsg} />
    </div>
  );
}

// State 2 — App Store, Pro active
function AppStorePro({ transactionId, claimCode, claimCodeLoading, onOpenClaim }) {
  return (
    <>
      <div className={s.proBadge}>
        <CheckCircle size={15} className={s.proBadgeIcon} aria-hidden="true" />
        <div>
          <div className={s.proBadgeTitle}>{t("settings_pro_active")}</div>
          <div className={s.proBadgeEdition}>{t("settings_pro_edition_appstore")}</div>
        </div>
      </div>
      <div className={s.section}>
        <h3 className={s.sectionTitle}>{t("settings_direct_download_title")}</h3>
        <p className={s.sectionDesc}>{t("settings_direct_download_desc")}</p>
        {transactionId ? (
          <button
            className={s.secondaryBtn}
            onClick={onOpenClaim}
            disabled={!claimCode || claimCodeLoading}
          >
            {claimCodeLoading ? "…" : t("settings_claim_license_btn")}
            <ExternalLink size={13} aria-hidden="true" />
          </button>
        ) : (
          <p className={s.dimNote}>{t("settings_migration_no_code")}</p>
        )}
      </div>
      <div className={s.section}>
        <h3 className={s.sectionTitle}>{t("settings_pro_lifetime_title")}</h3>
        <p className={s.sectionDesc}>{t("settings_pro_lifetime_desc")}</p>
        <div className={s.thanksBox}>
          <Heart size={14} className={s.thanksIcon} aria-hidden="true" />
          <p className={s.thanksText}>{t("settings_pro_thanks")}</p>
        </div>
      </div>
    </>
  );
}

// State 3 — Direct edition, not Pro
function DirectUpsell({ localizedPrice, inputKey, onKeyChange, activating, onActivate, purchasePro, errorMsg }) {
  const buyLabel = localizedPrice
    ? t("buy_pro_price", { price: localizedPrice })
    : t("upgrade_button");

  return (
    <div className={s.upsellCard}>
      <div className={s.upsellHeader}>
        <div className={s.upsellIconBox}><Zap size={22} aria-hidden="true" /></div>
        <div>
          <div className={s.upsellTitle}>{t("settings_upsell_title")}</div>
          <div className={s.upsellTagline}>{t("settings_upsell_tagline")}</div>
        </div>
      </div>
      <FeatureList />
      <button className={s.primaryBtn} onClick={purchasePro}>{buyLabel}</button>
      <div className={s.dividerRow}>
        <span className={s.dividerLine} />
        <span className={s.dividerText}>{t("settings_enter_key_desc")}</span>
        <span className={s.dividerLine} />
      </div>
      <div className={s.keyInputRow}>
        <LicenseKeyInput
          value={inputKey}
          onChange={onKeyChange}
          disabled={activating}
          className={s.keyInput}
        />
        <button
          className={s.activateBtn}
          onClick={onActivate}
          disabled={activating || inputKey.replace(/-/g, "").length < 25}
        >
          <span className={s.btnTextContainer}>
            <span className={`${s.btnText} ${activating ? s.hiddenText : ""}`}>
              {t("activate_license")}
            </span>
            <span className={`${s.btnText} ${!activating ? s.hiddenText : ""}`}>
              …
            </span>
          </span>
        </button>
      </div>
      <ErrorMessage message={errorMsg} />
    </div>
  );
}

// State 4 — Direct edition, Pro active
function DirectPro({ licenseKey, activating, onDeactivate, maskKey, errorMsg }) {
  return (
    <>
      <div className={s.proBadge}>
        <CheckCircle size={15} className={s.proBadgeIcon} aria-hidden="true" />
        <div>
          <div className={s.proBadgeTitle}>{t("settings_pro_active")}</div>
          <div className={s.proBadgeEdition}>{t("settings_pro_edition_direct")}</div>
        </div>
      </div>
      <div className={s.section}>
        <h3 className={s.sectionTitle}>{t("settings_pro_lifetime_title")}</h3>
        <p className={s.sectionDesc}>{t("settings_pro_lifetime_desc")}</p>
        <div className={s.thanksBox}>
          <Heart size={14} className={s.thanksIcon} aria-hidden="true" />
          <p className={s.thanksText}>{t("settings_pro_thanks")}</p>
        </div>
      </div>
      {licenseKey && (
        <div className={s.section}>
          <div className={s.fieldLabel}>{t("license_activated")}</div>
          <div className={s.licenseKeyValue}>{maskKey(licenseKey)}</div>
          <button className={s.dangerBtn} disabled={activating} onClick={onDeactivate}>
            {t("deactivate_license")}
          </button>
        </div>
      )}
      <ErrorMessage message={errorMsg} />
    </>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

export default function SettingsModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState("license");
  const {
    isPro,
    isSandboxed,
    licenseKey,
    transactionId,
    localizedPrice,
    isRestoring,
    enterLicenseKey,
    removeLicenseKey,
    purchasePro,
    restorePurchases,
    errorMsg,
    setErrorMsg,
  } = useProStatus();
  const { setUpdateInfo } = useAppStateContext();
  const modal = useModal();

  // License key input — formatted value including dashes
  const [inputKey, setInputKey] = useState("");
  const [activating, setActivating] = useState(false);

  // Claim code
  const [claimCode, setClaimCode] = useState("");
  const [claimCodeLoading, setClaimCodeLoading] = useState(false);

  // Updates tab
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateStatus, setUpdateStatus] = useState(null);
  const [autoUpdate, setAutoUpdate] = useState(
    () => localStorage.getItem("settings.autoUpdate") !== "false"
  );
  const [includeBeta, setIncludeBeta] = useState(
    () => localStorage.getItem("settings.includeBeta") === "true"
  );

  const handleAutoUpdateToggle = () => {
    setAutoUpdate(prev => {
      const next = !prev;
      localStorage.setItem("settings.autoUpdate", String(next));
      return next;
    });
  };

  const handleIncludeBetaToggle = () => {
    setIncludeBeta(prev => {
      const next = !prev;
      localStorage.setItem("settings.includeBeta", String(next));
      return next;
    });
  };

  const fetchClaimCode = useCallback(() => {
    if (!transactionId || claimCode) return;
    setClaimCodeLoading(true);
    // In dev mode the transaction ID is synthetic — skip the Rust backend
    // and return a display code directly so the UI flow can be tested.
    if (import.meta.env.DEV && transactionId.startsWith("MOCK-")) {
      setClaimCode("SSMC-MOCKCODE0001-AB12");
      setClaimCodeLoading(false);
      return;
    }
    invoke("get_claim_code", { transactionId })
      .then(code => setClaimCode(code))
      .catch(err => console.error("Failed to get claim code:", err))
      .finally(() => setClaimCodeLoading(false));
  }, [transactionId, claimCode]);

  useEffect(() => {
    if (isOpen && isSandboxed && isPro && transactionId) fetchClaimCode();
  }, [isOpen, isSandboxed, isPro, transactionId, fetchClaimCode]);

  useEffect(() => {
    if (!isOpen) return;
    const handler = (e) => { if (e.key === "Escape") handleClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleActivate = async () => {
    const raw = inputKey.replace(/-/g, "");
    if (raw.length < 25) return;
    setActivating(true);
    const success = await enterLicenseKey(inputKey); // pass with dashes
    setActivating(false);
    if (success) setInputKey("");
  };

  const handleDeactivate = async () => {
    setActivating(true);
    await removeLicenseKey();
    setActivating(false);
  };

  const handleOpenClaimPage = () => {
    if (!claimCode) return;
    invoke("open_url", { url: getWebsiteUrl(`/claim?txn=${claimCode}`) }).catch(console.error);
  };

  const handleCheckForUpdates = async () => {
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    setUpdateStatus(null);
    const startTime = Date.now();

    // Mock behavior in browser development mode (outside of Tauri container)
    if (typeof window !== "undefined" && !window.__TAURI_INTERNALS__) {
      await new Promise(resolve => setTimeout(resolve, 800));
      setCheckingUpdate(false);
      setUpdateStatus("up-to-date");
      return;
    }

    try {
      const { check } = await import("@tauri-apps/plugin-updater");
      const update = await check({
        headers: {
          "x-include-beta": includeBeta ? "true" : "false"
        }
      });
      const elapsed = Date.now() - startTime;
      if (elapsed < 800) {
        await new Promise(resolve => setTimeout(resolve, 800 - elapsed));
      }
      setCheckingUpdate(false);
      if (update) {
        setUpdateInfo(update);
        handleClose();
        modal.open("update");
      } else {
        setUpdateStatus("up-to-date");
      }
    } catch (err) {
      console.warn("Failed to check for updates:", err);
      const elapsed = Date.now() - startTime;
      if (elapsed < 800) {
        await new Promise(resolve => setTimeout(resolve, 800 - elapsed));
      }
      setCheckingUpdate(false);
      setUpdateStatus("error");
    }
  };

  const handleClose = () => {
    setErrorMsg("");
    onClose();
  };

  const maskKey = (key) => {
    if (!key || key.length <= 8) return "****";
    if (key.startsWith("SPECTRA-")) return `SPECTRA-****-${key.slice(-4)}`;
    return `${key.slice(0, 4)}-****-${key.slice(-4)}`;
  };

  if (!isOpen) return null;

  return (
    <div className={s.overlay} onClick={handleClose}>
      <div
        className={s.card}
        onClick={e => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t("settings")}
      >
        {/* ── Header ── */}
        <div className={s.header}>
          <h2 className={s.title}>{t("settings")}</h2>
          <button className={s.closeX} onClick={handleClose} aria-label={t("close")}>
            <X size={15} />
          </button>
        </div>

        {/* ── Body ── */}
        <div className={s.body}>

          {/* Vertical sidebar */}
          <nav className={s.sidebar} aria-label={t("aria_settings_sections")}>
            {TABS.map(tab => (
              <button
                key={tab}
                className={`${s.sideTab} ${activeTab === tab ? s.sideTabActive : ""}`}
                onClick={() => setActiveTab(tab)}
              >
                {tab === "license" && <Key size={14} aria-hidden="true" />}
                {tab === "updates" && <RefreshCw size={14} aria-hidden="true" />}
                {t(`settings_tab_${tab}`)}
              </button>
            ))}
          </nav>

          {/* Content pane */}
          <div className={s.pane}>

            {/* ── LICENSE TAB ── */}
            {activeTab === "license" && (
              <div className={s.tabContent}>
                {isSandboxed ? (
                  isPro
                    ? <AppStorePro
                        transactionId={transactionId}
                        claimCode={claimCode}
                        claimCodeLoading={claimCodeLoading}
                        onOpenClaim={handleOpenClaimPage}
                      />
                    : <AppStoreUpsell
                        localizedPrice={localizedPrice}
                        isRestoring={isRestoring}
                        purchasePro={purchasePro}
                        restorePurchases={restorePurchases}
                        errorMsg={errorMsg}
                      />
                ) : (
                  isPro
                    ? <DirectPro
                        licenseKey={licenseKey}
                        activating={activating}
                        onDeactivate={handleDeactivate}
                        maskKey={maskKey}
                        errorMsg={errorMsg}
                      />
                    : <DirectUpsell
                        localizedPrice={localizedPrice}
                        inputKey={inputKey}
                        onKeyChange={setInputKey}
                        activating={activating}
                        onActivate={handleActivate}
                        purchasePro={purchasePro}
                        errorMsg={errorMsg}
                      />
                )}
              </div>
            )}

            {/* ── UPDATES TAB ── */}
            {activeTab === "updates" && (
              <div className={s.tabContent}>
                <div className={s.versionRow}>
                  <span className={s.versionLabel}>{t("settings_current_version")}</span>
                  <span className={s.versionValue}>
                    {import.meta.env.VITE_APP_VERSION || "0.0.0"}
                    {(import.meta.env.VITE_APP_VERSION || "0.0.0").toLowerCase().includes("beta") && (
                      <span className={s.betaPill}>BETA</span>
                    )}
                  </span>
                </div>

                <div className={s.section}>
                  <h3 className={s.sectionTitle}>{t("settings_updates_title")}</h3>

                  <div className={s.toggleRow}>
                    <div>
                      <div className={s.toggleLabel}>{t("settings_auto_update")}</div>
                      <div className={s.toggleDesc}>{t("settings_auto_update_desc")}</div>
                    </div>
                    <button
                      role="switch"
                      aria-checked={autoUpdate}
                      className={`${s.toggle} ${autoUpdate ? s.toggleOn : ""}`}
                      onClick={handleAutoUpdateToggle}
                      aria-label={t("settings_auto_update")}
                    >
                      <span className={s.toggleThumb} />
                    </button>
                  </div>

                  <div className={s.toggleRow}>
                    <div>
                      <div className={s.toggleLabel}>{t("settings_include_beta")}</div>
                      <div className={s.toggleDesc}>{t("settings_include_beta_desc")}</div>
                    </div>
                    <button
                      role="switch"
                      aria-checked={includeBeta}
                      className={`${s.toggle} ${includeBeta ? s.toggleOn : ""}`}
                      onClick={handleIncludeBetaToggle}
                      aria-label={t("settings_include_beta")}
                    >
                      <span className={s.toggleThumb} />
                    </button>
                  </div>

                  <button
                    className={s.secondaryBtn}
                    onClick={handleCheckForUpdates}
                    disabled={checkingUpdate}
                  >
                    <RefreshCw size={13} className={checkingUpdate ? s.spinning : ""} aria-hidden="true" />
                    <span className={s.btnTextContainer}>
                      <span className={`${s.btnText} ${checkingUpdate ? s.hiddenText : ""}`}>
                        {t("settings_check_update")}
                      </span>
                      <span className={`${s.btnText} ${!checkingUpdate ? s.hiddenText : ""}`}>
                        {t("settings_checking_update")}
                      </span>
                    </span>
                  </button>

                  {updateStatus === "up-to-date" && (
                    <p className={s.successNote}>
                      <CheckCircle size={13} color="#22c55e" aria-hidden="true" />
                      {t("settings_up_to_date")}
                    </p>
                  )}
                </div>

                {!isSandboxed && (
                  <div className={s.section}>
                    <h3 className={s.sectionTitle}>{t("settings_download_title")}</h3>
                    <p className={s.sectionDesc}>{t("settings_download_desc")}</p>
                    <button
                      className={s.secondaryBtn}
                      onClick={() => invoke("open_url", { url: getWebsiteUrl("/changelog") })}
                    >
                      <FileText size={13} aria-hidden="true" />
                      {t("settings_view_releases")}
                    </button>
                  </div>
                )}

                {updateStatus === "error" && (
                  <ErrorMessage message={t("settings_update_error")} />
                )}
              </div>
            )}

          </div>{/* /pane */}
        </div>{/* /body */}
      </div>{/* /card */}
    </div>
  );
}
