import React, { useEffect } from "react";
import ProStatusProvider from "./providers/ProStatusProvider";
import AppStateProvider from "./providers/AppStateProvider";
import ModalProvider from "./providers/ModalProvider";
import useProStatus from "./providers/useProStatus";
import useAppStateContext from "./providers/useAppStateContext";
import useModal from "./providers/useModal";
import useTelemetry from "./hooks/useTelemetry";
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
  const proStatus = useProStatus();
  const modal = useModal();
  const demoData = useDemoData();

  useMenuListeners({ appState, proStatus, modal, demoData });
  useKeyboardShortcuts({ appState });

  // Wire the modal ref into AppStateProvider (resolves circular dependency)
  useEffect(() => {
    if (appState._setModalRef) {
      appState._setModalRef(modal);
    }
  }, [modal, appState]);

  return <App />;
}

/**
 * Provider-wired entry component.
 *
 * Provider stack (outermost → innermost):
 *   ProStatusProvider → Bridge → App
 *
 * The bridge components sit between providers so each can access the
 * contexts of providers above it in the tree.
 */
export default function AppShell() {
  return (
    <ProStatusProvider>
      <AppStateBridge />
    </ProStatusProvider>
  );
}

/**
 * Bridge between ProStatusProvider and AppStateProvider.
 * Reads ProStatus context and passes it as a prop to AppStateProvider.
 */
function AppStateBridge() {
  const proStatus = useProStatus();
  const demoData = useDemoData();
  const telemetry = useTelemetry(null);

  return (
    <AppStateProvider proStatus={proStatus} telemetry={telemetry} demoData={demoData}>
      <ModalBridge />
    </AppStateProvider>
  );
}

/**
 * Bridge between AppStateProvider and ModalProvider.
 * Reads AppState context and passes it to ModalProvider.
 */
function ModalBridge() {
  const appState = useAppStateContext();
  const proStatus = useProStatus();

  return (
    <ModalProvider appState={appState} proStatus={proStatus}>
      <AppInner />
    </ModalProvider>
  );
}
