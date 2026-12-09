import { spawn } from "node:child_process";

const process = require('node:process')

const prod = false

const child = spawn("./node_modules/.bin/tsx", ["backend/server.ts"], {
  stdio: "inherit",
  env: {
    ...process.env,
    NODE_ENV: prod ? "production" : "development",
    DOCKER_ENV: "false",
//    DATABASE_MODE_ENV: "false",

/* Below is for development purposes */

/* @ is application root dir */
/* Do @/db/draw-password.txt as draw */
/* Do @/db/chat-password.txt as chat */


    DATABASE_MODE_ENV: "true",
    HOSTNAME: "localhost",
    DRAW_DATABASE_DB: "drawing",
    DRAW_DATABASE_USER: "drawing",
    DRAW_DATABASE_PASSWORD: "draw",
    CHAT_DATABASE_DB: "chatting",
    CHAT_DATABASE_USER: "chatting",
    CHAT_DATABASE_PASSWORD: "chat",

  }
});

child.on("error", (error) => {
  console.error("Could not start tsx:", error);
  process.exitCode = 1;
});

child.on("exit", (code) => {
  process.exitCode = code ?? 1;
});
