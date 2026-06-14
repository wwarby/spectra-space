const { execSync } = require("child_process");
const path = require("path");

const files = process.argv.slice(2);
if (files.length === 0) process.exit(0);

const relativeFiles = files.map(file => path.relative(path.join(__dirname, "../website"), file));

try {
  execSync(`npx stylelint ${relativeFiles.map(f => `"${f}"`).join(" ")}`, {
    cwd: path.join(__dirname, "../website"),
    stdio: "inherit"
  });
} catch {
  process.exit(1);
}
