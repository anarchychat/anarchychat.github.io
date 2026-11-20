import { spawn } from "node:child_process";

const process = require('node:process')

const prod = false

const child = spawn("./node_modules/.bin/tsx", ["backend/server.ts"], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: prod ? "production" : "development",
  }
});

child.on("error", (error) => {
  console.error("Could not start tsx:", error);
  process.exitCode = 1;
});

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});