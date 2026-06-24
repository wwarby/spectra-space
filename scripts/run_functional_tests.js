import { execSync } from 'child_process';

console.log("Running all functional test suites...");

try {
  console.log("\n--- Part 1: Welcome Tests ---");
  execSync('node scripts/tests_welcome.js', { stdio: 'inherit' });

  console.log("\n--- Part 2: About Tests ---");
  execSync('node scripts/tests_about.js', { stdio: 'inherit' });

  console.log("\n--- Part 3: Scanning Screen Tests ---");
  execSync('node scripts/tests_scanning_screen.js', { stdio: 'inherit' });

  console.log("\n--- Part 4: Column View Tests ---");
  execSync('node scripts/tests_column_view.js', { stdio: 'inherit' });

  console.log("\n--- Part 5: Column View with Real Filesystem Tests ---");
  execSync('node scripts/tests_column_view_real_fs.js', { stdio: 'inherit' });

  console.log("\n--- Part 6: List View Tests ---");
  execSync('node scripts/tests_list_view.js', { stdio: 'inherit' });

  console.log("\n--- Part 7: Sandbox Deletion Tooltip Tests ---");
  execSync('node scripts/tests_sandbox_deletion.js', { stdio: 'inherit' });

  console.log("\n--- Part 8: Duplicate Finder Slider Tests ---");
  execSync('node scripts/tests_duplicate_slider.js', { stdio: 'inherit' });

  console.log("\n--- Part 9: Auto-Update Tests ---");
  execSync('node scripts/tests_autoupdate.js', { stdio: 'inherit' });

  console.log("\n--- Part 10: Settings Tests ---");
  execSync('node scripts/tests_settings.js', { stdio: 'inherit' });

  console.log("\n--- Part 11: Upgrade Modal Tests ---");
  execSync('node scripts/tests_upgrade_modal.js', { stdio: 'inherit' });

  console.log("\n--- Part 12: Treemap View Tests ---");
  execSync('node scripts/tests_treemap_view.js', { stdio: 'inherit' });

  console.log("\n--- Part 13: Sunburst View Tests ---");
  execSync('node scripts/tests_sunburst_view.js', { stdio: 'inherit' });

  console.log("\n==================================================");
  console.log("🎉 All 13 functional test suites completed successfully!");
  console.log("==================================================");
  process.exit(0);
} catch (err) {
  console.error("\n✗ One or more test suites failed!");
  console.log("==================================================");
  process.exit(1);
}