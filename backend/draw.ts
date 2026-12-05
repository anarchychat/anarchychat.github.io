import type { Server } from "socket.io"
import { Socket } from "socket.io"

const roomname = "Drawroom 1"

export async function registerDraw(io: Server, connection: any) {
  console.log("Starting draw.ts")

  interface ServerToClientEvents {
    'log': (a: { username: string, color: string, data: string }[] ) => void
    'new drawing': (a: string, b: string, c: string) => void
    'username exists': () => void
  }

  interface ClientToServerEvents {
    'log': () => void
    'new drawing': (a: string, b: string, c: string) => void
  }

  interface InterServerEvents {
    ping: () => void
  }

  interface SocketData {
    name: string
    age: number
  }

  const DRAW_LOG_LIMIT_AMNT: number = 10

  // Drawings
  const drawings: {
    username: string, 
    color: string,
    data: string
  }[] = []
  
  const usernames: string[] = []

  io.on('connection', (socket: Socket<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >) => {
    var yourUsername: string = ""

    socket.on('disconnect', () => {
      console.log("Disconnected")
      if (yourUsername != "") {
        var index = usernames.indexOf(yourUsername)
        usernames.splice(index, 1)

        console.log("Spliced")
      }
    })

    socket.on('log', async () => {
      socket.emit('log', await getDrawlog())
    })

    socket.on('new drawing', async (username: string, color: string, data: string) => {
      if (username.length > 128) return
      if (color.length > 64) return
      // (data is approx 16 MB (16,777,215))
      // in 16 MB, 1920 x 720 should fit 
      if (data.length > 16777215) return
      console.log("DRAW: LENGTH: ", data.length)

      if (checkIfUsernameExists(username, yourUsername, socket)) {
        console.log("Username already exists")
        return
      }

      if (username !== yourUsername) {
        const oldIndex = usernames.indexOf(yourUsername)

        if (oldIndex !== -1) {
          usernames.splice(oldIndex, 1)
          console.log("Spliced")
        }

        yourUsername = username
        usernames.push(username)
        console.log("Changed username")
      }

      await setupDrawlog(username, color, data)

      console.log("New drawing received: " + 
        username + ": " + data)

      io.emit('new drawing', username, color, data)
    })
  })

  function checkIfUsernameExists(username: string, yourUsername: string, socket: Socket<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >)
  :boolean {
    const exists = usernames.includes(username) && username!== yourUsername

    if (exists) {
      socket.emit('username exists')
      console.log("Function: username exists")
    }

    return exists
  }

  async function setupDrawlog(
    username: string, 
    color: string, 
    data: string
  ): Promise<void> {
    if (connection !== false) {
      await setupDrawlogDatabase(
        username,
        color,
        data,
        connection
      )
      return
    }

    drawings.push({username, color, data})

    if (drawings.length > DRAW_LOG_LIMIT_AMNT) {
      drawings.shift()
    }
  }

  async function getDrawlog(): Promise<{
    username: string,
    color: string,
    data: string
  }[]> {
    if (connection !== false) {
      return await getDrawlogDatabase()
    }

    if (drawings.length > 0) {
      return drawings
    }

    return []
  }

  async function setupDrawlogDatabase(
    username: string, 
    color: string, 
    data: string,
    connection: any
  ): Promise<void> {
    try {
      // TODO: Create table
      await connection.query(
        `CREATE TABLE IF NOT EXISTS drawing 
        (
          rowid INTEGER PRIMARY KEY NOT NULL AUTO_INCREMENT, 
          roomname_id varchar(255) NOT NULL, 
          username varchar(255) NOT NULL, 
          color varchar(255) NOT NULL, 
          data MEDIUMTEXT NOT NULL
        );`
      )

      // TODO: Insert drawing at end of array
      await connection.execute(
      `INSERT INTO drawing 
        (roomname_id, 
        username, 
        color, 
        data) 
      VALUES (?,
        ?, 
        ?, 
        ?);`,
        [roomname, username, color, data]
      )

      // TODO: Get length
      var length = await connection.execute(
        `SELECT COUNT(*) 
        FROM drawing 
        WHERE roomname_id = ?;`,
        [roomname]
      )

      length = JSON.parse(JSON.stringify(length))[0][0]['COUNT(*)']

      if (!(length > 0)) {console.log("DRAW SETUP: none", length); return}

      if (length > DRAW_LOG_LIMIT_AMNT) {
        // TODO: Delete message at start of array
        await connection.execute(
          `DELETE FROM drawing 
          WHERE roomname_id = ? 
          LIMIT 1;`,
          [roomname]
        )
      }
    } catch (err) {
      console.log(err)
      return
    }
  }

  async function getDrawlogDatabase(): Promise<{
    username: string,
    color: string,
    data: string
  }[]> {
    try {
      // TODO: Create table
      await connection.query(
        `CREATE TABLE IF NOT EXISTS drawing 
        (
          rowid INTEGER PRIMARY KEY NOT NULL AUTO_INCREMENT, 
          roomname_id varchar(255) NOT NULL, 
          username varchar(255) NOT NULL, 
          color varchar(255) NOT NULL, 
          data MEDIUMTEXT NOT NULL
        );`
      )

      // TODO: Get length
      var length = await connection.execute(
        `SELECT COUNT(*) 
        FROM drawing 
        WHERE roomname_id = ?;`,
        [roomname]
      )

      //console.log("CHAT: Before Parse, ", length)
      length = JSON.parse(JSON.stringify(length))
      //console.log("CHAT: After Parse, ", length)
      length = length[0][0]['COUNT(*)']
      //console.log("CHAT: Select Parse, ", length)

      // Return empty if table is empty
      if (!(length > 0)) {console.log("DRAW: none ", length); return []}

      var fullList = await connection.execute(
        `SELECT * 
        FROM drawing 
        WHERE roomname_id = ?;`,
        [roomname]
      )

      fullList = JSON.parse(JSON.stringify(fullList))
      //console.log("CHAT: fullList: ", fullList)
      fullList = fullList[0]
      console.log("CHAT: select fullList: ", fullList)

      const isArray = Array.isArray(fullList)
      if (!(isArray) || fullList.length === 0) {
        console.log("CHAT: none return")
        return []
      }

      console.log("CHAT: array check passed.")

      // Return all drawings in table
      const objArray: {
        username: string,
        color: string,
        data: string
      }[] = []

      for (let i = 0; i < fullList.length; i++) {
        const obj = {
          // TODO: query username
          username: fullList[i].username,
          // TODO: query color
          color: fullList[i].color,
          // TODO: query data
          data: fullList[i].data,
        }
        objArray.push(obj)
      }

      //console.log("DRAW: return obj: ", objArray)
      return objArray
    } catch (err) {
      console.log(err);
      return []
    }
  }
}