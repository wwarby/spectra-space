# Testing Rules

- Keep the documented functional test plan (`docs/functional_testing_plan.md`) and the test implementation (`scripts/run_functional_tests.js`) in sync whenever functional test changes are requested.
- Ensure all E2E functional test scenarios are clearly documented in the plan and fully implemented in the Playwright suite.
- Before compiling the application (including for production, distribution, or TestFlight release), you must run every unit test (`npm run test`) and functional/E2E test (`npm run test:functional`) and ensure they all pass (are green).
