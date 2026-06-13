import { describe, it, expect } from "vitest";
import { formatBytes, removePathAndRecalculate, prepareTree } from "../utils";

describe("formatBytes", () => {
  it("formats 0 bytes correctly", () => {
    expect(formatBytes(0)).toBe("0 B");
  });

  it("formats standard byte sizes correctly", () => {
    expect(formatBytes(500)).toBe("500 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1536)).toBe("1.5 KB");
    expect(formatBytes(1048576)).toBe("1 MB");
    expect(formatBytes(1073741824)).toBe("1 GB");
    expect(formatBytes(1099511627776)).toBe("1 TB");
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
