// Renders the whole app against a fake backend and drives it as a person would
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, fireEvent, waitFor, cleanup, act } from "@testing-library/react";
import AppShell from "./AppShell";

const home = "/Users/me";
const file = (name, size, file_type = "Document") => ({
  name, path: `${home}/${name}`, is_dir: false, size, file_type, children: null, created: 1700000000000, modified: 1700000000000
});
const folder = (name, size, children) => ({
  name, path: `${home}/${name}`, is_dir: true, size, file_type: "Folder", children,
  type_sizes: { Video: size }, dir_count: 1, file_count: 2
});
const makeTree = () => ({
  name: "me", path: home, is_dir: true, size: 6000, file_type: "Folder", type_sizes: { Video: 3000, Document: 3000 },
  dir_count: 1, file_count: 3,
  children: [folder("Movies", 3000, null), file("report.pdf", 2000), file("notes.txt", 1000)]
});
const movies = [
  { ...file("film.mp4", 2500, "Video"), path: `${home}/Movies/film.mp4` },
  { ...file("clip.mp4", 500, "Video"), path: `${home}/Movies/clip.mp4` }
];
const duplicates = [{
  size: 50_000_000,
  files: ["one.bin", "two.bin"].map(name => ({ name, path: `${home}/${name}`, size: 50_000_000, modified: 1700000000 }))
}];

let backend;
const called = (cmd) => window.__invokes.filter(call => call.cmd === cmd);
const menu = (event, payload) => act(async () => { window.__triggerMenuEvent(event, payload); });

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, "log").mockImplementation(() => {});
  globalThis.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
  Element.prototype.scrollIntoView = vi.fn();
  Element.prototype.scrollTo = vi.fn();
  backend = {
    get_home_dir: async () => home,
    get_disk_space: async () => ({ total: 1000, available: 250 }),
    start_scan: async () => ({ tree: makeTree(), blocked_time_ms: 0 }),
    get_directory_children: async () => movies,
    get_extension_kind: async ({ ext }) => `${ext} file`,
    get_duplicate_files: async () => duplicates,
    select_directory: async () => home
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

async function scanHome() {
  render(<AppShell />);
  fireEvent.click(screen.getByText("Scan Home Directory"));
  await screen.findByTitle("Columns", {}, { timeout: 2000 });
}

describe("welcome screen", () => {
  it("shows disk space", async () => {
    render(<AppShell />);
    expect(await screen.findByText(/25% free/i)).toBeTruthy();
  });

  it("shows an error when the scan fails", async () => {
    backend.start_scan = async () => { throw new Error("Path does not exist"); };
    render(<AppShell />);
    fireEvent.click(screen.getByText("Scan Home Directory"));
    expect(await screen.findByText(/path does not exist/i, {}, { timeout: 2000 })).toBeTruthy();
  });

  it("stays put when the folder picker is cancelled", async () => {
    backend.select_directory = async () => null;
    render(<AppShell />);
    await menu("menu-select-folder");
    expect(called("start_scan")).toHaveLength(0);
    expect(screen.getByText("Scan Home Directory")).toBeTruthy();
  });
});

describe("scanning", () => {
  it("shows progress and can be cancelled", async () => {
    backend.start_scan = () => new Promise(() => {});
    render(<AppShell />);
    await menu("menu-scan-whole-disk");
    await waitFor(() => expect(window.__mockEventListeners["scan-progress"]).toBeTruthy());
    act(() => window.__mockEventListeners["scan-progress"].forEach(h => h({
      payload: { current_path: "/x", files_scanned: 1234, bytes_scanned: 5000, top_level_total: 4, top_level_done: 1 }
    })));
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("25");
    expect(screen.getByText("5 KB")).toBeTruthy();
    fireEvent.click(screen.getByText("Cancel Scan"));
    expect(await screen.findByText("Scan Home Directory")).toBeTruthy();
    expect(called("cancel_scan")).toHaveLength(1);
  });
});

describe("results", () => {
  for (const view of ["Columns", "List", "Treemap", "Sunburst"]) {
    it(`shows the ${view} view`, async () => {
      await scanHome();
      fireEvent.click(screen.getByTitle(view));
      expect(screen.getByTitle(view).getAttribute("aria-pressed")).toBe("true");
      // Columns is the default, so choosing it stores nothing
      expect(localStorage.getItem("spectra-space-view-mode")).toBe(view === "Columns" ? null : view.toLowerCase());
    });
  }

  it("opens a folder in the column view", async () => {
    await scanHome();
    fireEvent.click(screen.getAllByText("Movies")[0]);
    expect(await screen.findByText("film.mp4")).toBeTruthy();
  });

  it("shows the details of the selected file", async () => {
    await scanHome();
    fireEvent.click(screen.getByText("report.pdf"));
    expect(screen.getByTitle(`${home}/report.pdf`)).toBeTruthy();
  });

  it("moves a file to the Trash after confirmation", async () => {
    await scanHome();
    fireEvent.click(screen.getByText("report.pdf"));
    await menu("menu-move-to-trash");
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Confirm"));
    await waitFor(() => expect(called("trash_items")[0].args).toEqual({ paths: [`${home}/report.pdf`] }));
    await waitFor(() => expect(screen.queryByText("report.pdf")).toBeNull());
  });

  it("keeps the file when the confirmation is cancelled", async () => {
    await scanHome();
    fireEvent.click(screen.getByText("report.pdf"));
    await menu("menu-move-to-trash");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(called("trash_items")).toHaveLength(0);
  });

  it("keeps the file when the backend refuses", async () => {
    const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    backend.trash_items = async () => { throw new Error("no"); };
    await scanHome();
    fireEvent.click(screen.getByText("report.pdf"));
    await menu("menu-move-to-trash");
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Confirm"));
    await waitFor(() => expect(alert).toHaveBeenCalled());
    expect(screen.getAllByText("report.pdf").length).toBeGreaterThan(0);
  });

  it("never offers to delete the scanned folder itself", async () => {
    await scanHome();
    await menu("menu-move-to-trash");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("warns twice before deleting from the user Library", async () => {
    backend.start_scan = async () => ({
      tree: { ...makeTree(), children: [file("Library", 9), file("notes.txt", 1)] }, blocked_time_ms: 0
    });
    await scanHome();
    fireEvent.click(screen.getByText("Library"));
    await menu("menu-move-to-trash");
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Confirm"));
    expect(called("trash_items")).toHaveLength(0);
    const warning = screen.getByRole("dialog");
    fireEvent.click(within(warning).getByRole("checkbox"));
    expect(localStorage.getItem("spectraspace_skip_stern_warning")).toBe("true");
    fireEvent.click(within(warning).getAllByRole("button")[0]);
    await waitFor(() => expect(called("trash_items")).toHaveLength(1));
  });

  it("refuses to delete a protected folder", async () => {
    backend.start_scan = async () => ({
      tree: {
        ...makeTree(), name: "/", path: "/",
        children: [{ ...folder("System", 9, []), path: "/System" }]
      },
      blocked_time_ms: 0
    });
    await scanHome();
    fireEvent.click(screen.getByText("System"));
    await menu("menu-move-to-trash");
    expect(screen.getByText(/deletion prevented/i)).toBeTruthy();
    expect(called("trash_items")).toHaveLength(0);
  });

  it("returns to the welcome screen for a new scan", async () => {
    await scanHome();
    fireEvent.click(screen.getByTitle("New Scan"));
    expect(screen.getByText("Scan Home Directory")).toBeTruthy();
  });
});

describe("menu", () => {
  it("shows the About dialog and opens the source", async () => {
    render(<AppShell />);
    await menu("menu-about");
    fireEvent.click(screen.getByText("GitHub"));
    expect(called("open_url")[0].args.url).toBe("https://github.com/wwarby/spectra-space");
    fireEvent.click(screen.getByText("Close"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("changes the language and remembers it", async () => {
    render(<AppShell />);
    await menu("menu-change-lang", "fr");
    expect(screen.queryByText("Scan Home Directory")).toBeNull();
    expect(localStorage.getItem("spectra-space-language-choice")).toBe("fr");
    await menu("menu-change-lang", "auto");
    expect(localStorage.getItem("spectra-space-language-choice")).toBeNull();
    expect(screen.getByText("Scan Home Directory")).toBeTruthy();
  });

  it("changes the language from the welcome screen", async () => {
    render(<AppShell />);
    fireEvent.change(screen.getByLabelText("Language"), { target: { value: "de" } });
    expect(screen.queryByText("Scan Home Directory")).toBeNull();
    expect(screen.getByRole("combobox").value).toBe("de");
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "" } });
    expect(screen.getByText("Scan Home Directory")).toBeTruthy();
  });
});

describe("duplicate finder", () => {
  async function open() {
    render(<AppShell />);
    fireEvent.click(screen.getByText("Duplicate Finder"));
    await screen.findByText("one.bin", {}, { timeout: 2000 });
  }

  it("selects every copy but the first", async () => {
    await open();
    expect(called("get_duplicate_files")[0].args).toEqual({ path: home });
    fireEvent.click(screen.getByText("Move Selected to Trash"));
    fireEvent.click(within(screen.getByRole("dialog")).getByText("Confirm"));
    await waitFor(() => expect(called("trash_items")[0].args).toEqual({ paths: [`${home}/two.bin`] }));
  });

  it("refuses to delete every copy of a file", async () => {
    await open();
    fireEvent.click(screen.getByTitle(`${home}/one.bin`));
    fireEvent.click(screen.getByText("Move Selected to Trash"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(called("trash_items")).toHaveLength(0);
  });
});
