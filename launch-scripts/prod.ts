import { spawn } from "node:child_process";
const prod = true

spawn("./node_modules/.bin/tsx", ["backend/server.ts"], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: prod ? "production" : "development",
    DOCKER_ENV: "false",
    DATABASE_MODE_ENV: "false",
  }
})