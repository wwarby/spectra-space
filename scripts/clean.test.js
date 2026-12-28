// @vitest-environment node
// Runs scripts/clean.sh against a throwaway copy of the project in a temp sandbox,
// with HOME, TMPDIR, df and xcrun pointed at fakes, so it never sees real files.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";

const SCRIPT = path.resolve(import.meta.dirname, "clean.sh");

let sandbox, root, home, tmp, bin;

function write(file, content = "x") {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

// Without GIT_* variables: a git hook running these tests sets them for the real repo
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")));

function run(...args) {
  const result = spawnSync("bash", [path.join(root, "scripts/clean.sh"), ...args], {
    encoding: "utf8",
    env: { ...cleanEnv(), HOME: home, TMPDIR: tmp, PATH: `${bin}:${process.env.PATH}` },
  });
  return { ...result, output: result.stdout + result.stderr };
}

const exists = (rel) => fs.existsSync(path.join(root, rel));

beforeEach(() => {
  sandbox = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "spectraspace-clean-test-")));
  root = path.join(sandbox, "repo");
  home = path.join(sandbox, "home");
  tmp = path.join(sandbox, "tmp");
  bin = path.join(sandbox, "bin");
  fs.mkdirSync(home, { recursive: true });
  fs.mkdirSync(tmp, { recursive: true });
  // macOS-only tools the script calls: a fixed free-space figure and no simulators
  write(path.join(bin, "df"), "#!/bin/sh\necho 'Filesystem 1K-blocks Used Available'\necho 'disk 100000000 50000000 50000000'\n");
  write(path.join(bin, "xcrun"), "#!/bin/sh\nexit 0\n");
  fs.chmodSync(path.join(bin, "df"), 0o755);
  fs.chmodSync(path.join(bin, "xcrun"), 0o755);

  write(path.join(root, "scripts/clean.sh"), fs.readFileSync(SCRIPT));
  write(path.join(root, ".gitignore"), "dist\n");
  write(path.join(root, "src/App.jsx"), "source");
  write(path.join(root, "dist/index.html"));
  write(path.join(root, "coverage/index.html"));
  write(path.join(root, "scratch/shot.png"));
  write(path.join(root, "scratch/recovery.patch"));
  write(path.join(root, "scratch/old-checkout/.git/HEAD"));
  write(path.join(root, "scratch/.env.local"));
  write(path.join(root, "scratch/task/notes.txt"));
  write(path.join(root, "scratch/task/deep/fix.diff"));
  write(path.join(root, "scratch/run/log.txt"));
  write(path.join(root, "node_modules/react/index.js"));
  const release = path.join(root, "src-tauri/target/release");
  write(path.join(release, ".fingerprint/a"));
  write(path.join(release, "deps/libfoo.rlib"));
  write(path.join(release, "incremental/cache"));
  write(path.join(release, "bundle/macos/SpectraSpace.app/Contents/Info.plist"));
  write(path.join(release, "bundle/macos/SpectraSpace.pkg"));
  write(path.join(release, "bundle/dmg/SpectraSpace_2026.12.1_aarch64.dmg"));
  write(path.join(release, "bundle/dmg/SpectraSpace_2026.12.2_aarch64.dmg"));
  const old = new Date("2026-12-01T00:00:00Z");
  fs.utimesSync(path.join(release, "bundle/dmg/SpectraSpace_2026.12.1_aarch64.dmg"), old, old);
  write(path.join(tmp, "spectraspace-release.abc123/SpectraSpace.dmg"));
  write(path.join(tmp, "spectraspace-release.abc123/release.pid"), "999999999");
  // A release that is running now: this test's own PID stands in for it
  write(path.join(tmp, "spectraspace-release.live/release.pid"), String(process.pid));
  write(path.join(tmp, "other-project.xyz/keep.txt"));
});

afterEach(() => {
  fs.rmSync(sandbox, { recursive: true, force: true });
});

describe("scripts/clean.sh", () => {
  it("lists what it would delete and keep in a dry run, and deletes nothing", () => {
    const { status, stdout } = run();
    expect(status).toBe(0);
    expect(stdout).toContain("Will delete (dry run");
    for (const item of ["dist", "coverage", "scratch/shot.png", "SpectraSpace.pkg", "SpectraSpace_2026.12.1_aarch64.dmg", "spectraspace-release.abc123"]) {
      expect(stdout).toContain(item);
    }
    const needsCall = stdout.slice(stdout.indexOf("Needs your call"), stdout.indexOf("Keeping:"));
    expect(needsCall).toContain("scratch/recovery.patch");
    expect(needsCall).toContain("scratch/old-checkout");
    expect(needsCall).toContain("scratch/.env.local");
    expect(needsCall).toContain("scratch/task");
    expect(needsCall).toContain("spectraspace-release.live");
    const keeping = stdout.slice(stdout.indexOf("Keeping:"));
    expect(keeping).toContain("SpectraSpace_2026.12.2_aarch64.dmg");
    expect(keeping).toContain("SpectraSpace.app");
    expect(exists("dist/index.html")).toBe(true);
    expect(exists("scratch/shot.png")).toBe(true);
  });

  it("deletes the listed items with --apply and keeps source, the latest build and dependencies", () => {
    const { status } = run("--apply");
    expect(status).toBe(0);
    for (const gone of ["dist", "coverage", "scratch/shot.png", "src-tauri/target/release/incremental/cache", "src-tauri/target/release/bundle/macos/SpectraSpace.pkg", "src-tauri/target/release/bundle/dmg/SpectraSpace_2026.12.1_aarch64.dmg"]) {
      expect(exists(gone), gone).toBe(false);
    }
    for (const kept of ["src/App.jsx", "scratch/recovery.patch", "scratch/old-checkout/.git/HEAD", "scratch/.env.local", "scratch/task/deep/fix.diff", "scratch/task/notes.txt", "node_modules/react/index.js", "src-tauri/target/release/deps/libfoo.rlib", "src-tauri/target/release/bundle/macos/SpectraSpace.app/Contents/Info.plist", "src-tauri/target/release/bundle/dmg/SpectraSpace_2026.12.2_aarch64.dmg"]) {
      expect(exists(kept), kept).toBe(true);
    }
    expect(exists("scratch/run")).toBe(false);
    expect(fs.existsSync(path.join(tmp, "spectraspace-release.abc123"))).toBe(false);
    expect(fs.existsSync(path.join(tmp, "spectraspace-release.live/release.pid"))).toBe(true);
    expect(fs.existsSync(path.join(tmp, "other-project.xyz/keep.txt"))).toBe(true);
  });

  it("also deletes node_modules and Cargo's build cache with --deep --apply", () => {
    const { status } = run("--deep", "--apply");
    expect(status).toBe(0);
    expect(exists("node_modules")).toBe(false);
    expect(exists("src-tauri/target/release/deps")).toBe(false);
    expect(exists("src/App.jsx")).toBe(true);
    expect(exists("src-tauri/target/release/bundle/dmg/SpectraSpace_2026.12.2_aarch64.dmg")).toBe(true);
  });

  it("never follows a symlinked scratch/ out of the project", () => {
    const outside = path.join(sandbox, "other-project/source.txt");
    write(outside, "someone else's work");
    fs.rmSync(path.join(root, "scratch"), { recursive: true });
    fs.symlinkSync(path.dirname(outside), path.join(root, "scratch"));
    const { status, stdout } = run("--apply");
    expect(status).toBe(0);
    expect(stdout.slice(stdout.indexOf("Needs your call"))).toContain("scratch");
    expect(fs.existsSync(outside)).toBe(true);
  });

  it("skips a name with a | in it rather than garbling the list and deleting a protected sibling", () => {
    write(path.join(root, "scratch/recovery.patch|log.txt"));
    const { status } = run("--apply");
    expect(status).toBe(0);
    expect(exists("scratch/recovery.patch")).toBe(true);
    expect(exists("scratch/recovery.patch|log.txt")).toBe(true);
  });

  it("cleans build output in other worktrees but never the worktree, its source or anything busy", () => {
    const git = (...args) => {
      // No hooks: a global pre-commit hook would run this project's tests in the sandbox
      const r = spawnSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "core.hooksPath=/dev/null", ...args], {
        encoding: "utf8",
        env: { ...cleanEnv(), HOME: home },
      });
      expect(r.status, r.stderr).toBe(0);
    };
    write(path.join(root, ".gitignore"), "dist\ncoverage\nnode_modules\nscratch/\nsrc-tauri/target/\n.worktrees/\n");
    git("init", "-q");
    git("add", ".gitignore", "src", "scripts");
    git("commit", "-qm", "init");
    git("worktree", "add", "-q", ".worktrees/wt");
    const wt = (rel) => path.join(root, ".worktrees/wt", rel);
    write(wt("src-tauri/target/debug/deps/libbar.rlib"));
    write(wt("dist/index.html"));
    write(wt("node_modules/react/index.js"));
    write(wt("scratch/fix.patch"));
    write(wt("coverage/index.html")); // written just now: another task may be using it
    const old = new Date("2026-01-01T00:00:00Z");
    for (const rel of ["src-tauri/target/debug/deps/libbar.rlib", "src-tauri/target/debug/deps", "src-tauri/target/debug", "src-tauri/target", "dist/index.html", "dist", "node_modules/react/index.js", "node_modules/react", "node_modules"]) {
      fs.utimesSync(wt(rel), old, old);
    }

    const { stdout } = run();
    const willDelete = stdout.slice(stdout.indexOf("Will delete"), stdout.indexOf("Needs your call"));
    expect(willDelete).toContain(".worktrees/wt/src-tauri/target");
    expect(willDelete).toContain(".worktrees/wt/dist");
    expect(stdout.slice(stdout.indexOf("Needs your call"), stdout.indexOf("Keeping:"))).toMatch(/\.worktrees\/wt +worktree on/);

    expect(run("--apply").status).toBe(0);
    expect(fs.existsSync(wt("src-tauri/target"))).toBe(false);
    expect(fs.existsSync(wt("dist"))).toBe(false);
    for (const kept of ["src/App.jsx", "coverage/index.html", "node_modules/react/index.js", "scratch/fix.patch"]) {
      expect(fs.existsSync(wt(kept)), kept).toBe(true);
    }
    expect(run("--deep", "--apply").status).toBe(0);
    expect(fs.existsSync(wt("node_modules"))).toBe(false);
    expect(fs.existsSync(wt("src/App.jsx"))).toBe(true);
  });

  it("deletes this project's idle claude-tmp folders only", () => {
    const ct = (name) => path.join(home, "claude-tmp", name);
    write(path.join(ct("spectra-space-old"), "f"));
    write(path.join(ct("spectra-space-busy"), "f"));
    write(path.join(ct("other-project"), "f"));
    fs.symlinkSync(ct("other-project"), ct("spectra-space-link"));
    const old = new Date("2026-01-01T00:00:00Z");
    fs.utimesSync(path.join(ct("spectra-space-old"), "f"), old, old);
    fs.utimesSync(ct("spectra-space-old"), old, old);
    expect(run("--apply").status).toBe(0);
    expect(fs.existsSync(ct("spectra-space-old"))).toBe(false);
    expect(fs.existsSync(ct("spectra-space-busy/f"))).toBe(true);
    expect(fs.existsSync(ct("other-project/f"))).toBe(true);
    expect(fs.lstatSync(ct("spectra-space-link")).isSymbolicLink()).toBe(true);
  });

  it("rejects an unknown option", () => {
    const { status, output } = run("--bogus");
    expect(status).toBe(2);
    expect(output).toContain("Unknown option");
  });
});
