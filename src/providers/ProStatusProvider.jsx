import React, { useState, useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import { t, getActiveLanguage } from "../i18n";
import { invoke } from "../utils";
import { ProStatusContext } from "./ProStatusContext";

function ProStatusProvider({ children }) {
  const [isPro, setIsPro] = useState(
    () => localStorage.getItem("spectra-space-pro") === "true"
  );
  const [isRestoring, setIsRestoring] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const isProRef = useRef(isPro);

  const telemetryInfoRef = useRef({
    screen_size: `${window.screen.width}x${window.screen.height}`,
    language: getActiveLanguage() || navigator.language || "en"
  });

  // Force Pro if running outside of the macOS App Store sandbox
  useEffect(() => {
    invoke("check_app_sandboxed")
      .then((sandboxed) => {
        if (!sandboxed) {
          setIsPro(true);
        }
      })
      .catch((err) => {
        console.error("Failed to check sandbox status in Pro provider:", err);
      });
  }, []);

  // Keep isProRef in sync and persist to localStorage + Tauri backend
  useEffect(() => {
    isProRef.current = isPro;
    localStorage.setItem("spectra-space-pro", isPro);
    invoke("update_pro_status", { isPro }).catch(err => {
      console.error("Failed to update Pro status in Tauri menu:", err);
    });
  }, [isPro]);

  // Listen for StoreKit events from Tauri backend
  useEffect(() => {
    let active = true;
    let unlistenSuccess;
    let unlistenFailed;
    let unlistenRestoreFinished;

    async function setup() {
      const uSuccess = await listen("pro-purchased-success", (_event) => {
        if (!active) return;
        setIsPro(true);
        setIsRestoring(false);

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
      invoke("purchase_pro_appstore").catch((err) => {
        setErrorMsg(t("err_purchase_failed", { error: err }));
      });
    },

    restorePurchases() {
      setErrorMsg("");
      setIsRestoring(true);
      invoke("restore_purchases_appstore").catch((err) => {
        setErrorMsg(t("err_restore_failed", { error: err }));
        setIsRestoring(false);
      });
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
    setIsPro
  };

  return (
    <ProStatusContext value={value}>
      {children}
    </ProStatusContext>
  );
}

export default ProStatusProvider;
