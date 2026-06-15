# Website Rules

- Local Port: Always run the website development server on port `3000`.
- Port Conflicts: If port `3000` is in use, find and kill the process using it before launching the server.
- HMR / Webpack Errors: Next.js HMR cache often gets corrupted when files or directories are renamed, or translation files are modified frequently. If the dev server throws `[TypeError: __webpack_modules__[moduleId] is not a function]` or React server component bundler errors in the console logs, stop the server, clean the compiler cache (`rm -rf website/.next`), and restart the dev server fresh.
