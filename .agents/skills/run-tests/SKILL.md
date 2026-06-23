---
name: run-tests
description: How to run functional tests and format a clean text-colored summary.
---

# Running Functional Tests and Summarizing Results

This skill describes how to execute the functional test suite and format the output summary.

## Execution Command

To run the full functional test suite:

```bash
npm run test:functional
```

## Summary Template

After the test run completes, output a summary in the following markdown template.

### Constraints:
1. Do not use any emojis in the summary.
2. Do not include the test file names (e.g. `tests_column_view.js`).
3. Do not include a "Status" column.
4. Use HTML text coloring (`<span style="color: green">` / `<span style="color: red">`) to highlight success and failure counts and overall results.

### Template Example (Success Case):

```markdown
### Functional Test Summary

Suite | Passed | Failed
--- | --- | ---
Welcome | 3 | 0
About | 1 | 0
Column View | 20 | 0
Column View with Real Filesystem | 7 | 0
List View | 28 | 0
Sandbox Deletion Tooltip | 5 | 0
Duplicate Finder Slider | 4 | 0
Auto-Update | 5 | 0
**Total** | **73** | **0**

- **Duration**: 1m 28s
- **Result**: <span style="color: green">Success</span>
```

### Template Example (Failure Case):

```markdown
### Functional Test Summary

Suite | Passed | Failed
--- | --- | ---
Welcome | 3 | 0
About | 1 | 0
Column View | 20 | 0
Column View with Real Filesystem | 7 | 0
List View | 27 | <span style="color: red">1</span>
Sandbox Deletion Tooltip | 5 | 0
Duplicate Finder Slider | 4 | 0
Auto-Update | 5 | 0
**Total** | **72** | **<span style="color: red">1</span>**

- **Duration**: 1m 32s
- **Result**: <span style="color: red">Failed</span>

**Failure Details**:
- **List View**: Scenario "Up/Down Arrow selection navigation" failed because assertion failed (Down arrow should select next row).
```
