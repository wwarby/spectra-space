import { describe, it, expect, vi, beforeEach } from "vitest";

const check = vi.fn();
vi.mock("@tauri-apps/plugin-updater", () => ({ check: (...args) => check(...args) }));
vi.mock("@tauri-apps/plugin-process", () => ({ relaunch: vi.fn() }));

async function loadUpdater() {
  vi.resetModules();
  return import("./updater");
}

describe("updater", () => {
  beforeEach(() => {
    check.mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("reports the app is current when there is no update", async () => {
    check.mockResolvedValue(null);
    const updater = await loadUpdater();
    expect(await updater.checkForUpdates()).toBe("current");
    updater.resetUpdateState();
    expect(updater.getUpdateState().status).toBe("idle");
  });

  it("offers an update without installing it unless asked", async () => {
    const downloadAndInstall = vi.fn().mockResolvedValue();
    check.mockResolvedValue({ version: "2099.1.1", downloadAndInstall });
    const updater = await loadUpdater();
    expect(await updater.checkForUpdates()).toBe("available");
    expect(updater.getUpdateState().version).toBe("2099.1.1");
    expect(downloadAndInstall).not.toHaveBeenCalled();
    expect(await updater.installUpdate()).toBe("ready");
  });

  it("installs straight away in the background and keeps the ready state", async () => {
    const downloadAndInstall = vi.fn().mockResolvedValue();
    check.mockResolvedValue({ version: "2099.1.1", downloadAndInstall });
    const updater = await loadUpdater();
    const listener = vi.fn();
    updater.subscribeToUpdates(listener);
    expect(await updater.checkForUpdates({ install: true })).toBe("ready");
    expect(listener).toHaveBeenCalled();
    updater.resetUpdateState();
    expect(await updater.checkForUpdates()).toBe("ready");
    expect(check).toHaveBeenCalledTimes(1);
  });

  it("reports an error when the check or install fails", async () => {
    check.mockRejectedValue(new Error("offline"));
    const updater = await loadUpdater();
    expect(await updater.checkForUpdates()).toBe("error");

    check.mockResolvedValue({ version: "2099.1.1", downloadAndInstall: vi.fn().mockRejectedValue(new Error("bad signature")) });
    updater.resetUpdateState();
    expect(await updater.checkForUpdates({ install: true })).toBe("error");
  });

  it("does not run outside the built app", async () => {
    const updater = await loadUpdater();
    expect(updater.canUpdate()).toBe(false);
  });
});
