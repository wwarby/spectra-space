// Components whose edge cases the whole-app tests don't reach
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { AppStateContext } from "../providers/AppStateContext";
import Modal from "./atoms/Modal/Modal";
import Slider from "./atoms/Slider/Slider";
import ContextMenu from "./molecules/ContextMenu/ContextMenu";
import DistributionChart from "./molecules/DistributionChart/DistributionChart";
import DuplicateActionBar from "./molecules/DuplicateActionBar/DuplicateActionBar";
import DetailsSidebar from "./organisms/DetailsSidebar/DetailsSidebar";
import { getCloudProviderName } from "./screens/ScanningScreen/ScanningScreen";

afterEach(cleanup);

describe("Modal", () => {
  it("renders nothing while closed", () => {
    render(<Modal isOpen={false}>hello</Modal>);
    expect(screen.queryByText("hello")).toBeNull();
  });

  it("closes on Escape and on the backdrop, but not on its contents", () => {
    const onClose = vi.fn();
    const { container } = render(<Modal isOpen onClose={onClose}>hello</Modal>);
    fireEvent.click(screen.getByText("hello"));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(container.firstChild);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("stays open on Escape without onClose", () => {
    render(<Modal isOpen>hello</Modal>);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByText("hello")).toBeTruthy();
  });
});

describe("Slider", () => {
  it("reports changes", () => {
    const onChange = vi.fn();
    render(<Slider max={5} value={2} onChange={onChange} label="Size" />);
    fireEvent.change(screen.getByRole("slider"), { target: { value: 4 } });
    expect(screen.getByText("Size")).toBeTruthy();
    expect(onChange).toHaveBeenCalled();
  });
});

describe("ContextMenu", () => {
  const item = { path: "/a", name: "a" };
  function show(props = {}) {
    const on = Object.fromEntries(["onClose", "onOpen", "onReveal", "onQuickView", "onCopyPath", "onTrash"].map(k => [k, vi.fn()]));
    const result = render(
      <AppStateContext value={{ checkedItems: [] }}>
        <ContextMenu x={50} y={60} item={item} {...on} {...props} />
      </AppStateContext>
    );
    return { on, menu: result.container.firstChild };
  }

  for (const [label, callback] of [
    ["Open", "onOpen"], ["Reveal in Finder", "onReveal"], ["Quick View", "onQuickView"],
    ["Copy Full Path", "onCopyPath"], ["Move to Trash", "onTrash"]
  ]) {
    it(`${label} acts on the item and closes the menu`, () => {
      const { on } = show();
      fireEvent.click(screen.getByText(label));
      expect(on[callback]).toHaveBeenCalledWith(item);
      expect(on.onClose).toHaveBeenCalled();
    });
  }

  it("ignores disabled options", () => {
    const { on } = show({ disabledOptions: { open: true, trash: true } });
    fireEvent.click(screen.getByText("Open"));
    fireEvent.click(screen.getByText("Move to Trash"));
    expect(on.onOpen).not.toHaveBeenCalled();
    expect(on.onTrash).not.toHaveBeenCalled();
  });

  it("closes on a click elsewhere", () => {
    const { on } = show();
    fireEvent.click(document.body);
    expect(on.onClose).toHaveBeenCalled();
  });

  it("stays inside the window", () => {
    const { menu } = show({ x: 99999, y: 99999 });
    expect(parseInt(menu.style.left)).toBeLessThan(window.innerWidth);
    expect(parseInt(menu.style.top)).toBeLessThan(window.innerHeight);
    cleanup();
    expect(show({ x: -50, y: -50 }).menu.style.left).toBe("12px");
  });

  it("counts the selection", () => {
    show({ checkedItems: [item, { path: "/b" }] });
    expect(screen.getByText(/2/)).toBeTruthy();
  });

  it("renders nothing without an item", () => {
    expect(show({ item: null }).menu).toBeNull();
  });
});

describe("DistributionChart", () => {
  it("renders nothing without a selection", () => {
    expect(render(<DistributionChart selectedItems={[]} />).container.firstChild).toBeNull();
  });

  it("says when there are no files", () => {
    render(<DistributionChart selectedItems={[{ is_dir: true, type_sizes: {} }]} />);
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("adds up types, largest first, counting unknown types as other", () => {
    render(<DistributionChart selectedItems={[
      { is_dir: true, type_sizes: { Video: 600, Mystery: 100 } },
      { is_dir: false, file_type: "Audio", size: 200 },
      { is_dir: false, file_type: "Mystery", size: 50 },
      { is_dir: true, children: [
        { is_dir: false, file_type: "Audio", size: 25 },
        { is_dir: false, file_type: "Mystery", size: 25 },
        null
      ] }
    ]} />);
    expect(screen.getAllByText(/%$/).map(e => e.textContent)).toEqual(["60%", "23%", "18%"]);
  });
});

describe("DuplicateActionBar", () => {
  const props = { selectedCount: 1, totalSelectedSize: 1000, totalFilteredSize: 0, filteredFilesCount: 0, totalMatches: 1 };

  it("is disabled without a selection", () => {
    render(<DuplicateActionBar {...props} selectedCount={0} />);
    expect(screen.getByRole("button").disabled).toBe(true);
  });

  it("mentions filtered files and the display limit", () => {
    const onClean = vi.fn();
    render(<DuplicateActionBar {...props} totalFilteredSize={2000} filteredFilesCount={3} totalMatches={500} onClean={onClean} />);
    expect(screen.getByText(/500/)).toBeTruthy();
    expect(screen.getByText("2 KB")).toBeTruthy();
    fireEvent.click(screen.getByRole("button"));
    expect(onClean).toHaveBeenCalled();
  });
});

describe("DetailsSidebar", () => {
  const scanResult = { path: "/" };
  const show = (items, props) => render(<DetailsSidebar checkedItems={items} scanResult={scanResult} {...props} />);
  const item = (path, extra) => ({ path, name: path.slice(1), size: 10, is_dir: false, file_type: "Other", ...extra });

  it("renders nothing without a selection", () => {
    expect(show([]).container.firstChild).toBeNull();
  });

  it("counts a nested selection once", () => {
    show([item("/a", { is_dir: true, size: 1000, type_sizes: {} }), item("/a/b", { size: 400 })]);
    expect(screen.getByText("1 KB")).toBeTruthy();
  });

  it("shows singular and plural counts", () => {
    show([item("/a", { is_dir: true, dir_count: 1, file_count: 1 })]);
    cleanup();
    show([item("/a", { is_dir: true, dir_count: 1234, file_count: 5 })]);
    expect(screen.getByText(/1,234/)).toBeTruthy();
  });

  for (const path of ["/", "/[System Overhead]", "/x/[Other]"]) {
    it(`does not offer to delete ${path}`, () => {
      show([item(path)]);
      expect(screen.queryByRole("button")).toBeNull();
    });
  }

  it("passes the selection to the trash action", () => {
    const onTriggerTrash = vi.fn();
    const items = [item("/a")];
    show(items, { onTriggerTrash });
    fireEvent.click(screen.getByRole("button"));
    expect(onTriggerTrash).toHaveBeenCalledWith(items);
  });
});

describe("getCloudProviderName", () => {
  it.each([
    ["/Users/me/Library/CloudStorage/GoogleDrive-x", "Google Drive"],
    ["/Users/me/Library/CloudStorage/Dropbox", "Dropbox"],
    ["/Users/me/Library/CloudStorage/OneDrive", "OneDrive"],
    ["/Users/me/Library/CloudStorage/Box-Box", "Box"],
    ["/Users/me/Library/CloudStorage/Other", "Cloud Storage"],
    ["/Users/me/Library/Mobile Documents", "iCloud"],
    ["/Users/me/Google Drive", "Google Drive"],
    ["/Users/me/Dropbox", "Dropbox"],
    ["/Users/me/OneDrive", "OneDrive"],
    ["/Users/me/Box", "Box"],
    ["/Users/me/Documents", null],
    ["", null]
  ])("%s is %s", (path, name) => expect(getCloudProviderName(path)).toBe(name));
});
