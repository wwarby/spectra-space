import React, { useState, useEffect } from "react";
import { Download, RefreshCw, AlertCircle, Info, X } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import s from "./UpdateModal.module.css";
import { t } from "../../../i18n";
import { getVersion } from "@tauri-apps/api/app";
import { invoke } from "../../../utils";
import * as Sentry from "@sentry/react";

export default function UpdateModal({ isOpen, onClose, updateInfo }) {
  const [currentVersion, setCurrentVersion] = useState("");
  const [status, setStatus] = useState("idle"); // idle, downloading, installing, error
  const [percent, setPercent] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (isOpen) {
      getVersion().then(setCurrentVersion).catch((err) => console.warn("Failed to get version:", err));
      setStatus("idle");
      setPercent(0);
      setErrorMessage("");
    }
  }, [isOpen]);

  if (!updateInfo) return null;

  const handleUpdate = async () => {
    setStatus("downloading");
    setPercent(0);
    
    try {
      let downloaded = 0;
      let contentLength = 0;

      await updateInfo.downloadAndInstall((event) => {
        switch (event.event) {
          case "Started":
            contentLength = event.data.contentLength || 0;
            break;
          case "Progress":
            downloaded += event.data.chunkLength;
            if (contentLength > 0) {
              const currentPercent = Math.min(
                Math.round((downloaded / contentLength) * 100),
                99
              );
              setPercent(currentPercent);
            }
            break;
          case "Finished":
            setStatus("installing");
            break;
          default:
            break;
        }
      });

      // Once Finished is processed, we wait briefly and relaunch
      setStatus("installing");
      setPercent(100);
      setTimeout(async () => {
        try {
          await invoke("relaunch_app");
        } catch (err) {
          console.error("Failed to relaunch app after update:", err);
          Sentry.captureException(err);
          setErrorMessage(t("update_modal_error"));
          setStatus("error");
        }
      }, 1000);

    } catch (err) {
      console.error("Update download & installation failed:", err);
      Sentry.captureException(err);
      setErrorMessage(t("update_modal_error"));
      setStatus("error");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={status === "idle" || status === "error" ? onClose : undefined}>
      <div className={s.wrapper}>
        {(status === "idle" || status === "error") && (
          <button className={s.closeBtn} onClick={onClose} aria-label={t("cancel")}>
            <X size={16} />
          </button>
        )}

        <div className={s.header}>
          <div className={s.iconBox}>
            {status === "error" ? (
              <AlertCircle size={32} color="#f43f5e" />
            ) : status === "idle" ? (
              <Download size={32} className={s.downloadIcon} />
            ) : (
              <RefreshCw size={32} className={s.spinningIcon} />
            )}
          </div>
          <h2 className={s.title}>{t("update_modal_title")}</h2>
          <p className={s.subtitle}>
            {status === "error" ? t("update_modal_error") : t("update_modal_desc")}
          </p>
        </div>

        <div className={s.content}>
          {status === "idle" && (
            <>
              <div className={s.versionBadge}>
                {t("update_modal_version")
                  .replace("{version}", updateInfo.version)
                  .replace("{current}", currentVersion)}
              </div>

              {updateInfo.body && (
                <div className={s.changelogBox}>
                  <div className={s.changelogHeader}>
                    <Info size={14} />
                    <span>{t("update_modal_notes")}</span>
                  </div>
                  <div className={s.changelogBody}>{updateInfo.body}</div>
                </div>
              )}
            </>
          )}

          {status === "downloading" && (
            <div className={s.progressWrapper}>
              <div className={s.progressLabel}>
                {t("update_modal_downloading").replace("{percent}", String(percent))}
              </div>
              <div className={s.progressBarTrack}>
                <div 
                  className={s.progressBarFill} 
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          )}

          {status === "installing" && (
            <div className={s.progressWrapper}>
              <div className={s.progressLabel}>{t("update_modal_installing")}</div>
              <div className={s.progressBarTrack}>
                <div className={s.progressBarFillIndeterminate} />
              </div>
            </div>
          )}

          {status === "error" && errorMessage && (
            <div className={s.errorBox}>{errorMessage}</div>
          )}
        </div>

        <div className={s.actions}>
          {status === "idle" && (
            <>
              <button className={s.laterBtn} onClick={onClose}>
                {t("update_modal_later")}
              </button>
              <button className={s.upgradeBtn} onClick={handleUpdate}>
                {t("update_modal_upgrade")}
              </button>
            </>
          )}

          {status === "error" && (
            <button className={s.laterBtn} style={{ width: "100%" }} onClick={onClose}>
              {t("cancel")}
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
