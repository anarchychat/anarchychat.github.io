import { spawn } from "node:child_process"
const prod = process.env.NODE_ENV === 'production'

spawn("./node_modules/.bin/tsx", ["backend/server.ts"], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: prod ? "production" : "development",
    DOCKER_ENV: "true",
  },
})