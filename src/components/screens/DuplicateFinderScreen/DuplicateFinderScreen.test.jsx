// Drives the duplicate finder through the whole app against a fake backend, as a person would.
// Deletion paths come first: this is the one screen that moves many files to the Trash at once.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, fireEvent, waitFor, cleanup, act } from "@testing-library/react";
import AppShell from "../../../AppShell";

const home = "/Users/me";
const MB = 1000 * 1000;
const copy = (dir, name, modified = 1700000000) => ({ name, path: `${home}/${dir}/${name}`, modified });
const group = (size, ...files) => ({ size, files });

let backend;
let duplicates;
let pickedFolder;
const called = (cmd) => window.__invokes.filter(call => call.cmd === cmd);
const menu = (event, payload) => act(async () => { window.__triggerMenuEvent(event, payload); });
const trashButton = () => screen.getByText("Move Selected to Trash").closest("button");
const dialog = () => screen.queryByRole("dialog");

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollTo = vi.fn();
  pickedFolder = home;
  duplicates = [
    group(50 * MB, copy("a", "movie.mp4"), copy("b", "movie.mp4"), copy("c", "movie.mp4")),
    group(20 * MB, copy("a", "photo.raw"), copy("b", "photo.raw"))
  ];
  backend = {
    get_home_dir: async () => home,
    get_disk_space: async () => ({ total: 1000, available: 250 }),
    get_duplicate_files: async () => duplicates,
    select_directory: async () => pickedFolder,
    trash_items: async ({ paths }) => {
      duplicates = duplicates
        .map(g => ({ ...g, files: g.files.filter(f => !paths.includes(f.path)) }))
        .filter(g => g.files.length > 1);
    }
  };
  window.__invokes = [];
  window.__mockEventListeners = {};
  window.__mockInvokes = new Proxy({}, {
    get: (_, cmd) => async (args) => backend[cmd]?.(args)
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  delete window.__mockInvokes;
  delete window.__mockEventListeners;
});

async function open() {
  render(<AppShell />);
  fireEvent.click(await screen.findByText("Duplicate Finder"));
  await screen.findByTitle(`${home}/a/movie.mp4`, {}, { timeout: 2000 });
  // Let the ticked copies reach the app-wide selection that the menu bar and keyboard read
  await act(async () => {});
}

// A row shows its path either as one titled span or, once expanded, as plain text
const rowOf = (path) => (screen.queryByTitle(path) ?? screen.getByText(path)).closest("[class*=fileRow]");
const isTicked = (path) => rowOf(path).className.includes("fileRowSelected");
const trashedPaths = () => called("trash_items").flatMap(call => call.args.paths);

describe("bulk deletion", () => {
  it("keeps the first copy of each file and trashes the rest after confirmation", async () => {
    await open();
    expect(isTicked(`${home}/a/movie.mp4`)).toBe(false);
    expect(isTicked(`${home}/b/movie.mp4`)).toBe(true);
    expect(screen.getAllByText("Keep Original")).toHaveLength(2);

    fireEvent.click(trashButton());
    expect(within(dialog()).getByText(/delete the selected duplicate files/)).toBeTruthy();
    fireEvent.click(within(dialog()).getByText("Confirm"));

    await waitFor(() => expect(called("trash_items")).toHaveLength(1));
    expect(trashedPaths().sort()).toEqual([
      `${home}/b/movie.mp4`, `${home}/b/photo.raw`, `${home}/c/movie.mp4`
    ]);
    expect(await screen.findByText("No duplicate files found.", {}, { timeout: 2000 })).toBeTruthy();
  });

  it("searches again after trashing and keeps the person's own ticks", async () => {
    await open();
    // Untick the photo copy so only movie copies go
    fireEvent.click(screen.getByTitle(`${home}/b/photo.raw`));
    fireEvent.click(trashButton());
    fireEvent.click(within(dialog()).getByText("Confirm"));
    await waitFor(() => expect(called("get_duplicate_files")).toHaveLength(2));

    expect(trashedPaths()).not.toContain(`${home}/b/photo.raw`);
    await screen.findByText("Successfully deleted selected duplicate files!", {}, { timeout: 2000 });
    // The photo group survives, and its copy is not ticked again behind the person's back
    expect(isTicked(`${home}/b/photo.raw`)).toBe(false);
    expect(trashButton().disabled).toBe(true);
  });

  it("trashes nothing when the confirmation is cancelled", async () => {
    await open();
    fireEvent.click(trashButton());
    fireEvent.click(within(dialog()).getByText("Cancel"));
    expect(dialog()).toBeNull();
    expect(called("trash_items")).toHaveLength(0);
  });

  it("trashes nothing when the confirmation is dismissed with Escape", async () => {
    await open();
    fireEvent.click(trashButton());
    fireEvent.keyDown(window, { key: "Escape" });
    expect(dialog()).toBeNull();
    expect(called("trash_items")).toHaveLength(0);
  });

  it("refuses to trash every copy of a file and says why", async () => {
    await open();
    fireEvent.click(screen.getByTitle(`${home}/a/photo.raw`));
    fireEvent.click(trashButton());
    expect(dialog()).toBeNull();
    expect(screen.getByText(/selected ALL copies of a file/)).toBeTruthy();
    expect(called("trash_items")).toHaveLength(0);

    // Changing the selection clears the warning
    fireEvent.click(screen.getByTitle(`${home}/a/photo.raw`));
    expect(screen.queryByText(/selected ALL copies of a file/)).toBeNull();
  });

  it("ticks or unticks every copy with the group header", async () => {
    await open();
    const header = screen.getByText("photo.raw").closest("[class*=groupHeader]");
    fireEvent.click(header);
    expect(isTicked(`${home}/a/photo.raw`)).toBe(true);
    expect(isTicked(`${home}/b/photo.raw`)).toBe(true);
    fireEvent.click(trashButton());
    expect(dialog()).toBeNull();

    fireEvent.click(header);
    expect(isTicked(`${home}/a/photo.raw`)).toBe(false);
    expect(isTicked(`${home}/b/photo.raw`)).toBe(false);
  });

  it("shows an error and keeps the files listed when the Trash fails", async () => {
    backend.trash_items = async () => { throw new Error("Permission denied"); };
    await open();
    fireEvent.click(trashButton());
    fireEvent.click(within(dialog()).getByText("Confirm"));
    expect(await screen.findByText("Failed to delete duplicate files.")).toBeTruthy();
    expect(screen.queryByText("Successfully deleted selected duplicate files!")).toBeNull();
    expect(isTicked(`${home}/b/movie.mp4`)).toBe(true);
  });

  it("can be started from the menu bar", async () => {
    await open();
    await menu("menu-move-to-trash");
    expect(within(dialog()).getByText(/delete the selected duplicate files/)).toBeTruthy();
  });

  it("can be started with the Delete key", async () => {
    await open();
    fireEvent.keyDown(window, { key: "Backspace" });
    expect(within(dialog()).getByText(/delete the selected duplicate files/)).toBeTruthy();
  });

  it("does nothing from the menu bar with nothing ticked", async () => {
    await open();
    fireEvent.click(screen.getByText("Unselect All"));
    await act(async () => {});
    await menu("menu-move-to-trash");
    expect(dialog()).toBeNull();
  });
});

describe("selection", () => {
  it("unselects everything, then smart-selects the copies again", async () => {
    await open();
    expect(screen.getByText("3 files")).toBeTruthy();
    fireEvent.click(screen.getByText("Unselect All"));
    expect(trashButton().disabled).toBe(true);
    expect(screen.getByText("Unselect All").closest("button").disabled).toBe(true);

    fireEvent.click(screen.getByText("Smart Select Duplicates"));
    expect(screen.getByText("3 files")).toBeTruthy();
    expect(isTicked(`${home}/a/movie.mp4`)).toBe(false);
  });

  it("totals the space the ticked copies would free", async () => {
    await open();
    // 2 × 50 MB + 1 × 20 MB
    expect(screen.getAllByText("120 MB").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByTitle(`${home}/c/movie.mp4`));
    expect(screen.getAllByText("70 MB").length).toBeGreaterThan(0);
  });
});

describe("single file from the right-click menu", () => {
  async function rightClick(path) {
    fireEvent.contextMenu(screen.getByTitle(path), { clientX: 10, clientY: 10 });
  }
  const menuItem = (label) =>
    within(screen.getByText("Reveal in Finder").closest("[class*=customContextMenu]")).getByText(label);

  it("trashes just that file after naming it in the confirmation", async () => {
    await open();
    await rightClick(`${home}/c/movie.mp4`);
    fireEvent.click(menuItem(/to Trash/));
    expect(within(dialog()).getByText(/"movie.mp4"/)).toBeTruthy();
    fireEvent.click(within(dialog()).getByText("Confirm"));
    await waitFor(() => expect(trashedPaths()).toEqual([`${home}/c/movie.mp4`]));
  });

  it("names only the clicked file, even with other copies ticked", async () => {
    await open();
    await rightClick(`${home}/c/movie.mp4`);
    expect(menuItem("Move to Trash")).toBeTruthy();
  });

  it("trashes nothing when that confirmation is cancelled", async () => {
    await open();
    await rightClick(`${home}/c/movie.mp4`);
    fireEvent.click(menuItem(/to Trash/));
    fireEvent.click(within(dialog()).getByText("Cancel"));
    expect(dialog()).toBeNull();
    expect(called("trash_items")).toHaveLength(0);
  });

  it("opens, reveals, previews and copies the path of the file", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await open();
    const path = `${home}/b/photo.raw`;
    for (const label of ["Open", "Reveal in Finder", "Quick View", "Copy Full Path"]) {
      await rightClick(path);
      fireEvent.click(menuItem(label));
    }
    expect(called("open_item")[0].args).toEqual({ path });
    expect(called("quicklook_item")[0].args).toEqual({ paths: [path] });
    expect(called("quicklook_preview")[0].args).toEqual({ path });
    expect(writeText).toHaveBeenCalledWith(path);
  });

  it("closes the menu on a click elsewhere", async () => {
    await open();
    await rightClick(`${home}/b/photo.raw`);
    expect(screen.getByText("Reveal in Finder")).toBeTruthy();
    fireEvent.click(document.body);
    expect(screen.queryByText("Reveal in Finder")).toBeNull();
  });
});

describe("searching", () => {
  it("shows progress while the search runs", async () => {
    let finish;
    backend.get_duplicate_files = () => new Promise(resolve => { finish = resolve; });
    render(<AppShell />);
    fireEvent.click(await screen.findByText("Duplicate Finder"));
    expect(await screen.findByText("Scanning Disk Space...")).toBeTruthy();
    await waitFor(() => expect(finish).toBeTypeOf("function"));
    await act(async () => finish(duplicates));
    expect(await screen.findByTitle(`${home}/a/movie.mp4`, {}, { timeout: 2000 })).toBeTruthy();
  });

  it("says so when there are no duplicates", async () => {
    duplicates = [];
    render(<AppShell />);
    fireEvent.click(await screen.findByText("Duplicate Finder"));
    expect(await screen.findByText("No duplicate files found.", {}, { timeout: 2000 })).toBeTruthy();
  });

  it("hides small duplicates behind the size filter until it is cleared", async () => {
    // The default minimum is 10 MB
    duplicates = [group(2 * MB, copy("a", "small.txt"), copy("b", "small.txt"))];
    render(<AppShell />);
    fireEvent.click(await screen.findByText("Duplicate Finder"));
    expect(await screen.findByText(/No duplicates found above 10 MB\. 2 files are filtered out/, {}, { timeout: 2000 })).toBeTruthy();
    fireEvent.click(screen.getByText("Show All Files"));
    expect(screen.getByTitle(`${home}/a/small.txt`)).toBeTruthy();
    expect(localStorage.getItem("spectra-space-dup-min-size-idx")).toBe("0");
  });

  it("filters with the size slider and never trashes copies it hides", async () => {
    await open();
    // 25 MB hides the 20 MB photo group
    fireEvent.change(screen.getByRole("slider"), { target: { value: "3" } });
    expect(screen.queryByTitle(`${home}/b/photo.raw`)).toBeNull();
    expect(screen.getByText("2 smaller files filtered")).toBeTruthy();
    fireEvent.click(trashButton());
    fireEvent.click(within(dialog()).getByText("Confirm"));
    await waitFor(() => expect(called("trash_items")).toHaveLength(1));
    expect(trashedPaths()).not.toContain(`${home}/b/photo.raw`);
  });

  it("searches again with Rescan", async () => {
    await open();
    fireEvent.click(screen.getByTitle("Rescan"));
    await waitFor(() => expect(called("get_duplicate_files")).toHaveLength(2));
    expect(called("get_duplicate_files")[1].args).toEqual({ path: home });
  });

  it("searches the folder picked with Select Folder", async () => {
    await open();
    pickedFolder = `${home}/Pictures`;
    fireEvent.click(screen.getByText("Select Folder"));
    await waitFor(() => expect(called("get_duplicate_files")).toHaveLength(2));
    expect(called("get_duplicate_files")[1].args).toEqual({ path: `${home}/Pictures` });
    expect(await screen.findByTitle(`${home}/Pictures`)).toBeTruthy();
  });

  it("goes back to the start with New Scan", async () => {
    await open();
    fireEvent.click(screen.getByTitle("New Scan"));
    expect(await screen.findByText("Scan Home Directory")).toBeTruthy();
  });
});

describe("long lists", () => {
  it("renders only the groups in view and follows the scroll", async () => {
    duplicates = Array.from({ length: 60 }, (_, i) =>
      group(100 * MB - i, copy("a", `file-${i}.bin`), copy("b", `file-${i}.bin`)));
    render(<AppShell />);
    fireEvent.click(await screen.findByText("Duplicate Finder"));
    await screen.findByTitle(`${home}/a/file-0.bin`, {}, { timeout: 2000 });
    expect(screen.queryByTitle(`${home}/a/file-59.bin`)).toBeNull();

    const list = document.querySelector("[class*=groupsList]");
    list.scrollTop = 59 * 176;
    fireEvent.scroll(list);
    expect(screen.getByTitle(`${home}/a/file-59.bin`)).toBeTruthy();
    expect(screen.queryByTitle(`${home}/a/file-0.bin`)).toBeNull();
  });
});

describe("long paths", () => {
  it("shortens a path that does not fit and expands it on request", async () => {
    // jsdom has no layout: make every path measure wider than its row
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(500);
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(100);
    await open();
    const path = `${home}/b/photo.raw`;
    const expand = within(screen.getByTitle(path)).getByTitle("Click to show full path");
    fireEvent.click(expand);
    // The shortened, titled form is gone and the whole path shows as visible text
    expect(screen.queryByTitle(path)).toBeNull();
    expect(screen.getByText(path).className).toContain("filePathExpanded");
    // Expanding a path does not tick or untick the file
    expect(isTicked(path)).toBe(true);
  });
});
