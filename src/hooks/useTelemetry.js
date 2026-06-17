import { useEffect, useRef } from "react";
import { invoke } from "../utils";
import { getActiveLanguage } from "../i18n";

function useTelemetry(activeLanguage) {
  const telemetryInfoRef = useRef({
    os_version: "macOS Unknown",
    device: "Mac",
    screen_size: `${window.screen.width}x${window.screen.height}`,
    country: "US",
    language: activeLanguage || getActiveLanguage() || navigator.language || "en"
  });

  const scanStartTimeRef = useRef(0);
  const scanBlockedTimeRef = useRef(0);
  const deletedFilesCountRef = useRef(0);
  const deletedFoldersCountRef = useRef(0);
  const deletedBytesCountRef = useRef(0);
  const activeSessionRef = useRef(false);

  // Detect country, screen size, and fetch real system telemetry on mount
  useEffect(() => {
    let country = "US";
    try {
      const locale = navigator.language;
      if (locale && locale.includes("-")) {
        const parts = locale.split("-");
        const region = parts[parts.length - 1].toUpperCase();
        if (region.length === 2) country = region;
      }
    } catch {
      // Ignore navigator.language parsing errors
    }

    const screen_size = `${window.screen.width}x${window.screen.height}`;
    const language = activeLanguage || getActiveLanguage() || navigator.language || "en";

    telemetryInfoRef.current = {
      os_version: "macOS Unknown",
      device: "Mac",
      screen_size,
      country,
      language
    };

    invoke("get_system_telemetry")
      .then((info) => {
        const os_version = info.os_version || "macOS Unknown";
        const device = `${info.device_model} (${info.device_arch})`;
        telemetryInfoRef.current = {
          os_version,
          device,
          screen_size,
          country,
          language
        };

        import("@sentry/react").then((Sentry) => {
          Sentry.setTag("os_version", os_version);
          Sentry.setTag("device", device);
          Sentry.setTag("screen_size", screen_size);
          Sentry.setTag("country", country);
          Sentry.setTag("language", language);
        });
      })
      .catch((err) => {
        console.error("Failed to fetch system telemetry:", err);
        import("@sentry/react").then((Sentry) => {
          Sentry.setTag("os_version", "macOS Unknown");
          Sentry.setTag("device", "Mac");
          Sentry.setTag("screen_size", screen_size);
          Sentry.setTag("country", country);
          Sentry.setTag("language", language);
        });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync language changes to telemetry info and Sentry
  useEffect(() => {
    telemetryInfoRef.current.language = activeLanguage;
    import("@sentry/react").then((Sentry) => {
      Sentry.setTag("language", activeLanguage);
    });
  }, [activeLanguage]);

  function sendTelemetrySessionEvent(outcome, { isPro, scanType, triggerSource } = {}) {
    if (!activeSessionRef.current) return;
    activeSessionRef.current = false;

    const rawDuration = scanStartTimeRef.current > 0
      ? Math.round(performance.now() - scanStartTimeRef.current)
      : 0;
    const duration = Math.max(0, rawDuration - scanBlockedTimeRef.current);

    const payload = {
      outcome,
      scanType: scanType || "home",
      triggerSource: triggerSource || "button",
      durationMs: duration,
      deletedFiles: deletedFilesCountRef.current,
      deletedFolders: deletedFoldersCountRef.current,
      deletedBytes: deletedBytesCountRef.current,
      tier: isPro ? "pro" : "free"
    };

    import("@sentry/react").then((Sentry) => {
      const attributes = {
        tier: payload.tier,
        scan_outcome: payload.outcome,
        scan_type: payload.scanType,
        scan_trigger: payload.triggerSource,
        ...telemetryInfoRef.current
      };

      Sentry.metrics.count("scan_sessions_total", 1, { attributes });
      Sentry.metrics.distribution("scan_session_duration_ms", payload.durationMs, { attributes, unit: "millisecond" });
      Sentry.metrics.distribution("scan_session_deleted_files", payload.deletedFiles, { attributes, unit: "none" });
      Sentry.metrics.distribution("scan_session_deleted_folders", payload.deletedFolders, { attributes, unit: "none" });
      Sentry.metrics.distribution("scan_session_deleted_bytes", payload.deletedBytes, { attributes, unit: "byte" });
    });

    deletedFilesCountRef.current = 0;
    deletedFoldersCountRef.current = 0;
    deletedBytesCountRef.current = 0;
  }

  function trackDeletion(item) {
    let files = 0;
    let folders = 0;
    const count = (node) => {
      if (node.is_dir) {
        folders++;
        if (node.children) node.children.forEach(count);
      } else {
        files++;
      }
    };
    count(item);
    deletedFilesCountRef.current += files;
    deletedFoldersCountRef.current += folders;
    deletedBytesCountRef.current += item.size;
  }

  // Send app_closed telemetry on window close
  useEffect(() => {
    const handleBeforeUnload = () => {
      sendTelemetrySessionEvent("app_closed");
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, []);

  return {
    telemetryInfoRef,
    sendTelemetrySessionEvent,
    trackDeletion,
    scanStartTimeRef,
    scanBlockedTimeRef,
    activeSessionRef
  };
}

export default useTelemetry;
