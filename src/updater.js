import { check } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";

/**
 * Checks GitHub for a newer release and installs it.
 * The state lives here, outside React, so the background check at launch and the
 * Check for Updates dialog share it.
 */

let state = { status: "idle", version: null };
let pending = null;
const listeners = new Set();

function set(next) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export function getUpdateState() {
  return state;
}

export function subscribeToUpdates(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** True in the built app, where the updater can run. */
export function canUpdate() {
  return import.meta.env.PROD && typeof window !== "undefined" && Boolean(window.__TAURI_INTERNALS__);
}

/**
 * Looks for an update. With `install`, downloads and installs it straight away.
 * Resolves to the final status: current, available, ready or error.
 */
export async function checkForUpdates({ install = false } = {}) {
  if (state.status === "checking" || state.status === "downloading" || state.status === "ready") {
    return state.status;
  }
  set({ status: "checking" });
  try {
    pending = await check();
    if (!pending) {
      set({ status: "current", version: null });
      return state.status;
    }
    set({ status: "available", version: pending.version });
    return install ? await installUpdate() : state.status;
  } catch (err) {
    console.error("Update check failed:", err);
    set({ status: "error" });
    return state.status;
  }
}

/** Downloads and installs the update found by the last check. The new version runs after a restart. */
export async function installUpdate() {
  if (!pending) return state.status;
  set({ status: "downloading" });
  try {
    await pending.downloadAndInstall();
    set({ status: "ready" });
  } catch (err) {
    console.error("Update install failed:", err);
    set({ status: "error" });
  }
  return state.status;
}

export function restartApp() {
  return relaunch();
}

/** Forgets a finished check so the dialog can start again. Keeps an installed update. */
export function resetUpdateState() {
  if (state.status === "current" || state.status === "error") {
    set({ status: "idle" });
  }
}
