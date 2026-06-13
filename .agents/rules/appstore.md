# App Store Connect & Billing Rules

- App ID: `6779937344` (SpectraSpace)
- Subscription ID: `6779937606`
- API credentials: Issuer ID `69a6de6e-53e0-47e3-e053-5b8c7c11a4d1`, Key ID `H4THVVDRTA`.
- Pricing: Query Apple iTunes Lookup API (`https://itunes.apple.com/lookup?id=6779937344`) to fetch dynamic storefront price localization.
- **TestFlight Deployment**:
  - ALWAYS ask the user if they want to deploy a new build to TestFlight AT THE SAME TIME as asking for permission/approval to create a Pull Request (PR).
  - If the user says yes to TestFlight, ensure the version is bumped/correct BEFORE raising the PR, so that the deployment runs cleanly after the PR is merged.
  - After the PR is merged, execute the deployment script: `./scripts/deploy_testflight.sh`.
