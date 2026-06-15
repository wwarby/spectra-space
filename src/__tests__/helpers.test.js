import { describe, it, expect } from "vitest";
import { formatBytes, removePathAndRecalculate, prepareTree, isBlockedPath, shouldShowSternWarning } from "../utils";

describe("formatBytes", () => {
  it("formats 0 bytes correctly", () => {
    expect(formatBytes(0)).toBe("0 B");
  });

  it("formats standard byte sizes correctly", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(1000)).toBe("1 KB");
    expect(formatBytes(1500)).toBe("1.5 KB");
    expect(formatBytes(1000000)).toBe("1 MB");
    expect(formatBytes(1000000000)).toBe("1 GB");
    expect(formatBytes(1000000000000)).toBe("1 TB");
  });

  it("handles negative and invalid values safely", () => {
    expect(formatBytes(-500)).toBe("0 B");
    expect(formatBytes(NaN)).toBe("0 B");
    expect(formatBytes(null)).toBe("0 B");
    expect(formatBytes(undefined)).toBe("0 B");
  });

  it("supports and safely bounds extremely large (Petabytes) sizes", () => {
    expect(formatBytes(1000000000000000)).toBe("1 PB");
    expect(formatBytes(1000000000000000000)).toBe("1,000 PB");
  });

  it("formats localized byte sizes correctly", () => {
    // German uses comma as decimal separator
    expect(formatBytes(1500, "de")).toBe("1,5 KB");
    // English uses period as decimal separator
    expect(formatBytes(1500, "en")).toBe("1.5 KB");
  });
});

describe("removePathAndRecalculate", () => {
  it("removes a target node and updates parent sizes", () => {
    const tree = {
      name: "root",
      path: "/root",
      is_dir: true,
      size: 100,
      children: [
        { name: "file1", path: "/root/file1", is_dir: false, size: 40 },
        { name: "file2", path: "/root/file2", is_dir: false, size: 60 }
      ]
    };

    const result = removePathAndRecalculate(tree, "/root/file1");
    expect(result.size).toBe(60);
    expect(result.children.length).toBe(1);
    expect(result.children[0].name).toBe("file2");
  });

  it("returns null if the target path is the root itself", () => {
    const tree = { name: "root", path: "/root", is_dir: true, size: 100 };
    expect(removePathAndRecalculate(tree, "/root")).toBeNull();
  });
});

describe("prepareTree", () => {
  it("correctly sums sizes and sorts children descending", () => {
    const tree = {
      name: "root",
      path: "/root",
      is_dir: true,
      size: 0,
      children: [
        { name: "file1", path: "/root/file1", is_dir: false, size: 20 },
        { name: "file2", path: "/root/file2", is_dir: false, size: 50 },
        {
          name: "subdir",
          path: "/root/subdir",
          is_dir: true,
          size: 0,
          children: [
            { name: "subfile", path: "/root/subdir/subfile", is_dir: false, size: 30 }
          ]
        }
      ]
    };

    const result = prepareTree(tree);
    expect(result.size).toBe(100);
    expect(result.children[0].name).toBe("file2"); // size 50 (largest)
    expect(result.children[1].name).toBe("subdir"); // size 30
    expect(result.children[2].name).toBe("file1"); // size 20 (smallest)
  });
});

describe("isBlockedPath", () => {
  const homePath = "/Users/wwarby";

  it("blocks top-level system paths case-insensitively", () => {
    expect(isBlockedPath("/System", homePath)).toBe(true);
    expect(isBlockedPath("/system/", homePath)).toBe(true);
    expect(isBlockedPath("/Users", homePath)).toBe(true);
    expect(isBlockedPath("/Applications", homePath)).toBe(true);
    expect(isBlockedPath("/Library", homePath)).toBe(true);
    expect(isBlockedPath("/private", homePath)).toBe(true);
    expect(isBlockedPath("/usr", homePath)).toBe(true);
    expect(isBlockedPath("/opt", homePath)).toBe(true);
    expect(isBlockedPath("/bin", homePath)).toBe(true);
    expect(isBlockedPath("/sbin", homePath)).toBe(true);
    expect(isBlockedPath("/Volumes", homePath)).toBe(true);
  });

  it("blocks specific system paths", () => {
    expect(isBlockedPath("/System/Library", homePath)).toBe(true);
    expect(isBlockedPath("/system/library/", homePath)).toBe(true);
    expect(isBlockedPath("/Users/Shared", homePath)).toBe(true);
  });

  it("blocks user's own home directory path", () => {
    expect(isBlockedPath("/Users/wwarby", homePath)).toBe(true);
    expect(isBlockedPath("/users/wwarby/", homePath)).toBe(true);
  });

  it("blocks virtual other/small files node", () => {
    expect(isBlockedPath("/Users/wwarby/[Other]", homePath)).toBe(true);
    expect(isBlockedPath("/users/wwarby/documents/[other]/", homePath)).toBe(true);
  });

  it("allows safe paths", () => {
    expect(isBlockedPath("/System/Library/Fonts", homePath)).toBe(false);
    expect(isBlockedPath("/Users/wwarby/Documents", homePath)).toBe(false);
    expect(isBlockedPath("/Users/otheruser", homePath)).toBe(false);
    expect(isBlockedPath("/some/random/path", homePath)).toBe(false);
  });
});

describe("shouldShowSternWarning", () => {
  const homePath = "/Users/wwarby";

  it("triggers warning for paths inside system parents", () => {
    expect(shouldShowSternWarning("/System/Library/Fonts", homePath)).toBe(true);
    expect(shouldShowSternWarning("/library/Preferences/somefile.plist", homePath)).toBe(true);
    expect(shouldShowSternWarning("/usr/local/bin/node", homePath)).toBe(true);
    expect(shouldShowSternWarning("/opt/homebrew", homePath)).toBe(true);
    expect(shouldShowSternWarning("/bin/bash", homePath)).toBe(true);
    expect(shouldShowSternWarning("/sbin/ping", homePath)).toBe(true);
  });

  it("triggers warning for user library directory or its subpaths", () => {
    expect(shouldShowSternWarning("/Users/wwarby/Library", homePath)).toBe(true);
    expect(shouldShowSternWarning("/users/wwarby/library/", homePath)).toBe(true);
    expect(shouldShowSternWarning("/Users/wwarby/Library/Caches/com.apple.Safari", homePath)).toBe(true);
  });

  it("does not trigger warning for other user folders or safe paths", () => {
    expect(shouldShowSternWarning("/Users/wwarby/Documents", homePath)).toBe(false);
    expect(shouldShowSternWarning("/Users/wwarby/Downloads", homePath)).toBe(false);
    expect(shouldShowSternWarning("/Users/otheruser/Library", homePath)).toBe(false);
    expect(shouldShowSternWarning("/some/random/path", homePath)).toBe(false);
  });
});
