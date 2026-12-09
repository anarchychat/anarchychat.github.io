import { table } from "node:console";
import * as chat from "../chat"
import type { Socket } from "socket.io"

export function parseHeader(header: string): string {
  for (const directive of header.split(",")[0].split(";")) {
    if (directive.startsWith("for=")) {
      return directive.substring(4);
    }
  }

  return ""
}

export function checkIfUsernameExists(username: string, yourUsername: string, 
socket: Socket<
  chat.ClientToServerEvents,
  chat.ServerToClientEvents,
  chat.InterServerEvents,
  chat.SocketData
>)
:boolean {
  const exists = chat.usernames.includes(username) && username!== yourUsername

  if (exists) {
    socket.emit('username exists')
    console.log("Function: username exists")
  }

  return exists
}

export function checkIfBanned(directIp: string, xForwardForIp: string,
  forwardedIp: string): number
{
  const find = chat.bannedIps.findIndex( o => 
    o.directIp === directIp &&
    o.xForwardForIp === xForwardForIp &&
    o.forwardedIp === forwardedIp
  ) 

  return find
}

export async function setupChatlog(
  username: string, 
  message: string, 
  color: string, 
  id: string,
  roomname: string,
  connection: any
): Promise<void> {
  if (connection !== false) {
    await setupChatlogDatabase(
      username,
      message,
      color,
      id,
      roomname,
      connection
    )
    return
  }

  var room = chat.chatrooms.find(array => array.roomname === roomname)

  if (!room) {
    room = { roomname, data: [] }    
    chat.chatrooms.push(room)
  }

  room.data.push({username, message, color, id})

  if (room.data.length > chat.CHAT_LOG_LIMIT_AMNT) {
    room.data.shift()
  }
}

export async function getChatlog(
  roomname: string,
  connection: any
): Promise<{
  username: string;
  message: string;
  color: string;
  id: string;
}[]> {
  if (connection !== false) {
    return await getChatlogDatabase(roomname, connection)
  }

  const room = chat.chatrooms.find(array => array.roomname === roomname)

  if (room) {
    return room.data
  }

  return []
}

async function setupChatlogDatabase(
  username: string,
  message: string,
  color: string,
  id: string,
  roomname: string,
  connection: any
): Promise<void> {
  try {
    // TODO: Create table
    await connection.query(
      `CREATE TABLE IF NOT EXISTS chatting 
      (
        rowid INTEGER PRIMARY KEY NOT NULL AUTO_INCREMENT,
        roomname_id varchar(255) NOT NULL,
        username varchar(255) NOT NULL,
        message varchar(255) NOT NULL,
        color varchar(255) NOT NULL,
        id varchar(255) NOT NULL
      );`
    )

    // TODO: Insert message at end of array
    await connection.execute(
    `INSERT INTO chatting 
      (roomname_id, 
      username, 
      message, 
      color, 
      id) 
    VALUES (?,
      ?,
      ?,
      ?,
      ?);`, 
      [roomname, username, message, color, id]
    )

    // TODO: Get length
    var length = await connection.execute(
      `SELECT COUNT(*) 
      FROM chatting 
      WHERE roomname_id = ?;`,
      [roomname]
    )

    length = JSON.parse(JSON.stringify(length))[0][0]['COUNT(*)']

    if (!(length > 0)) {console.log("CHAT SETUP: none ", length); return}

    if (length > chat.CHAT_LOG_LIMIT_AMNT) {
      // TODO: Delete message at start of array
      await connection.execute(
        `DELETE FROM chatting 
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

async function getChatlogDatabase(
  roomname: string,
  connection: any
): Promise<{
  username: string;
  message: string;
  color: string;
  id: string;
}[]> {
  try {
    // TODO: Create table
    await connection.query(
      `CREATE TABLE IF NOT EXISTS chatting 
      (
        rowid INTEGER PRIMARY KEY NOT NULL AUTO_INCREMENT,
        roomname_id varchar(255) NOT NULL,
        username varchar(255) NOT NULL,
        message varchar(255) NOT NULL,
        color varchar(255) NOT NULL,
        id varchar(255) NOT NULL
      );`
    )

    // TODO: Get length
    var length = await connection.execute(
      `SELECT COUNT(*) 
      FROM chatting 
      WHERE roomname_id = ?;`,
      [roomname]
    )

    //console.log("CHAT: Before Parse, ", length)
    length = JSON.parse(JSON.stringify(length))
    //console.log("CHAT: After Parse, ", length)
    length = length[0][0]['COUNT(*)']
    //console.log("CHAT: Select Parse, ", length)

    // Return empty if table doesn't exist
    if (!(length > 0)) {console.log("CHAT: none ", length); return []}

    console.log("CHAT: length ", length)

    var fullList = await connection.execute(
      `SELECT * 
      FROM chatting 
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

    // Return all messages in table
    const objArray: {
      username: string,
      message: string,
      color: string,
      id: string
    }[] = []
    
    for (let i = 0; i < fullList.length; i++) {
      const obj = {
        // TODO: query username
        username: fullList[i].username,
        // TODO: query message
        message: fullList[i].message,
        // TODO: query color
        color: fullList[i].color,
        // TODO: query id
        id: fullList[i].id,
      }
      objArray.push(obj)
    }

    //console.log("CHAT: return obj: ", objArray)
    return objArray
  } catch (err) {
    console.log(err);
    return []
  }
}
