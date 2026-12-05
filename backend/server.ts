import { createServer } from "http"
import next from "next"
import { Server } from "socket.io"
import { registerChat } from "./chat"
import { registerDraw } from "./draw"
import { registerDm } from "./dm"
import { registerVc } from "./vc"
import { PeerServer } from "peer"
const mysql = require('mysql2/promise')

main()

async function main() {
  var hostname = "0.0.0.0"
  const dev = process.env.NODE_ENV !== "production"
  if (dev) hostname = "127.0.0.1"
  const port = 3000
  const app = next({ dev, hostname, port })
  const handle = app.getRequestHandler()
  const httpServer = createServer((req, res) => {
    handle(req, res)
  })
  const socketOptions = {  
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
  const connectionDraw = await databaseSetup(
    process.env.DRAW_DATABASE_DB as string,
    process.env.DRAW_DATABASE_USER as string,
    process.env.DRAW_DATABASE_PASSWORD as string
  )
  const connectionChat = await databaseSetup(
    process.env.CHAT_DATABASE_DB as string,
    process.env.CHAT_DATABASE_USER as string,
    process.env.CHAT_DATABASE_PASSWORD as string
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
  database: string,
  username: string,
  password: string,
) {
  const databaseMode = process.env.DATABASE_MODE_ENV 
  if (databaseMode === "false") return false

//  const host = process.env.DATABASE_HOST
//  const database = process.env.DATABASE_DB
//  const username = process.env.DATABASE_USER
//  const password = process.env.DATABASE_PASSWORD 

  console.log("username: ", username, " password: ", password)

  const connection = await mysql.createConnection({
      // host: host,     // host for connection
      port: 3306,            // default port for mysql is 3306
      database: database,      // database from which we want to connect our node application
      user: username,          // username of the mysql connection
      password: password       // password of the mysql connection
  })

  return connection
}
