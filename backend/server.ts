import { createServer } from "http"
import next from "next"
import { Server } from "socket.io"
import { registerChat } from "./chat"
import { registerDraw } from "./draw"
import { registerDm } from "./dm"
import { registerVc } from "./vc"
import { PeerServer } from "peer"
import * as fs from 'fs'
import * as readline from 'readline'
const mysql = require('mysql2/promise')

main()

async function getFirstLine(pathToFile: string): Promise<string> {
  const readable = fs.createReadStream(pathToFile);
  const reader = readline.createInterface({ input: readable });
  const line = await new Promise((resolve) => {
    reader.on('line', (line) => {
      reader.close();
      resolve(line);
    });
  });
  readable.close();
  return line as string;
}

async function main() {
  var hostname = "0.0.0.0"
  const dev = process.env.NODE_ENV !== "production"
  if (dev) hostname = "0.0.0.0"
  const port = 3000
  const app = next({ dev, hostname, port })
  const handle = app.getRequestHandler()
  const httpServer = createServer((req, res) => {
    handle(req, res)
  })
  const socketOptions = {
    rememberTransport: false,
    transports: ["websocket" as const],
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  }
  // opts, callback
  PeerServer({
    port: 3001,
    path: "/",
  })
  console.log("PeerServer: ", PeerServer)
  const io_chat = new Server(httpServer, {
    ...socketOptions,
    path: "/socketio_chat/",
  })
  const io_draw = new Server(httpServer, {
    ...socketOptions,
    path: "/socketio_draw/",
  })
  const io_dm = new Server(httpServer, {
    ...socketOptions,
    path: "/socketio_dm/",
  })
  const io_vc = new Server(httpServer, {
    ...socketOptions,
    path: "/socketio_vc/",
  })

  var drawPass = ""
  var chatPass = ""

  if (process.env.DOCKER_ENV === "false") {
    if (!process.env.DRAW_DATABASE_PASSWORD) return
    if (!process.env.CHAT_DATABASE_PASSWORD) return
    drawPass = process.env.DRAW_DATABASE_PASSWORD
    chatPass = process.env.CHAT_DATABASE_PASSWORD
  } else {
    drawPass = await getFirstLine('/run/secrets/draw-password')
    chatPass = await getFirstLine('/run/secrets/chat-password')
  }

  const connectionDraw = await databaseSetup(
    process.env.HOSTNAME as string,
    process.env.DRAW_DATABASE_DB as string,
    process.env.DRAW_DATABASE_USER as string,
    drawPass
  )
  const connectionChat = await databaseSetup(
    process.env.HOSTNAME as string,
    process.env.CHAT_DATABASE_DB as string,
    process.env.CHAT_DATABASE_USER as string,
    chatPass
  )

  registerChat(io_chat, connectionChat)
  registerDraw(io_draw, connectionDraw)
  registerDm(io_dm)
  registerVc(io_vc)

  async function start() {
    await app.prepare().then(() => {
      httpServer.listen(port, hostname)

      console.log(
        `> Server listening at http://${hostname}:${port} as ${
          dev ? 'development' : process.env.NODE_ENV
        }`
      )
    })
  }

  start().catch((error) => {
    console.error("Failed to start server:", error)
    process.exit(1)
  })
}

async function databaseSetup(
  host: string,
  database: string,
  username: string,
  password: string,
) {
  try {
    const databaseMode = process.env.DATABASE_MODE_ENV
    if (databaseMode === "false") return false

    console.log(
      "database: ", database,
      " username: ", username,
      " password: ", password
    )

    const connection = await mysql.createPool({
        host: host,              // default host for mysql
        port: 3306,              // default port for mysql is 3306
        database: database,      // database from which we want to connect our node application
        user: username,          // username of the mysql connection
        password: password,       // password of the mysql connection
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
    })

    //console.log(connection)
    return connection
  } catch (err) {
    console.log(err)
  }
}
