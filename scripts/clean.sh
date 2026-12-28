#!/bin/bash
# Frees disk space that SpectraSpace's builds, tests and temporary files use.
#
#   scripts/clean.sh                 dry run: list what it would delete, with sizes
#   scripts/clean.sh --apply         delete the listed items
#   scripts/clean.sh --deep          also list Cargo's build cache and node_modules (the
#                                    next build compiles every crate again and needs
#                                    npm ci, which takes minutes)
#   scripts/clean.sh --deep --apply
#
# It only deletes regenerable output it names below: paths inside this checkout,
# the two old WebKit caches this app left in ~/Library/Caches, temp folders that a
# failed scripts/release.sh left behind, ~/claude-tmp/spectra-space-* folders, build
# output and reports inside .worktrees/*/ (never the worktrees themselves; symlinks
# and anything written to in the last hour are skipped there and in claude-tmp), and
# simulators whose name starts with "SpectraSpace ". It keeps the latest app, DMG
# and update of each Cargo profile, and never touches shared caches (~/.cargo, ~/.npm,
# Playwright's browsers) or other projects' simulators.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd -P)
TARGET="$ROOT/src-tauri/target"
CACHES="$HOME/Library/Caches"
SIM_PREFIX="SpectraSpace "
TMP_ROOT=${TMPDIR:-/tmp}
TMP_ROOT=${TMP_ROOT%/}

APPLY=0
DEEP=0
for arg in "$@"; do
  case $arg in
    --apply) APPLY=1 ;;
    --deep) DEEP=1 ;;
    -h|--help) sed -n '2,18p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $arg (try --help)" >&2; exit 2 ;;
  esac
done

# Sizes are in KB throughout
size_kb() { du -sk "$1" 2>/dev/null | awk '{ s += $1 } END { print s + 0 }'; }
human() {
  awk -v k="$1" 'BEGIN {
    split("KB MB GB TB", unit); i = 1
    while (k >= 1024 && i < 4) { k /= 1024; i++ }
    if (i == 1) printf "%d %s", k, unit[i]; else printf "%.1f %s", k, unit[i]
  }'
}
show() {
  local p=${1#"$ROOT"/}
  case $p in "$HOME"/*) echo "~${p#"$HOME"}" ;; *) echo "$p" ;; esac
}
free_kb() { df -k /System/Volumes/Data | awk 'NR == 2 { print $4 }'; }
# Nothing under $1 written to in the last hour, so no other task is using it
idle() { [ -z "$(find "$1" -newermt '-1 hour' -print -quit 2>/dev/null)" ]; }

# Refuse to delete anything outside the paths this script owns
owned() {
  case $1 in
    */../*|*/./*) return 1 ;;
    "$ROOT"/src-tauri/target/*|"$ROOT"/scratch/*|"$ROOT"/coverage|"$ROOT"/test-results) return 0 ;;
    "$ROOT"/e2e-report|"$ROOT"/e2e-results.json|"$ROOT"/dist|"$ROOT"/node_modules) return 0 ;;
    "$TMP_ROOT"/spectraspace-release.*) return 0 ;;
    "$HOME"/claude-tmp/spectra-space-?*) [ ! -L "$1" ] && return 0 ;;
    "$ROOT"/.worktrees/?*/src-tauri/target|"$ROOT"/.worktrees/?*/dist|"$ROOT"/.worktrees/?*/coverage) return 0 ;;
    "$ROOT"/.worktrees/?*/e2e-report|"$ROOT"/.worktrees/?*/e2e-results.json|"$ROOT"/.worktrees/?*/test-results) return 0 ;;
    "$ROOT"/.worktrees/?*/node_modules|"$ROOT"/.worktrees/?*/scratch/?*) return 0 ;;
    "$CACHES/SpectraSpace"|"$CACHES/spectra-space") return 0 ;;
  esac
  return 1
}

# Items to delete, one per line: kind|path|reason. kind "contents" empties a folder
# and keeps it; "all" removes the path.
ITEMS=""
add() {
  [ -e "$2" ] || return 0
  case $2 in *'|'*|*$'\n'*) echo "Skipping $2: a | or newline in its name would garble the list" >&2; return 0 ;; esac
  owned "$2" || { echo "Refusing to list $2: outside this project's paths" >&2; return 0; }
  ITEMS="$ITEMS$1|$2|$3"$'\n'
}

# Only listed, never deleted by this script
REVIEW=""
KEEP=""
keep() { [ -e "$1" ] && KEEP="$KEEP$1|$2"$'\n'; return 0; }
review() { [ -e "$1" ] && REVIEW="$REVIEW$1|$2"$'\n'; return 0; }

echo "SpectraSpace disk use"
echo
echo "Biggest folders in the project:"
du -sk "$ROOT"/* "$ROOT"/.[!.]* 2>/dev/null | sort -rn | head -8 | while read -r kb path; do
  printf "  %10s  %s\n" "$(human "$kb")" "$(show "$path")"
done
echo
echo "Outside the project:"
outside=0
for path in "$CACHES/SpectraSpace" "$CACHES/spectra-space" "$CACHES/com.wwarby.spectraspace" "$CACHES/tauri-app"; do
  [ -e "$path" ] || continue
  printf "  %10s  %s\n" "$(human "$(size_kb "$path")")" "$(show "$path")"
  outside=1
done
if command -v xcrun >/dev/null 2>&1; then
  SIMS=$(xcrun simctl list devices 2>/dev/null | grep -E "^ +$SIM_PREFIX" || true)
  [ -n "$SIMS" ] && { echo "$SIMS" | sed 's/^ */  Simulator: /'; outside=1; }
else
  SIMS=""
fi
[ "$outside" = 1 ] || echo "  nothing"
echo "  (No Xcode DerivedData: Tauri builds with Cargo, into src-tauri/target.)"
echo

# Builds, dev servers or test runners of this project that are running now
BUSY=""
while read -r pid cmd; do
  case $cmd in
    *cargo*|*rustc*|*vite*|*vitest*|*playwright*|*tauri*|*SpectraSpace*) ;;
    *) continue ;;
  esac
  [ "$pid" = "$$" ] && continue
  cwd=$(lsof -a -p "$pid" -d cwd -Fn 2>/dev/null | sed -n 's/^n//p' || true)
  case "$cwd/ $cmd" in
    *"$ROOT"/*) BUSY="$BUSY  $pid ${cmd:0:110}"$'\n' ;;
  esac
done < <(ps -axo pid=,command=)

# Cargo output: one folder per profile (debug, release), each holding .fingerprint
DEEP_KB=0
if [ -d "$TARGET" ]; then
  while read -r fp; do
    profile=$(dirname "$fp")
    if [ -n "$(ls -A "$profile/incremental" 2>/dev/null)" ]; then
      add contents "$profile/incremental" "Cargo incremental cache"
    fi
    # Bundles: keep the app, the update and the newest DMG; drop old versions,
    # leftover rw.* images from interrupted DMG builds and the old App Store .pkg
    macos="$profile/bundle/macos"
    if [ -d "$macos" ]; then
      for f in "$macos"/*; do
        [ -e "$f" ] || continue
        case ${f##*/} in
          SpectraSpace.app|SpectraSpace.app.tar.gz|SpectraSpace.app.tar.gz.sig) keep "$f" "latest build" ;;
          *) add all "$f" "old bundle output" ;;
        esac
      done
    fi
    dmg="$profile/bundle/dmg"
    if [ -d "$dmg" ]; then
      newest=""
      for f in "$dmg"/SpectraSpace_*.dmg; do
        [ -e "$f" ] || continue
        if [ -z "$newest" ] || [ "$f" -nt "$newest" ]; then newest=$f; fi
      done
      for f in "$dmg"/*.dmg; do
        [ -e "$f" ] || continue
        if [ "$f" = "$newest" ]; then keep "$f" "latest DMG"; else add all "$f" "older DMG"; fi
      done
    fi
    # Compiled crates and build-script output: regenerable, but a full rebuild
    for dir in build deps .fingerprint examples; do
      [ -e "$profile/$dir" ] || continue
      if [ "$DEEP" = 1 ]; then
        add all "$profile/$dir" "Cargo build cache (full rebuild next time)"
      else
        DEEP_KB=$((DEEP_KB + $(size_kb "$profile/$dir")))
      fi
    done
  done < <(find "$TARGET" -maxdepth 3 -type d -name .fingerprint)
fi

# Vite's build output, rewritten by every build
add all "$ROOT/dist" "Vite build output"

# Test reports, rewritten by every run
add all "$ROOT/coverage" "unit test coverage report"
add all "$ROOT/e2e-report" "Playwright HTML report"
add all "$ROOT/e2e-results.json" "Playwright JSON report"
add all "$ROOT/test-results" "Playwright failure traces"

# Temp folders that an interrupted release left behind. release.sh writes its PID
# into the folder; one whose release is still running is left alone.
for d in "$TMP_ROOT"/spectraspace-release.*; do
  [ -e "$d" ] || continue
  pid=$(cat "$d/release.pid" 2>/dev/null || true)
  if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
    review "$d" "temp folder of a release that is running now"
  else
    add all "$d" "temp folder of an interrupted release"
  fi
done

# Temporary files from past tasks, except patches, .env files and git checkouts
# (at any depth), which may hold work or settings that exist nowhere else
scratch_items() {   # <checkout>
  local dir=$1 f precious
  if [ -L "$dir/scratch" ]; then
    review "$dir/scratch" "scratch/ is a symlink, so it may lead out of this project"
    return 0
  fi
  for f in "$dir"/scratch/* "$dir"/scratch/.[!.]*; do
    [ -e "$f" ] || continue
    if ! precious=$(find "$f" \( -name '*.patch' -o -name '*.diff' -o -name '.env*' -o -name .git \) -print -quit 2>/dev/null); then
      review "$f" "in scratch/, couldn't be checked for work worth keeping"
    elif [ -n "$precious" ]; then
      review "$f" "in scratch/, holds ${precious#"$f"/}: may be the only copy of some work"
    elif [ "$dir" != "$ROOT" ] && ! idle "$f"; then
      keep "$f" "written to in the last hour: another task may be using it"
    else
      add all "$f" "temporary file"
    fi
  done
}
scratch_items "$ROOT"

# Other worktrees (.worktrees/*/): the same build output and reports as above, plus
# node_modules with --deep. Only paths git ignores and tracks nothing in, never
# through a symlink, and nothing written to in the last hour (another task may be
# building there). The worktrees themselves are only listed, never deleted.
wt_add() {   # <worktree> <path> <reason>
  local wt=$1 p=$2 parent
  [ -e "$p" ] && [ ! -L "$p" ] || return 0
  parent=$(cd "$(dirname "$p")" 2>/dev/null && pwd -P) || return 0
  case "$parent/" in "$wt"/*) ;; *) return 0 ;; esac
  git -C "$wt" check-ignore -q -- "$p" 2>/dev/null || { review "$p" "not git-ignored in its worktree"; return 0; }
  [ -z "$(git -C "$wt" ls-files -- "$p" 2>/dev/null | head -n 1)" ] || { review "$p" "holds tracked files"; return 0; }
  if idle "$p"; then add all "$p" "$3"; else keep "$p" "written to in the last hour: another task may be using it"; fi
}
for wt in "$ROOT"/.worktrees/*; do
  [ -d "$wt" ] && [ ! -L "$wt" ] || continue
  wt_add "$wt" "$wt/src-tauri/target" "worktree Cargo build"
  wt_add "$wt" "$wt/dist" "worktree Vite build output"
  for r in coverage e2e-report e2e-results.json test-results; do wt_add "$wt" "$wt/$r" "worktree test report"; done
  if [ -e "$wt/node_modules" ]; then
    if [ "$DEEP" = 1 ]; then wt_add "$wt" "$wt/node_modules" "worktree npm packages (npm ci next time)"
    else DEEP_KB=$((DEEP_KB + $(size_kb "$wt/node_modules"))); fi
  fi
  scratch_items "$wt"
  branch=$(git -C "$wt" branch --show-current 2>/dev/null || true)
  dirty=$(git -C "$wt" status --porcelain 2>/dev/null | wc -l | tr -d ' ' || true)
  review "$wt" "worktree on ${branch:-detached HEAD}, $dirty uncommitted change(s): git worktree remove once merged"
done

# Claude's temporary folders for this project (symlinks are skipped by owned)
for d in "$HOME"/claude-tmp/spectra-space-*; do
  [ -e "$d" ] && [ ! -L "$d" ] || continue
  if idle "$d"; then add all "$d" "Claude temp folder for this project"
  else keep "$d" "written to in the last hour: another task may be using it"; fi
done

# WebKit caches from running the app unbundled (tauri dev) and under its old name.
# The installed app's own cache, com.wwarby.spectraspace, stays.
add all "$CACHES/SpectraSpace" "WebKit cache of dev builds"
add all "$CACHES/spectra-space" "WebKit cache from the app's old name"

if [ -d "$ROOT/node_modules" ]; then
  if [ "$DEEP" = 1 ]; then
    add all "$ROOT/node_modules" "npm packages (npm ci next time)"
  else
    DEEP_KB=$((DEEP_KB + $(size_kb "$ROOT/node_modules")))
  fi
fi

review "$ROOT/website" "leftovers of the old Next.js website (node_modules, .next), no longer in git"
review "$CACHES/tauri-app" "WebKit cache of an app named tauri-app: may belong to another Tauri project"
if [ -n "$SIMS" ]; then
  while read -r line; do
    line=$(echo "$line" | sed 's/^ *//')
    case $line in *"(Booted)"*) ;; *) REVIEW="$REVIEW|simulator $line, made for this project"$'\n' ;; esac
  done <<< "$SIMS"
fi

# Report
total=0
if [ "$APPLY" = 1 ]; then echo "Will delete (deleting now):"; else echo "Will delete (dry run: add --apply):"; fi
if [ -z "$ITEMS" ]; then
  echo "  nothing"
else
  while IFS='|' read -r kind path reason; do
    [ -n "$path" ] || continue
    kb=$(size_kb "$path")
    total=$((total + kb))
    label=$(show "$path")
    [ "$kind" = contents ] && label="$label/ (contents)"
    printf "  %10s  %-58s %s\n" "$(human "$kb")" "$label" "$reason"
  done <<< "$ITEMS"
  printf "  %10s  total\n" "$(human "$total")"
fi
booted=$(echo "$SIMS" | grep "(Booted)" || true)
[ -n "$booted" ] && echo "  Shut down booted simulators:" && echo "$booted" | sed 's/^ */    /'

if [ "$DEEP" = 0 ] && [ "$DEEP_KB" -gt 0 ]; then
  echo
  echo "Cargo's build cache and node_modules take $(human "$DEEP_KB") more. Add --deep to include them;"
  echo "the latest app and DMG stay, but the next build needs npm ci and compiles every crate again."
fi

if [ -n "$REVIEW" ]; then
  echo
  echo "Needs your call (never deleted by this script):"
  while IFS='|' read -r path reason; do
    [ -n "$path$reason" ] || continue
    if [ -n "$path" ]; then
      printf "  %10s  %-58s %s\n" "$(human "$(size_kb "$path")")" "$(show "$path")" "$reason"
    else
      echo "              $reason"
    fi
  done <<< "$REVIEW"
fi

if [ -n "$KEEP" ]; then
  echo
  echo "Keeping:"
  while IFS='|' read -r path reason; do
    [ -n "$path" ] || continue
    printf "  %10s  %-58s %s\n" "$(human "$(size_kb "$path")")" "$(show "$path")" "$reason"
  done <<< "$KEEP"
fi

if [ -n "$BUSY" ]; then
  echo
  echo "Running now in this project:"
  printf "%s" "$BUSY"
  if [ "$APPLY" = 1 ]; then
    echo "Stop these first. Nothing was deleted." >&2
    exit 1
  fi
fi

echo
before=$(free_kb)
if [ "$APPLY" = 1 ]; then
  if [ -n "$ITEMS" ]; then
    while IFS='|' read -r kind path _; do
      [ -n "$path" ] && [ -e "$path" ] || continue
      owned "$path" || continue
      if [ "$kind" = contents ]; then
        find "$path" -mindepth 1 -maxdepth 1 -exec rm -rf {} +
      else
        rm -rf "$path"
      fi
    done <<< "$ITEMS"
  fi
  if [ -n "$booted" ]; then
    echo "$booted" | grep -oE '[0-9A-F-]{36}' | while read -r udid; do xcrun simctl shutdown "$udid"; done
  fi
  after=$(free_kb)
  echo "Freed $(human $((after > before ? after - before : 0))). Free space on the disk: $(human "$after")."
else
  echo "Free space on the disk: $(human "$before"). Run scripts/clean.sh --apply to delete the items above."
fi
