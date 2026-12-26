import { spawn } from "node:child_process";
const proc = spawn(
  "npm",
  ["run", process.argv.includes("--production") ? "start" : "dev"],
  { stdio: "inherit", env: { ...process.env, ERP_LOCAL: "1" } },
);
proc.on("exit", (code) => process.exit(code || 0));
