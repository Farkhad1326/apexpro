import { execFileSync } from "node:child_process";
export default function teardown() {
  execFileSync(
    process.execPath,
    [
      "--conditions=react-server",
      "--import=tsx",
      "scripts/catalog-e2e-cleanup.ts",
    ],
    { stdio: "inherit", windowsHide: true },
  );
}
