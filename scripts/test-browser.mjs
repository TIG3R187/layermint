import { spawn } from "node:child_process";
import path from "node:path";
import { startPreview } from "./serve.mjs";

const server = await startPreview(4173);
const child = spawn(
  process.execPath,
  [
    path.resolve(
      import.meta.dirname,
      "../node_modules/@playwright/test/cli.js",
    ),
    "test",
    ...process.argv.slice(2),
  ],
  { stdio: "inherit", env: process.env },
);
function close() {
  server.closeAllConnections();
  server.close();
}
child.on("error", (error) => {
  console.error(error.message);
  close();
  process.exitCode = 1;
});
child.on("exit", (code) => {
  close();
  process.exitCode = code ?? 1;
});
process.on("SIGINT", () => {
  child.kill();
  close();
});
process.on("SIGTERM", () => {
  child.kill();
  close();
});
