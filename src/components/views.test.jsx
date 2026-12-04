// The four result views, against a small tree
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, waitFor, act } from "@testing-library/react";
import { AppStateContext } from "../providers/AppStateContext";
import ColumnView from "./organisms/ColumnView/ColumnView";
import ListView from "./organisms/ListView/ListView";
import TreemapView from "./organisms/TreemapView/TreemapView";
import SunburstView from "./organisms/SunburstView/SunburstView";

const file = (name, size, parent = "/root", file_type = "Document") => ({
  name, path: `${parent}/${name}`, is_dir: false, size, file_type, children: null, created: 1, modified: 1
});
let tree, on, invoked;

beforeEach(() => {
  tree = {
    name: "root", path: "/root", is_dir: true, size: 1000, file_type: "Folder", children: [
      {
        name: "Photos", path: "/root/Photos", is_dir: true, size: 600, file_type: "Folder", dir_count: 1, file_count: 2,
        created: 1700000000000, modified: 1700000000000,
        children: [file("cat.png", 400, "/root/Photos", "Image"), file("dog.png", 200, "/root/Photos", "Image")]
      },
      file("big.zip", 300, "/root", "Archive"),
      file("small.txt", 100)
    ]
  };
  on = Object.fromEntries(["onSelect", "onCheckedChange", "onNavigateToDepth", "onTriggerTrash"].map(k => [k, vi.fn()]));
  invoked = [];
  window.__mockInvokes = new Proxy({}, { get: (_, cmd) => async (args) => { invoked.push([cmd, args]); return "Kind"; } });
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  Element.prototype.scrollTo = vi.fn();
  Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn(async () => {}) }, configurable: true });
});
afterEach(() => { cleanup(); delete window.__mockInvokes; vi.useRealTimers(); });

function show(View, props = {}) {
  const all = { currentNode: tree, path: [tree], navigationPath: [tree], checkedItems: [tree], loadTrigger: 0, ...on, ...props };
  const wrap = (p) => <AppStateContext value={{ checkedItems: p.checkedItems }}><View {...p} /></AppStateContext>;
  const result = render(wrap(all));
  return { ...result, update: (more) => result.rerender(wrap({ ...all, ...more })) };
}
const ran = (cmd) => invoked.filter(([c]) => c === cmd).map(([, args]) => args);

describe.each([["column", ColumnView], ["list", ListView]])("%s view", (name, View) => {
  it("lists every item with its size", () => {
    show(View);
    for (const text of ["Photos", "big.zip", "small.txt", "600 B", "300 B"]) {
      expect(screen.getAllByText(text).length).toBeGreaterThan(0);
    }
  });

  it("selects with a click, and extends with Cmd and Shift", () => {
    const [photos, big, small] = tree.children;
    show(View, { checkedItems: [photos] });
    fireEvent.click(screen.getByText("small.txt"));
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([small]);
    fireEvent.click(screen.getByText("big.zip"), { metaKey: true });
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([photos, big]);
    fireEvent.click(screen.getByText("small.txt"), { shiftKey: true });
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([photos, big, small]);
    fireEvent.click(screen.getByText("Photos"), { metaKey: true });
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([]);
  });

  it("acts on an item from the context menu", async () => {
    const big = tree.children[1];
    show(View, { checkedItems: [big] });
    const choose = (label) => {
      fireEvent.contextMenu(screen.getByText("big.zip"));
      fireEvent.click(screen.getByText(label));
    };
    ["Open", "Reveal in Finder", "Quick View", "Copy Full Path", "Move to Trash"].forEach(choose);
    expect(ran("open_item")).toEqual([{ path: big.path }]);
    expect(ran("quicklook_item")).toEqual([{ paths: [big.path] }]);
    expect(ran("quicklook_preview")).toEqual([{ path: big.path }]);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(big.path);
    expect(on.onTriggerTrash).toHaveBeenCalled();
  });

  it("disables single-item actions for several items", () => {
    show(View, { checkedItems: tree.children });
    fireEvent.contextMenu(screen.getByText("big.zip"));
    fireEvent.click(screen.getByText("Open"));
    expect(ran("open_item")).toEqual([]);
  });

  it("selects the item under a right click", () => {
    show(View);
    fireEvent.contextMenu(screen.getByText("small.txt"));
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([tree.children[2]]);
    fireEvent.click(document.body);
    expect(screen.queryByText("Copy Full Path")).toBeNull();
  });

  it("has no menu for system overhead", () => {
    tree.children = [{ ...file("[System Overhead]", 5), path: "/[System Overhead]" }];
    const { container } = show(View);
    fireEvent.contextMenu(container.querySelector("[title='System Overhead']") ?? screen.getByText("5 B"));
    expect(screen.queryByText("Copy Full Path")).toBeNull();
  });

  it("says when a folder is empty", () => {
    tree.children = [];
    show(View);
    expect(screen.getByText("Folder Empty")).toBeTruthy();
  });
});

describe("column view", () => {
  it("selects with the keyboard", () => {
    show(ColumnView);
    fireEvent.keyDown(screen.getAllByRole("option")[1], { key: "Enter" });
    expect(on.onSelect).toHaveBeenCalledWith(0, tree.children[1]);
  });

  it("can be resized, down to a minimum", () => {
    const { container } = show(ColumnView);
    const column = container.firstChild.firstChild;
    const grip = column.firstChild.lastChild;
    fireEvent.mouseDown(grip, { clientX: 0 });
    fireEvent.mouseMove(document, { clientX: 100 });
    expect(column.style.width).toBe("380px");
    fireEvent.mouseMove(document, { clientX: -500 });
    expect(column.style.width).toBe("280px");
    fireEvent.mouseUp(document);
    fireEvent.mouseMove(document, { clientX: 100 });
    expect(column.style.width).toBe("280px");
  });

  it("scrolls a clicked column into view", () => {
    const { container } = show(ColumnView);
    Element.prototype.scrollTo.mockClear();
    fireEvent.click(container.firstChild.firstChild);
    fireEvent.click(container.firstChild.firstChild.firstChild);
    expect(Element.prototype.scrollTo).toHaveBeenCalledTimes(2);
  });
});

describe("list view", () => {
  const list = (container) => container.querySelector("[tabindex='0']");
  const press = (container, key, extra) => fireEvent.keyDown(list(container), { key, ...extra });

  it("moves the selection with the arrow keys", () => {
    const [photos, big, small] = tree.children;
    const { container, update } = show(ListView, { checkedItems: [] });
    press(container, "ArrowDown");
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([photos]);
    press(container, "ArrowUp");
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([small]);
    update({ checkedItems: [big] });
    press(container, "ArrowDown");
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([small]);
    press(container, "ArrowUp");
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([photos]);
  });

  it("expands and collapses a folder with the keyboard", () => {
    const { container, update } = show(ListView, { checkedItems: [tree.children[0]] });
    press(container, "ArrowRight");
    expect(screen.getByText("cat.png")).toBeTruthy();
    update({ checkedItems: [tree.children[0].children[1]] });
    press(container, "ArrowLeft");
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([tree.children[0]]);
    update({ checkedItems: [tree.children[0]] });
    press(container, "ArrowLeft");
    expect(screen.queryByText("cat.png")).toBeNull();
    press(container, "Enter");
    expect(screen.getByText("cat.png")).toBeTruthy();
  });

  it("goes up a level from the first item", () => {
    const { container } = show(ListView, { checkedItems: [tree.children[0]], navigationPath: [{ ...tree, path: "/" }, tree] });
    press(container, "ArrowLeft");
    expect(on.onNavigateToDepth).toHaveBeenCalledWith(0);
  });

  it("selects the top level with Cmd+A", () => {
    const { container } = show(ListView);
    press(container, "a", { metaKey: true });
    expect(on.onCheckedChange).toHaveBeenLastCalledWith(tree.children);
  });

  it("opens folders and files with a double click", () => {
    show(ListView);
    fireEvent.doubleClick(screen.getByText("Photos"));
    expect(on.onSelect).toHaveBeenCalledWith(0, tree.children[0]);
    fireEvent.doubleClick(screen.getByText("big.zip"));
    expect(ran("open_item")).toEqual([{ path: "/root/big.zip" }]);
  });

  it("loads a folder's children when first expanded", async () => {
    tree.children[0].children = null;
    window.__mockInvokes = { get_directory_children: async () => [file("new.txt", 1, "/root/Photos")], get_extension_kind: async () => "Text" };
    const { container } = show(ListView, { checkedItems: [tree.children[0]] });
    press(container, "ArrowRight");
    expect(await screen.findByText("new.txt")).toBeTruthy();
  });

  it("survives a folder that cannot be loaded", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    tree.children[0].children = null;
    window.__mockInvokes = { get_directory_children: async () => { throw new Error("no"); }, get_extension_kind: async () => { throw new Error("no"); } };
    const { container } = show(ListView, { checkedItems: [tree.children[0]] });
    press(container, "ArrowRight");
    await waitFor(() => expect(error).toHaveBeenCalledWith(expect.stringContaining("directory children"), expect.anything()));
    error.mockRestore();
  });

  it("navigates with the breadcrumbs", () => {
    show(ListView, { navigationPath: [{ ...tree, path: "/up", name: "up" }, tree] });
    fireEvent.click(screen.getByText("up"));
    expect(on.onNavigateToDepth).toHaveBeenCalledWith(0);
  });
});

describe.each([
  ["treemap", TreemapView, (c) => [...c.querySelectorAll("[class*=treemapRect]")]],
  ["sunburst", SunburstView, (c) => [...c.querySelectorAll("path[d^=M]")].filter(p => p.closest("svg[class*=sunburstSvg]"))]
])("%s view", (name, View, shapes) => {
  it("draws the folder's contents, largest first", () => {
    const { container } = show(View);
    expect(shapes(container).length).toBeGreaterThanOrEqual(3);
    fireEvent.click(shapes(container)[0]);
    expect(on.onSelect).toHaveBeenCalledWith(0, expect.objectContaining({ path: "/root/Photos" }));
  });

  it("selects a file", () => {
    tree.children = [tree.children[1]];
    const { container } = show(View);
    fireEvent.click(shapes(container)[0]);
    expect(on.onCheckedChange).toHaveBeenCalledWith([expect.objectContaining({ path: "/root/big.zip" })]);
  });

  it("acts on a folder from the context menu", () => {
    const { container } = show(View);
    const choose = (label) => {
      fireEvent.contextMenu(shapes(container)[0]);
      fireEvent.click(screen.getByText(label));
    };
    ["Open", "Reveal in Finder", "Quick View", "Copy Full Path", "Move to Trash"].forEach(choose);
    expect(on.onSelect).toHaveBeenCalledWith(0, expect.objectContaining({ path: "/root/Photos" }));
    expect(ran("quicklook_item")).toEqual([{ paths: ["/root/Photos"] }]);
    expect(ran("quicklook_preview")).toEqual([{ path: "/root/Photos" }]);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("/root/Photos");
    expect(on.onTriggerTrash).toHaveBeenCalled();
    expect(screen.queryByText("Copy Full Path")).toBeNull();
  });

  it("only offers to delete a file", () => {
    tree.children = [tree.children[1]];
    const { container } = show(View);
    fireEvent.contextMenu(shapes(container)[0]);
    fireEvent.click(screen.getByText("Quick View"));
    expect(ran("quicklook_preview")).toEqual([]);
    fireEvent.click(screen.getByText("Move to Trash"));
    expect(on.onTriggerTrash).toHaveBeenCalled();
  });

  it("keeps the menu inside the window", () => {
    const { container } = show(View);
    fireEvent.contextMenu(shapes(container)[0], { clientX: 99999, clientY: 99999 });
    const menu = container.querySelector("[class*=customContextMenu]");
    expect(parseInt(menu.style.left)).toBeLessThan(window.innerWidth);
  });

  it("restores the selection when the menu is dismissed", () => {
    const { container } = show(View);
    fireEvent.contextMenu(shapes(container)[0]);
    fireEvent.click(document.body);
    expect(on.onCheckedChange).toHaveBeenLastCalledWith([tree]);
    expect(screen.queryByText("Copy Full Path")).toBeNull();
  });

  it("shows a tooltip after a short delay", () => {
    vi.useFakeTimers();
    const { container } = show(View);
    fireEvent.mouseEnter(shapes(container)[0], { clientX: 5, clientY: 5 });
    act(() => vi.advanceTimersByTime(300));
    expect(container.querySelector("[class*=tooltipTitle]").textContent).toBe("Photos");
    fireEvent.mouseMove(shapes(container)[0], { clientX: 9, clientY: 9 });
    fireEvent.mouseLeave(shapes(container)[0]);
    expect(container.querySelector("[class*=tooltipTitle]")).toBeNull();
  });

  it("navigates with the breadcrumbs", () => {
    show(View, { navigationPath: [{ ...tree, path: "/up", name: "up" }, tree] });
    fireEvent.click(screen.getAllByText("up")[0]);
    expect(on.onNavigateToDepth).toHaveBeenCalledWith(0);
  });

  it("groups a long tail of tiny items", () => {
    tree.children = Array.from({ length: 400 }, (_, i) => file(`f${i}`, i < 5 ? 100000 : 1));
    const { container } = show(View);
    const drawn = shapes(container);
    expect(drawn.length).toBeLessThan(400);
    fireEvent.click(drawn.at(-1));
    fireEvent.contextMenu(drawn.at(-1));
    expect(on.onSelect).not.toHaveBeenCalled();
  });

  it("says when a folder is empty", () => {
    tree.children = [];
    expect(shapes(show(View).container)).toHaveLength(0);
  });

  it("renders nothing for a file", () => {
    expect(show(View, { currentNode: file("a", 1) }).container.firstChild).toBeNull();
  });
});
