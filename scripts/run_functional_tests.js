import { execSync } from 'child_process';

console.log("Running all functional test suites...");

try {
  console.log("\n--- Part 1: UI & Dummy Data Tests ---");
  execSync('node scripts/tests_dummy_data.js', { stdio: 'inherit' });

  console.log("\n--- Part 2: Real Filesystem Tests ---");
  execSync('node scripts/tests_real_fs.js', { stdio: 'inherit' });

  console.log("\n==================================================");
  console.log("🎉 All functional test suites completed successfully!");
  console.log("==================================================");
  process.exit(0);
} catch (err) {
  console.error("\n✗ One or more test suites failed!");
  console.log("==================================================");
  process.exit(1);
}
