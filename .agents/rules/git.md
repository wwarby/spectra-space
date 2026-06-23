# Git, Pull Requests & Deployment Rules

- **Feature Branches**: Always create feature branches named `feature/feature-name` or `fix/fix-name`.
- **Conventional Commits**: Always use conventional commit messages (e.g. `feat:`, `fix:`, `refactor:`, `docs:`).
- **Never Release Without Permission**: DO NOT perform git commits, pushes, PR creations, merges, or releases until the user writes an explicit chat message confirming approval. Never execute a release without explicit user permission.
- **Pull Request Creation**: Raise pull requests using `gh pr create`. Show the user a link to the PR with a one-line, very succinct summary of what's in it.
- **Pull Request Merging**: The agent is responsible for merging the PR (`gh pr merge <id> --merge --delete-branch`) and closing it. Do not push directly to main.
- **Vercel Deployments**: Handled automatically on merge by GitHub integration. Do not run manual `vercel deploy` commands.
