import React, { useState, createContext } from "react";

import AboutModal from "../components/organisms/modals/AboutModal";
import ConfirmTrashModal from "../components/organisms/modals/ConfirmTrashModal";
import BlockedModal from "../components/organisms/modals/BlockedModal";
import SternWarningModal from "../components/organisms/modals/SternWarningModal";
import SandboxModal from "../components/organisms/modals/SandboxModal";
import UpgradeModal from "../components/organisms/modals/UpgradeModal";
import UpgradeSuccessModal from "../components/organisms/modals/UpgradeSuccessModal";
import PermissionDeniedModal from "../components/organisms/modals/PermissionDeniedModal";
import DeletionFailedModal from "../components/organisms/modals/DeletionFailedModal";

export const ModalContext = createContext(null);

/**
 * Centralises all modal open/close states.
 * Renders the modal components internally so no consumer needs to know about them.
 *
 * Requires AppStateProvider and ProStatusProvider to be ancestor providers — the
 * modal components read their own data from those contexts via hooks.
 */
export default function ModalProvider({ children, appState, proStatus }) {
  const [modals, setModals] = useState({
    about: false,
    trash: false,
    sandbox: false,
    upgrade: false,
    upgradeSuccess: false,
    blocked: false,
    sternWarning: false,
    permissionDenied: false,
    retryFailed: false
  });

  function open(name) {
    setModals(prev => ({ ...prev, [name]: true }));
    if (name === "upgrade" && appState && appState.trackUpgradeInterest) {
      appState.trackUpgradeInterest();
    }
  }

  function close(name) {
    setModals(prev => ({ ...prev, [name]: false }));
  }

  function isOpen(name) {
    return modals[name] || false;
  }

  const value = { open, close, isOpen };

  return (
    <ModalContext value={value}>
      {children}

      <AboutModal
        isOpen={modals.about}
        onClose={() => close("about")}
      />

      {appState && (
        <>
          <ConfirmTrashModal
            isOpen={modals.trash}
            onClose={() => close("trash")}
            checkedItems={appState.checkedItems}
            onConfirm={appState.handle.confirmTrash}
          />

          <BlockedModal
            isOpen={modals.blocked}
            onClose={() => close("blocked")}
          />

          <SternWarningModal
            isOpen={modals.sternWarning}
            onClose={() => close("sternWarning")}
            skipSternWarning={appState.skipSternWarning}
            onSkipChange={appState.handle.handleSkipSternWarningChange}
            onConfirm={appState.handle.executeActualTrash}
          />

          <SandboxModal
            isOpen={modals.sandbox}
            onClose={() => close("sandbox")}
            onConfirm={() => {
              close("sandbox");
              appState.handle.selectDirectory();
            }}
          />

          <PermissionDeniedModal
            isOpen={modals.permissionDenied}
            onClose={() => close("permissionDenied")}
            onConfirm={() => {
              close("permissionDenied");
              appState.handle.confirmPermissionRetry();
            }}
          />

          <DeletionFailedModal
            isOpen={modals.retryFailed}
            onClose={() => close("retryFailed")}
          />
        </>
      )}

      {proStatus && (
        <>
          <UpgradeModal
            isOpen={modals.upgrade}
            onClose={() => close("upgrade")}
            isRestoring={proStatus.isRestoring}
            onPurchase={proStatus.purchasePro}
            onRestore={proStatus.restorePurchases}
          />

          <UpgradeSuccessModal
            isOpen={modals.upgradeSuccess}
            onClose={() => close("upgradeSuccess")}
          />
        </>
      )}
    </ModalContext>
  );
}
