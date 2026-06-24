import { describe, it, expect } from "vitest";
import { FLAT_TYPE_COLORS, RICH_TYPE_COLORS, getNodeColor } from "./fileTypeColors";

const EXPECTED_TYPES = ["Audio", "Video", "Image", "Document", "Archive", "Code", "System", "Other"];

describe("FLAT_TYPE_COLORS", () => {
  it("contains all 8 expected file type keys", () => {
    for (const type of EXPECTED_TYPES) {
      expect(FLAT_TYPE_COLORS).toHaveProperty(type);
    }
  });

  it("each entry is a non-empty string (CSS color value)", () => {
    for (const type of EXPECTED_TYPES) {
      expect(typeof FLAT_TYPE_COLORS[type]).toBe("string");
      expect(FLAT_TYPE_COLORS[type].length).toBeGreaterThan(0);
    }
  });
});

describe("RICH_TYPE_COLORS", () => {
  it("contains all 8 expected file type keys", () => {
    for (const type of EXPECTED_TYPES) {
      expect(RICH_TYPE_COLORS).toHaveProperty(type);
    }
  });

  it("each entry has bg, border, and label properties", () => {
    for (const type of EXPECTED_TYPES) {
      const entry = RICH_TYPE_COLORS[type];
      expect(entry).toHaveProperty("bg");
      expect(entry).toHaveProperty("border");
      expect(entry).toHaveProperty("label");
      expect(typeof entry.bg).toBe("string");
      expect(typeof entry.border).toBe("string");
      expect(typeof entry.label).toBe("string");
    }
  });
});

describe("getNodeColor()", () => {
  it("returns FOLDER_COLOR object for directory nodes", () => {
    const dirNode = { is_dir: true, file_type: null };
    const color = getNodeColor(dirNode);

    // FOLDER_COLOR is not exported but we can verify shape and that it's consistent
    expect(color).toHaveProperty("bg");
    expect(color).toHaveProperty("border");
    expect(color).toHaveProperty("label");
    // Directory color uses indigo (contains '99 102 241' in its rgb values)
    expect(color.bg).toContain("99 102 241");
  });

  it("returns the correct RICH_TYPE_COLORS entry for each of the 8 known file types", () => {
    for (const type of EXPECTED_TYPES) {
      const fileNode = { is_dir: false, file_type: type };
      const color = getNodeColor(fileNode);
      expect(color).toBe(RICH_TYPE_COLORS[type]);
    }
  });

  it("falls back to RICH_TYPE_COLORS.Other for an unknown file_type", () => {
    const unknownNode = { is_dir: false, file_type: "UnknownExoticType" };
    const color = getNodeColor(unknownNode);
    expect(color).toBe(RICH_TYPE_COLORS.Other);
  });

  it("falls back to RICH_TYPE_COLORS.Other when file_type is null or undefined", () => {
    expect(getNodeColor({ is_dir: false, file_type: null })).toBe(RICH_TYPE_COLORS.Other);
    expect(getNodeColor({ is_dir: false, file_type: undefined })).toBe(RICH_TYPE_COLORS.Other);
  });

  it("directory node color differs from any file type color (uniform indigo vs type-specific colors)", () => {
    const dirColor = getNodeColor({ is_dir: true });
    const audioColor = getNodeColor({ is_dir: false, file_type: "Audio" });
    // Both are indigo-based but should not be the same object
    expect(dirColor).not.toBe(audioColor);
  });
});
