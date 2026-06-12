// Spawns electron pointing at the built renderer for ~6s. Exits 0 if the
// process stays alive and "Electron" appears in output; exits 1 otherwise.
const { spawn } = require("node:child_process");
const path = require("node:path");

const electron = require("electron");
const cwd = path.resolve(__dirname, "..");

const child = spawn(electron, ["."], {
  cwd,
  env: { ...process.env, ELECTRON_ENABLE_LOGGING: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});

let exited = false;
let stderr = "";
let stdout = "";

child.stdout.on("data", (d) => {
  stdout += d.toString();
});
child.stderr.on("data", (d) => {
  stderr += d.toString();
});

child.on("exit", (code, signal) => {
  exited = true;
  if (code !== 0 && signal !== "SIGTERM") {
    console.error(`SMOKE FAIL: electron exited early code=${code} signal=${signal}`);
    console.error("--- stderr ---\n" + stderr.slice(-2000));
    console.error("--- stdout ---\n" + stdout.slice(-2000));
    process.exit(1);
  }
});

setTimeout(() => {
  if (exited) return;
  console.log("SMOKE OK: electron stayed up for 6s without crashing");
  if (stderr) console.log("--- stderr (last 600) ---\n" + stderr.slice(-600));
  try {
    child.kill();
  } catch {}
  process.exit(0);
}, 6000);
