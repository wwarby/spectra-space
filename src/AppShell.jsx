import React, { useEffect } from "react";
import AppStateProvider from "./providers/AppStateProvider";
import ModalProvider from "./providers/ModalProvider";
import useAppStateContext from "./providers/useAppStateContext";
import useModal from "./providers/useModal";
import useDemoData from "./hooks/useDemoData";
import useMenuListeners from "./hooks/useMenuListeners";
import useKeyboardShortcuts from "./hooks/useKeyboardShortcuts";
import App from "./App";
import { canUpdate, checkForUpdates } from "./updater";

/** How long after launch to look for an update, so it doesn't compete with startup. */
const UPDATE_CHECK_DELAY_MS = 5000;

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

  // Installs any new release in the background, then offers a restart
  useEffect(() => {
    if (!canUpdate()) return;
    const timer = setTimeout(async () => {
      if (await checkForUpdates({ install: true }) === "ready") {
        modal.open("update");
      }
    }, UPDATE_CHECK_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
