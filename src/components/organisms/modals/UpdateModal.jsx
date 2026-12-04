import React, { useSyncExternalStore } from "react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";
import logoSquare from "../../../assets/logo_square.jpg";
import { getUpdateState, subscribeToUpdates, installUpdate, restartApp } from "../../../updater";

/** Shows the progress of an update check, and offers to install or restart. */
export default function UpdateModal({ isOpen, onClose }) {
  const { status, version } = useSyncExternalStore(subscribeToUpdates, getUpdateState);
  const current = import.meta.env.VITE_APP_VERSION || "0.0.0";

  const messages = {
    idle: t("update_checking"),
    checking: t("update_checking"),
    current: t("update_current", { version: current }),
    available: t("update_available", { version }),
    downloading: t("update_downloading"),
    ready: t("update_ready", { version }),
    error: t("update_error"),
  };

  let actions;
  if (status === "available") {
    actions = (
      <div className={styles.actionRow}>
        <button className={styles.cancelBtn} onClick={onClose}>{t("update_later")}</button>
        <button className={styles.confirmBtn} onClick={installUpdate}>{t("update_install")}</button>
      </div>
    );
  } else if (status === "ready") {
    actions = (
      <div className={styles.actionRow}>
        <button className={styles.cancelBtn} onClick={onClose}>{t("update_later")}</button>
        <button className={styles.confirmBtn} onClick={restartApp}>{t("update_restart")}</button>
      </div>
    );
  } else if (status !== "downloading") {
    actions = (
      <button className={styles.closeBtn} onClick={onClose}>{t("close")}</button>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={status === "downloading" ? undefined : onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox}>
          <img src={logoSquare} className={styles.logo} alt={t("logo_alt")} />
        </div>
        <h2 className={styles.title}>{t("update_title")}</h2>
      </div>
      <div className={styles.body}>
        <p role="status">{messages[status]}</p>
      </div>
      {actions}
    </Modal>
  );
}
