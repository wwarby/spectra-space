import React, { useState, useEffect } from "react";

import AboutModal from "../components/organisms/modals/AboutModal";
import ConfirmTrashModal from "../components/organisms/modals/ConfirmTrashModal";
import BlockedModal from "../components/organisms/modals/BlockedModal";
import SternWarningModal from "../components/organisms/modals/SternWarningModal";
import SandboxModal from "../components/organisms/modals/SandboxModal";
import UpgradeModal from "../components/organisms/modals/UpgradeModal";
import UpgradeSuccessModal from "../components/organisms/modals/UpgradeSuccessModal";
import SettingsModal from "../components/organisms/modals/SettingsModal";
import UpdateModal from "../components/organisms/modals/UpdateModal";
import { ModalContext } from "./ModalContext";
import { listen } from "../utils";

/**
 * Centralises all modal open/close states.
 * Renders the modal components internally so no consumer needs to know about them.
 *
 * Requires AppStateProvider and ProStatusProvider to be ancestor providers — the
 * modal components read their own data from those contexts via hooks.
 */
export default function ModalProvider({ children, appState, proStatus }) {
  const [modalStack, setModalStack] = useState([]);

  function open(name) {
    setModalStack(prev => {
      const next = prev.filter(x => x !== name);
      return [...next, name];
    });
    if (name === "upgrade" && appState && appState.trackUpgradeInterest) {
      appState.trackUpgradeInterest();
    }
  }

  function close(name) {
    setModalStack(prev => prev.filter(x => x !== name));
  }

  function isOpen(name) {
    return modalStack.includes(name);
  }

  function getZIndex(name) {
    const idx = modalStack.indexOf(name);
    return idx === -1 ? 9999 : 9999 + idx;
  }

  const value = { open, close, isOpen };

  useEffect(() => {
    let active = true;
    let unlistenSuccess;

    async function setup() {
      const uSuccess = await listen("pro-purchased-success", () => {
        if (!active) return;
        close("upgrade");
        open("upgradeSuccess");
      });
      if (!active) {
        uSuccess();
      } else {
        unlistenSuccess = uSuccess;
      }
    }

    setup();

    return () => {
      active = false;
      if (unlistenSuccess) unlistenSuccess();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <ModalContext value={value}>
      {children}

      <div style={{ position: "relative", zIndex: getZIndex("about") }}>
        <AboutModal
          isOpen={isOpen("about")}
          onClose={() => close("about")}
        />
      </div>

      {appState && (
        <>
          <div style={{ position: "relative", zIndex: getZIndex("trash") }}>
            <ConfirmTrashModal
              isOpen={isOpen("trash")}
              onClose={() => close("trash")}
              checkedItems={appState.checkedItems}
              onConfirm={appState.handle.confirmTrash}
            />
          </div>

          <div style={{ position: "relative", zIndex: getZIndex("blocked") }}>
            <BlockedModal
              isOpen={isOpen("blocked")}
              onClose={() => close("blocked")}
            />
          </div>

          <div style={{ position: "relative", zIndex: getZIndex("sternWarning") }}>
            <SternWarningModal
              isOpen={isOpen("sternWarning")}
              onClose={() => close("sternWarning")}
              skipSternWarning={appState.skipSternWarning}
              onSkipChange={appState.handle.handleSkipSternWarningChange}
              onConfirm={appState.handle.executeActualTrash}
            />
          </div>

          <div style={{ position: "relative", zIndex: getZIndex("sandbox") }}>
            <SandboxModal
              isOpen={isOpen("sandbox")}
              onClose={() => close("sandbox")}
              onConfirm={() => {
                close("sandbox");
                appState.handle.selectDirectory();
              }}
            />
          </div>
        </>
      )}

      {proStatus && (
        <>
          <div style={{ position: "relative", zIndex: getZIndex("upgrade") }}>
            <UpgradeModal
              isOpen={isOpen("upgrade")}
              onClose={() => close("upgrade")}
            />
          </div>

          <div style={{ position: "relative", zIndex: getZIndex("upgradeSuccess") }}>
            <UpgradeSuccessModal
              isOpen={isOpen("upgradeSuccess")}
              onClose={() => close("upgradeSuccess")}
            />
          </div>

          <div style={{ position: "relative", zIndex: getZIndex("settings") }}>
            <SettingsModal
              isOpen={isOpen("settings")}
              onClose={() => close("settings")}
            />
          </div>

          <div style={{ position: "relative", zIndex: getZIndex("update") }}>
            <UpdateModal
              isOpen={isOpen("update")}
              onClose={() => close("update")}
              updateInfo={appState.updateInfo}
            />
          </div>
        </>
      )}
    </ModalContext>
  );
}
