# Git, Pull Requests & Deployment Rules

- **Feature Branches**: Always create feature branches named `feature/feature-name` or `fix/fix-name`.
- **Conventional Commits**: Always use conventional commit messages (e.g. `feat:`, `fix:`, `refactor:`, `docs:`).
- **Single Permission Request**: ALWAYS ask the user exactly once for permission/approval to commit, push, create a PR, merge, and (if changes touch the app codebase) deploy to TestFlight in a single unified question.
- **Unified Action**: If the user approves, proceed to execute all of these steps (commit, push, raise PR, merge, and trigger TestFlight deployment) sequentially at once without asking for any further permission.
- **Pull Request Creation**: Raise pull requests using `gh pr create`. Show the user a link to the PR with a one-line, very succinct summary of what's in it.
- **Pull Request Merging**: The agent is responsible for merging the PR (`gh pr merge <id> --merge --delete-branch`) and closing it. Do not push directly to main.
- **Vercel Deployments**: Handled automatically on merge by GitHub integration. Do not run manual `vercel deploy` commands.
