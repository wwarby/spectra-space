#!/usr/bin/env python3
import os
import sys
import re
import json
import subprocess
import argparse
from datetime import datetime

def to_semver(user_version):
    # Now user_version is already SemVer compliant (yyyy.m.rev)
    # e.g., "2026.6.0" or "2026.6.0-beta"
    parts = user_version.split('-')
    base = parts[0]
    
    subparts = base.split('.')
    if len(subparts) != 3:
        raise ValueError(f"User version {user_version} must have exactly 3 parts (yyyy.m.rev)")
    
    # Ensure they are valid integers
    try:
        [int(x) for x in subparts]
    except ValueError:
        raise ValueError(f"User version {user_version} parts must be numeric integers")
        
    return user_version

def to_user_version(semver):
    # User version is identical to semver version (yyyy.m.rev)
    return semver

def get_current_version():
    with open("package.json", "r") as f:
        data = json.load(f)
    return data.get("version", "0.1.0")

def get_tags():
    try:
        output = subprocess.check_output(["git", "tag"], stderr=subprocess.DEVNULL).decode("utf-8")
        return [t.strip() for t in output.split('\n') if t.strip()]
    except Exception:
        return []

def get_next_version_robust():
    today = datetime.now()
    yyyy = today.year
    m = today.month
    prefix = f"{yyyy}.{m}."
    
    highest_rev = 0
    
    # Check package.json version
    current_semver = get_current_version()
    if current_semver.startswith(prefix):
        # Extract revision number
        # e.g. "2026.6.1-beta" -> base "2026.6.1" -> rev "1"
        base_version = current_semver.split('-')[0]
        try:
            highest_rev = max(highest_rev, int(base_version.split('.')[-1]))
        except ValueError:
            pass
        
    # Check git tags
    for tag in get_tags():
        t = tag[1:] if tag.startswith('v') else tag
        if t.startswith(prefix):
            base_version = t.split('-')[0]
            try:
                highest_rev = max(highest_rev, int(base_version.split('.')[-1]))
            except ValueError:
                pass
                
    next_rev = highest_rev + 1
    return f"{prefix}{next_rev}"

def get_last_release_commit():
    tags = get_tags()
    if tags:
        try:
            latest_tag = subprocess.check_output(["git", "describe", "--tags", "--abbrev=0"]).decode("utf-8").strip()
            return latest_tag
        except Exception:
            pass
            
    try:
        git_log = subprocess.check_output(["git", "log", "--grep=bump version to", "--pretty=format:%H", "-n", "1"]).decode("utf-8").strip()
        if git_log:
            return git_log
    except Exception:
        pass
        
    return None

def get_commits_since_last_release(last_commit):
    try:
        log = subprocess.check_output(["git", "log", f"{last_commit}..HEAD", "--oneline"]).decode("utf-8").strip()
        return log
    except Exception as e:
        return f"Error getting commits since {last_commit}: {e}"

def get_commits_fallback():
    try:
        log = subprocess.check_output(["git", "log", "--oneline", "-n", "30"]).decode("utf-8").strip()
        return log
    except Exception as e:
        return f"Error getting fallback commits: {e}"

def cmd_prepare(args):
    print("==================================================")
    print("🔎 Analyzing Git History for Release Preparation")
    print("==================================================")
    
    current_version = get_current_version()
    current_user_version = to_user_version(current_version)
    next_version = get_next_version_robust()
    
    print(f"Current Config Version: {current_version} (User-facing: {current_user_version})")
    print(f"Suggested Next Version: {next_version}")
    
    last_commit = get_last_release_commit()
    if last_commit:
        print(f"Found Previous Release Point: {last_commit}")
        print("\n--- Commits Since Last Release ---")
        commits = get_commits_since_last_release(last_commit)
        print(commits if commits else "No new commits found.")
    else:
        print("Previous Release Point: Not found (No tags or 'bump version to' commits).")
        print("\n--- Recent Commits (Fallback) ---")
        print(get_commits_fallback())
        
    print("\n==================================================")
    print("💡 Next Steps for Agent:")
    print("1. Ask user for release details:")
    print("   - Target: appstore, direct, or both")
    print("   - Beta: yes or no")
    print("2. Formulate English changelog (marketing description + bullets) based on commits.")
    print("3. Translate to all 60 languages using LLM.")
    print("4. Save the translated content to 'scratch/release_draft.json'")
    print("5. Run: python3 scripts/prepare_release.py apply")
    print("==================================================")

def cmd_apply(args):
    draft_path = args.draft
    if not os.path.exists(draft_path):
        print(f"Error: Draft JSON not found at {draft_path}")
        sys.exit(1)
        
    with open(draft_path, "r") as f:
        draft = json.load(f)
        
    version = draft.get("version")
    target = draft.get("target") # appstore, direct, both
    is_beta = draft.get("beta", False)
    changelog = draft.get("changelog", {})
    
    if not version:
        print("Error: 'version' is required in draft JSON")
        sys.exit(1)
        
    # Validate version format
    try:
        semver_version = to_semver(version)
    except ValueError as e:
        print(f"Error: {e}")
        sys.exit(1)
        
    print(f"Applying release version: {version} (mapped SemVer: {semver_version})")
    print(f"Release target: {target}, Beta: {is_beta}")
    
    # 1. Read current version (old version)
    old_semver = get_current_version()
    old_user = to_user_version(old_semver)
    
    # We don't want to archive if old version is already the same as the new version
    should_archive = (old_semver != semver_version)
    
    if should_archive:
        print(f"Archiving old version: {old_user} (SemVer: {old_semver})")
        
        # Prepend old version to PREVIOUS_VERSIONS in ChangelogPage.jsx
        changelog_page_path = "website/app/components/pages/ChangelogPage/ChangelogPage.jsx"
        if os.path.exists(changelog_page_path):
            with open(changelog_page_path, "r") as f:
                content = f.read()
                
            updated = False
            
            pattern = r"const PREVIOUS_VERSIONS = \[(.*?)\];"
            match = re.search(pattern, content)
            if match:
                items_str = match.group(1).strip()
                existing_items = [item.strip().strip('"').strip("'") for item in items_str.split(',') if item.strip()]
                
                if old_user not in existing_items:
                    existing_items.insert(0, old_user)
                    
                new_items_str = ", ".join([f'"{item}"' for item in existing_items])
                content = re.sub(pattern, f"const PREVIOUS_VERSIONS = [{new_items_str}];", content)
                updated = True
                print("✓ Updated PREVIOUS_VERSIONS in ChangelogPage.jsx")
            else:
                print("⚠️ Warning: Could not find PREVIOUS_VERSIONS array in ChangelogPage.jsx")
                
            # Update VERSIONS_WITH_DMG in ChangelogPage.jsx
            if target in ["direct", "both"]:
                dmg_pattern = r"const VERSIONS_WITH_DMG = \[(.*?)\];"
                dmg_match = re.search(dmg_pattern, content)
                if dmg_match:
                    dmg_items_str = dmg_match.group(1).strip()
                    existing_dmg_items = [item.strip().strip('"').strip("'") for item in dmg_items_str.split(',') if item.strip()]
                    
                    if version not in existing_dmg_items:
                        existing_dmg_items.insert(0, version)
                        
                    new_dmg_items_str = ", ".join([f'"{item}"' for item in existing_dmg_items])
                    content = re.sub(dmg_pattern, f"const VERSIONS_WITH_DMG = [{new_dmg_items_str}];", content)
                    updated = True
                    print("✓ Updated VERSIONS_WITH_DMG in ChangelogPage.jsx")
                else:
                    print("⚠️ Warning: Could not find VERSIONS_WITH_DMG array in ChangelogPage.jsx")
            
            if updated:
                with open(changelog_page_path, "w") as f:
                    f.write(content)
        else:
            print("⚠️ Warning: ChangelogPage.jsx not found")
            
        # Update 60 locale JSON files with archived keys and new latest keys
        locales_dir = "website/src/locales"
        if os.path.exists(locales_dir):
            old_ver_key = old_user.replace('.', '_').replace('-', '_')
            
            for file_name in os.listdir(locales_dir):
                if not file_name.endswith(".json"):
                    continue
                file_path = os.path.join(locales_dir, file_name)
                lang = file_name.replace(".json", "")
                
                with open(file_path, "r") as f:
                    try:
                        locale_data = json.load(f)
                    except Exception as e:
                        print(f"Error parsing {file_path}: {e}")
                        continue
                
                # Archive old keys
                archive_keys = [
                    "changelog_badge",
                    "changelog_version_title",
                    "changelog_version_date",
                    "changelog_version_desc",
                    "changelog_version_bullet_1",
                    "changelog_version_bullet_2",
                    "changelog_version_bullet_3",
                    "changelog_version_bullet_4"
                ]
                
                for key in archive_keys:
                    if key in locale_data:
                        locale_data[f"{key}_v{old_ver_key}"] = locale_data[key]
                
                # Populate new latest keys
                lang_changelog = changelog.get(lang, changelog.get("en", {}))
                
                locale_data["changelog_badge"] = lang_changelog.get("badge", "Update")
                locale_data["changelog_version_title"] = lang_changelog.get("title", f"v{version}")
                locale_data["changelog_version_date"] = lang_changelog.get("date", datetime.now().strftime("%B %d, %Y"))
                locale_data["changelog_version_desc"] = lang_changelog.get("desc", "")
                locale_data["changelog_version_bullet_1"] = lang_changelog.get("bullet_1", "")
                locale_data["changelog_version_bullet_2"] = lang_changelog.get("bullet_2", "")
                locale_data["changelog_version_bullet_3"] = lang_changelog.get("bullet_3", "")
                locale_data["changelog_version_bullet_4"] = lang_changelog.get("bullet_4", "")
                
                with open(file_path, "w") as f:
                    json.dump(locale_data, f, indent=2, ensure_ascii=False)
                    f.write('\n')
            print("✓ Updated and archived keys in all 60 translation files")
        else:
            print("⚠️ Warning: Locales directory not found")
            
    # 2. Update config file versions
    if os.path.exists("package.json"):
        with open("package.json", "r") as f:
            data = json.load(f)
        data["version"] = semver_version
        with open("package.json", "w") as f:
            json.dump(data, f, indent=2)
            f.write('\n')
        print("✓ Updated package.json version")
        
    tauri_conf_path = "src-tauri/tauri.conf.json"
    if os.path.exists(tauri_conf_path):
        with open(tauri_conf_path, "r") as f:
            data = json.load(f)
        data["version"] = semver_version
        with open(tauri_conf_path, "w") as f:
            json.dump(data, f, indent=2)
            f.write('\n')
        print("✓ Updated src-tauri/tauri.conf.json version")
        
    cargo_toml_path = "src-tauri/Cargo.toml"
    if os.path.exists(cargo_toml_path):
        with open(cargo_toml_path, "r") as f:
            lines = f.readlines()
        
        in_package = False
        for i, line in enumerate(lines):
            if line.strip() == "[package]":
                in_package = True
            elif line.strip().startswith("[") and line.strip() != "[package]":
                in_package = False
                
            if in_package and line.strip().startswith("version ="):
                lines[i] = f'version = "{semver_version}"\n'
                break
                
        with open(cargo_toml_path, "w") as f:
            f.writelines(lines)
        print("✓ Updated src-tauri/Cargo.toml version")
        
    # 3. Update package-lock.json
    print("Updating package-lock.json...")
    try:
        subprocess.check_call(["npm", "install", "--package-lock-only"])
        print("✓ Updated package-lock.json")
    except Exception as e:
        print(f"⚠️ Warning: Failed to update package-lock.json: {e}")
        
    print(f"\n🎉 Successfully prepared release {version}!")
    print(f"Review and stage your changes, then ask the user to commit and push.")

def main():
    parser = argparse.ArgumentParser(description="SpectraSpace Release Preparation Tool")
    subparsers = parser.add_subparsers(dest="command")
    
    subparsers.add_parser("prepare", help="Analyze git history and calculate version number")
    
    apply_parser = subparsers.add_parser("apply", help="Apply version bump and translated changelogs")
    apply_parser.add_argument("--draft", default="scratch/release_draft.json", help="Path to release draft JSON file")
    
    args = parser.parse_args()
    
    if not args.command:
        cmd_prepare(args)
    elif args.command == "prepare":
        cmd_prepare(args)
    elif args.command == "apply":
        cmd_apply(args)

if __name__ == "__main__":
    main()