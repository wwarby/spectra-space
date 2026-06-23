import React, { useRef, useCallback } from "react";
import s from "./LicenseKeyInput.module.css";
import { t } from "../../../i18n";

// License key format: XXXXX-XXXXX-XXXXX-XXXXX-XXXXX
// 5 groups of 5 uppercase alphanumeric chars, separated by dashes.
const GROUP_SIZE = 5;
const NUM_GROUPS = 5;
const MAX_RAW = GROUP_SIZE * NUM_GROUPS; // 25 chars
const VALID_CHAR = /^[A-Z0-9]$/;

/** Strip everything except valid chars, uppercase, limit length */
function toRaw(str) {
  return str.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, MAX_RAW);
}

/** Format raw chars into XXXXX-XXXXX-XXXXX-XXXXX-XXXXX */
function formatKey(raw) {
  const chunks = [];
  for (let i = 0; i < raw.length; i += GROUP_SIZE) {
    chunks.push(raw.slice(i, i + GROUP_SIZE));
  }
  return chunks.join("-");
}

/**
 * Given a cursor position in the formatted string, return where it should
 * sit after reformatting. We count how many raw (non-dash) chars are before
 * the cursor, then reconstruct the position with inserted dashes.
 */
function mapCursor(formatted, cursorInFormatted, newFormatted) {
  // Count raw chars before old cursor
  const rawBefore = formatted.slice(0, cursorInFormatted).replace(/-/g, "").length;
  // Walk new formatted string counting raw chars
  let count = 0;
  for (let i = 0; i <= newFormatted.length; i++) {
    if (count === rawBefore) return i;
    if (newFormatted[i] !== "-") count++;
  }
  return newFormatted.length;
}

/**
 * LicenseKeyInput
 *
 * Props:
 *   value       – controlled formatted value (with dashes), e.g. "ABCDE-FGHIJ-…"
 *   onChange    – called with new formatted value (with dashes)
 *   disabled    – bool
 *   placeholder – string (defaults to mask)
 *   className   – extra CSS class for the input element
 *   id          – forwarded to <input>
 */
export default function LicenseKeyInput({
  value = "",
  onChange,
  disabled = false,
  placeholder = "XXXXX-XXXXX-XXXXX-XXXXX-XXXXX",
  className = "",
  id,
}) {
  const inputRef = useRef(null);

  const handleChange = useCallback((e) => {
    const el = e.target;
    const oldFormatted = el.value;
    const oldCursor = el.selectionStart;

    const raw = toRaw(oldFormatted);
    const newFormatted = formatKey(raw);

    // Compute new cursor position
    const newCursor = mapCursor(oldFormatted, oldCursor, newFormatted);

    // Propagate the formatted value up
    onChange?.(newFormatted);

    // Restore cursor after React re-renders
    requestAnimationFrame(() => {
      if (inputRef.current) {
        inputRef.current.setSelectionRange(newCursor, newCursor);
      }
    });
  }, [onChange]);

  const handleKeyDown = useCallback((e) => {
    // Cmd+A / Ctrl+A — handle explicitly so the native macOS menu accelerator
    // doesn't steal the event before the browser can select text in this input.
    if ((e.metaKey || e.ctrlKey) && e.key === "a") {
      e.preventDefault();
      e.target.select();
      return;
    }

    // Pass all other Ctrl/Cmd shortcuts through untouched (copy, cut, undo, …)
    if (e.ctrlKey || e.metaKey) return;

    const el = e.target;
    const cursor = el.selectionStart;
    const formatted = el.value;

    // When backspace lands on a dash, skip over it and delete the char before
    if (e.key === "Backspace" && cursor > 0 && formatted[cursor - 1] === "-") {
      e.preventDefault();
      const raw = toRaw(formatted);
      // The raw index of the char to delete is (number of non-dash chars before cursor) - 1
      const rawIdx = formatted.slice(0, cursor).replace(/-/g, "").length - 1;
      if (rawIdx < 0) return;
      const newRaw = raw.slice(0, rawIdx) + raw.slice(rawIdx + 1);
      const newFormatted = formatKey(newRaw);
      onChange?.(newFormatted);
      // Place cursor just before where the dash was
      requestAnimationFrame(() => {
        if (inputRef.current) {
          const pos = mapCursor(formatted, cursor - 1, newFormatted);
          inputRef.current.setSelectionRange(pos, pos);
        }
      });
      return;
    }

    // Block invalid characters (allow control keys, paste, etc.)
    if (e.key.length === 1 && !e.metaKey && !e.ctrlKey) {
      const upper = e.key.toUpperCase();
      if (!VALID_CHAR.test(upper)) {
        e.preventDefault();
      }
    }
  }, [onChange]);

  const handlePaste = useCallback((e) => {
    e.preventDefault();
    const el = e.target;
    const pasted = e.clipboardData.getData("text");
    const current = el.value;
    // Replace any selected range, then reformat
    const before = current.slice(0, el.selectionStart).replace(/-/g, "");
    const after  = current.slice(el.selectionEnd).replace(/-/g, "");
    const inserted = pasted.replace(/[^A-Z0-9]/gi, "").toUpperCase();
    const raw = (before + inserted + after).slice(0, MAX_RAW);
    onChange?.(formatKey(raw));
  }, [onChange]);

  return (
    <input
      ref={inputRef}
      id={id}
      type="text"
      className={`${s.input} ${className}`}
      value={value}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      disabled={disabled}
      placeholder={placeholder}
      spellCheck={false}
      autoCorrect="off"
      autoComplete="off"
      autoCapitalize="characters"
      maxLength={MAX_RAW + (NUM_GROUPS - 1)} // 29
      aria-label={t("aria_license_key")}
    />
  );
}
