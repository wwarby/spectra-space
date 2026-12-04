import React from "react";
import { Trash2 } from "lucide-react";
import Modal from "../../atoms/Modal/Modal";
import styles from "../../atoms/Modal/Modal.module.css";
import { t } from "../../../i18n";

/** Asks before moving items to the Trash. */
export default function ConfirmTrashModal({ isOpen, onClose, checkedItems, onConfirm }) {
  const handle = {
    confirm: () => {
      if (onConfirm) onConfirm();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className={styles.header}>
        <div className={styles.logoBox} style={{ background: "rgba(239, 68, 68, 0.1)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Trash2 size={36} color="#ef4444" aria-hidden="true" />
        </div>
        <h2 className={styles.title}>{t("confirm_trash_title")}</h2>
      </div>
      <div className={styles.body}>
        <p>
          {checkedItems.length === 1
            ? t("confirm_trash_single", { name: checkedItems[0].name })
            : t("confirm_trash_multiple", { count: checkedItems.length })}
        </p>
      </div>
      <div className={styles.actionRow}>
        <button className={styles.cancelBtn} onClick={onClose}>
          {t("cancel")}
        </button>
        <button className={styles.confirmBtn} onClick={handle.confirm}>
          {t("confirm")}
        </button>
      </div>
    </Modal>
  );
}
