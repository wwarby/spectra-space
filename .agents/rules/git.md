# Git & Workflow Rules

- Branching: Always use feature branches. Never commit directly to `main`.
- PR Workflow:
  - Commit changes to feature branch and push to origin.
  - Create the Pull Request using `gh pr create --title ... --body ...`.
  - Do not delegate PR creation to the user; the agent is responsible for creating, merging, and closing PRs.
  - Merge the PR using `gh pr merge <id> --merge --delete-branch`.
- Deployment:
  - Vercel deployments are handled automatically by GitHub integration when changes are merged into main. Do NOT run manual CLI deployment commands.
