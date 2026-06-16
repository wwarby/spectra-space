# SpectraSpace

A high-performance, native macOS disk space visualizer and inspector. SpectraSpace allows users to quickly scan their local storage directories, view a beautiful breakdown of space usage, and find large files or directories that can be cleaned up to reclaim storage.

---

## Architecture

SpectraSpace is built as a hybrid desktop application combining a blazing-fast native backend with a modern, highly-polished web frontend:

```mermaid
graph TD
    A[macOS Desktop App] --> B[Tauri v2 Core]
    B --> C[Rust Backend - Native Disk Scanner]
    B --> D[React + Vite Frontend - UI / Visuals]
    E[Marketing & Support Site] --> F[Next.js App Router]
```

### 1. Desktop Application (`src` & `src-tauri`)
* **Backend (Rust + Tauri v2):** Handles disk traversal, file size calculations, metadata queries, and native macOS APIs at near-instant speed.
* **Frontend (React + Vite + CSS Modules):** A sleek dark-themed dashboard featuring interactive storage breakdowns, animations, and charts.

### 2. Marketing Website (`website`)
* **Next.js App Router:** High-performance static site generation (SSG) supporting 60+ localized languages, SEO optimization, and automated deployments.

---

## Folder Structure

```
.
├── .agents/                 # Antigravity rules, skills, and configuration
├── src/                     # React + Vite desktop frontend application
├── src-tauri/               # Rust Tauri backend (configuration, Cargo.toml, src/main.rs)
│   ├── src/                 # Native scanner implementation
│   └── tauri.conf.json      # Tauri settings (permissions, build targets, entitlements)
├── website/                 # Next.js App Router marketing site
│   ├── app/                 # Next.js App pages, assets, and i18n configurations
│   └── next.config.js       # Next.js & Webpack configurations
├── package.json             # Root dependencies and script helpers
└── README.md                # Project documentation
```

---

## Local Development Setup

Ensure you have [Rust / Cargo](https://rustup.rs/) and [Node.js](https://nodejs.org/) installed before proceeding.

### 1. Tauri Desktop App

To install dependencies and run the desktop app in development mode (with developer tools and hot-reloading active):

```bash
# Install dependencies
npm install

# Run the app locally
PATH="/opt/homebrew/Cellar/rustup/1.29.0_2/bin:$PATH" npx tauri dev
```

### 2. Marketing Website

To run the Next.js marketing and support website locally on port `3000`:

```bash
# Run the website
npm --prefix website run dev -- -p 3000
```

---

## Testing

### Unit and Integration Tests
Unit and integration tests are written using Vitest. To run them:
```bash
npm run test
```

### Functional Tests
A comprehensive suite of automated functional/E2E tests is written using Playwright. They run against the local development environment and verify full user flows, including selection logic, menu options, licensing, localization, and deletion/trash workflows.

To run the functional tests, ensure the development server is running, then execute:
```bash
npm run test:functional
```

Refer to [docs/functional_testing_plan.md](docs/functional_testing_plan.md) for the complete list of covered test scenarios and user interaction specifications.

---

## Development Guidelines

We adhere to the following workflow for all additions and bug fixes:

* **Branches:** All development must occur on dedicated branches prefixed with `feature/` or `fix/` (e.g. `feature/responsive-images` or `fix/safari-layout-bugs`). Direct commits to `main` are blocked.
* **Commits:** Commit messages must follow the [Conventional Commits](https://www.conventionalcommits.org/) format:
  * `feat:` for new features (e.g. `feat(app): add folder exclusions`)
  * `fix:` for bug fixes (e.g. `fix(website): optimize responsive image sizes`)
  * `refactor:` for code restructurings
  * `docs:` for documentation updates
* **Pull Requests:** Keep descriptions succinct, focusing on what was changed. Once approved, the branch will be automatically deleted on merge.
