import React, { useEffect } from "react";
import AppStateProvider from "./providers/AppStateProvider";
import ModalProvider from "./providers/ModalProvider";
import useAppStateContext from "./providers/useAppStateContext";
import useModal from "./providers/useModal";
import useDemoData from "./hooks/useDemoData";
import useMenuListeners from "./hooks/useMenuListeners";
import useKeyboardShortcuts from "./hooks/useKeyboardShortcuts";
import App from "./App";

/**
 * Inner shell that has access to all contexts and wires up
 * side-effect hooks (menu listeners, keyboard shortcuts).
 */
function AppInner() {
  const appState = useAppStateContext();
  const modal = useModal();
  const { demoData } = appState;

  useMenuListeners({ appState, modal, demoData });
  useKeyboardShortcuts({ appState });

  // Wire the modal ref into AppStateProvider (resolves circular dependency)
  useEffect(() => {
    if (appState._setModalRef) {
      appState._setModalRef(modal);
    }
  }, [modal, appState]);

  return <App />;
}

/** Provider stack (outermost to innermost): AppState, Modal, App. */
export default function AppShell() {
  const demoData = useDemoData();

  return (
    <AppStateProvider demoData={demoData}>
      <ModalBridge />
    </AppStateProvider>
  );
}

/** Reads AppState context and passes it to ModalProvider. */
function ModalBridge() {
  const appState = useAppStateContext();

  return (
    <ModalProvider appState={appState}>
      <AppInner />
    </ModalProvider>
  );
}
