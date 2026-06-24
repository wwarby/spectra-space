import React, { useState, useEffect, useRef } from "react";
import { t, getActiveLanguage } from "../i18n";
import { invoke, listen } from "../utils";
import { ProStatusContext } from "./ProStatusContext";

function ProStatusProvider({ children }) {
  const [isPro, setIsPro] = useState(
    () => import.meta.env.DEV && localStorage.getItem("spectra-space-pro") === "true"
  );
  const [isRestoring, setIsRestoring] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSandboxed, setIsSandboxed] = useState(true);
  const [localizedPrice, setLocalizedPrice] = useState("$9.99");
  const [licenseKey, setLicenseKey] = useState("");
  const [licenseStatus, setLicenseStatus] = useState(null);
  const [transactionId, setTransactionId] = useState("");

  const isProRef = useRef(isPro);

  const telemetryInfoRef = useRef({
    screen_size: `${window.screen.width}x${window.screen.height}`,
    language: getActiveLanguage() || navigator.language || "en"
  });

  const checkLicenseValid = (state) => {
    if (state.status !== "active") return false;
    if (!state.validated_at) return false;
    const now = Math.floor(Date.now() / 1000);
    const diff = now - state.validated_at;
    // 7 days = 604800 seconds
    return diff >= 0 && diff < 604800;
  };

  const revalidateLicenseDirect = () => {
    invoke("revalidate_license")
      .then((state) => {
        if (state) {
          setLicenseKey(state.key);
          setLicenseStatus(state.status);
          setIsPro(state.status === "active");
        }
      })
      .catch((err) => {
        console.error("Failed to revalidate license:", err);
      });
  };

  // Check sandboxed status and fetch appropriate product/license info
  useEffect(() => {
    invoke("check_app_sandboxed")
      .then((sandboxed) => {
        setIsSandboxed(sandboxed);
        if (sandboxed) {
          // Sandboxed build: fetch price from StoreKit
          invoke("fetch_pro_price").catch((err) => {
            console.error("Failed to fetch StoreKit price:", err);
          });
          // Retrieve app store purchase transaction ID if it exists
          invoke("get_appstore_purchase")
            .then((txId) => {
              if (txId) {
                setTransactionId(txId);
                setIsPro(true);
              }
            })
            .catch((err) => {
              console.error("Failed to fetch App Store purchase:", err);
            });
        } else {
          // Unsandboxed (direct) build: set hardcoded USD price, and check license status
          setLocalizedPrice("$9.99");
          invoke("get_license_status")
            .then((state) => {
              if (state) {
                setLicenseKey(state.key);
                setLicenseStatus(state.status);
                const isValid = checkLicenseValid(state);
                setIsPro(isValid);
                if (!isValid && state.status === "active") {
                  revalidateLicenseDirect();
                }
              } else {
                setIsPro(false);
              }
            })
            .catch((err) => {
              console.error("Failed to get license status:", err);
            });
        }
      })
      .catch((err) => {
        console.error("Failed to check sandbox status in Pro provider:", err);
      });
  }, []);

  // Keep isProRef in sync and update Tauri menu
  useEffect(() => {
    isProRef.current = isPro;
    if (import.meta.env.DEV) {
      localStorage.setItem("spectra-space-pro", isPro);
      // Seed a mock transaction ID in dev so the claim code flow is testable
      // without a real App Store purchase
      if (isPro && isSandboxed && !transactionId) {
        setTransactionId("MOCK-DEV-TXN-00001");
      }
    }
    invoke("update_pro_status", { isPro }).catch((err) => {
      console.error("Failed to update Pro status in Tauri menu:", err);
    });
  }, [isPro, isSandboxed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Listen for StoreKit price loaded event
  useEffect(() => {
    let active = true;
    let unlistenPrice;

    async function setup() {
      const uPrice = await listen("pro-price-loaded", (event) => {
        if (!active) return;
        const price = event.payload;
        if (price) {
          setLocalizedPrice(price);
        }
      });

      if (!active) {
        uPrice();
      } else {
        unlistenPrice = uPrice;
      }
    }

    setup();

    return () => {
      active = false;
      if (unlistenPrice) unlistenPrice();
    };
  }, []);

  // Listen for StoreKit purchase/restore events from Tauri backend
  useEffect(() => {
    let active = true;
    let unlistenSuccess;
    let unlistenFailed;
    let unlistenRestoreFinished;

    async function setup() {
      const uSuccess = await listen("pro-purchased-success", (event) => {
        if (!active) return;
        setIsPro(true);
        setIsRestoring(false);
        if (event.payload) {
          setTransactionId(event.payload);
        }

        import("@sentry/react").then((Sentry) => {
          if (active) {
            Sentry.metrics.count("pro_purchase_completed", 1, {
              attributes: {
                ...telemetryInfoRef.current
              }
            });
          }
        });
      });

      const uFailed = await listen("pro-purchased-failed", (event) => {
        if (!active) return;
        const msg = event.payload || t("err_purchase_cancelled");
        setErrorMsg(msg);
        setIsRestoring(false);
      });

      const uRestoreFinished = await listen("pro-restore-finished", (_event) => {
        if (!active) return;
        setIsRestoring(false);
        setIsPro((currentPro) => {
          if (!currentPro) {
            setErrorMsg(t("err_no_purchases"));
          }
          return currentPro;
        });
      });

      if (!active) {
        uSuccess();
        uFailed();
        uRestoreFinished();
      } else {
        unlistenSuccess = uSuccess;
        unlistenFailed = uFailed;
        unlistenRestoreFinished = uRestoreFinished;
      }
    }

    setup();

    return () => {
      active = false;
      if (unlistenSuccess) unlistenSuccess();
      if (unlistenFailed) unlistenFailed();
      if (unlistenRestoreFinished) unlistenRestoreFinished();
    };
  }, []);

  const handle = {
    purchasePro() {
      setErrorMsg("");
      import("@sentry/react").then((Sentry) => {
        Sentry.metrics.count("pro_subscribe_clicked", 1, {
          attributes: {
            ...telemetryInfoRef.current
          }
        });
      });

      if (isSandboxed) {
        invoke("purchase_pro_appstore").catch((err) => {
          setErrorMsg(t("err_purchase_failed", { error: err }));
        });
      } else {
        invoke("open_url", { url: "https://store.spectraspace.app" }).catch((err) => {
          setErrorMsg("Failed to open checkout page");
          console.error(err);
        });
      }
    },

    restorePurchases() {
      if (!isSandboxed) return;
      setErrorMsg("");
      setIsRestoring(true);
      invoke("restore_purchases_appstore").catch((err) => {
        setErrorMsg(t("err_restore_failed", { error: err }));
        setIsRestoring(false);
      });
    },

    async enterLicenseKey(key) {
      setErrorMsg("");
      try {
        const state = await invoke("enter_license_key", { key });
        setLicenseKey(state.key);
        setLicenseStatus(state.status);
        if (state.status === "active") {
          setIsPro(true);
          return true;
        } else {
          setIsPro(false);
          // status is returned, map it to error key
          if (state.status === "disabled") {
            setErrorMsg(t("license_disabled"));
          } else {
            setErrorMsg(t("license_invalid"));
          }
          return false;
        }
      } catch (err) {
        console.error("Failed to enter license key:", err);
        setErrorMsg(t("license_invalid"));
        return false;
      }
    },

    async removeLicenseKey() {
      setErrorMsg("");
      try {
        await invoke("remove_license_key");
        setLicenseKey("");
        setLicenseStatus(null);
        setIsPro(false);
      } catch (err) {
        console.error("Failed to remove license key:", err);
        setErrorMsg(err.toString());
      }
    }
  };

  const value = {
    isPro,
    isProRef,
    isRestoring,
    errorMsg,
    setErrorMsg,
    purchasePro: handle.purchasePro,
    restorePurchases: handle.restorePurchases,
    setIsPro,
    isSandboxed,
    localizedPrice,
    licenseKey,
    licenseStatus,
    enterLicenseKey: handle.enterLicenseKey,
    removeLicenseKey: handle.removeLicenseKey,
    revalidateLicense: revalidateLicenseDirect,
    transactionId
  };

  return (
    <ProStatusContext value={value}>
      {children}
    </ProStatusContext>
  );
}

export default ProStatusProvider;
