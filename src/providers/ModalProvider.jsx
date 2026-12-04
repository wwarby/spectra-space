import React, { useState } from "react";

import AboutModal from "../components/organisms/modals/AboutModal";
import ConfirmTrashModal from "../components/organisms/modals/ConfirmTrashModal";
import BlockedModal from "../components/organisms/modals/BlockedModal";
import SternWarningModal from "../components/organisms/modals/SternWarningModal";
import UpdateModal from "../components/organisms/modals/UpdateModal";
import { resetUpdateState } from "../updater";
import { ModalContext } from "./ModalContext";

/**
 * Centralises all modal open/close states.
 * Renders the modal components internally so no consumer needs to know about them.
 *
 * Requires AppStateProvider to be an ancestor provider.
 */
export default function ModalProvider({ children, appState }) {
  const [modalStack, setModalStack] = useState([]);

  function open(name) {
    setModalStack(prev => {
      const next = prev.filter(x => x !== name);
      return [...next, name];
    });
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

  return (
    <ModalContext value={value}>
      {children}

      <div style={{ position: "relative", zIndex: getZIndex("about") }}>
        <AboutModal
          isOpen={isOpen("about")}
          onClose={() => close("about")}
        />
      </div>

      <div style={{ position: "relative", zIndex: getZIndex("update") }}>
        <UpdateModal
          isOpen={isOpen("update")}
          onClose={() => {
            close("update");
            resetUpdateState();
          }}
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
        </>
      )}
    </ModalContext>
  );
}
