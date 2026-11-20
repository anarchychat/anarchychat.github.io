import type { Server } from "socket.io"
import { Socket } from "socket.io"

export async function registerVc(io: Server) {
  console.log("Starting vc.ts")

  interface ServerToClientEvents {
    'user-connected': (a: string, b: string, c: string) => void
    'user-disconnected': (a: string, b: string) => void
    'get-id': (a: string) => void
    'log': (a: {username: string, color: string, peerId: string}[]) => void
  }

  interface ClientToServerEvents {
    'join-room': (a: string, b: string, c: string, d: string) => void
    'get-id': () => void
    'log': (a: {username: string, color: string, peerId: string}[]) => void
  }

  interface InterServerEvents {
    ping: () => void
  }

  interface SocketData {
    name: string
    age: number
  }

  var id = 0

  const voiceChatrooms: {
    roomname: string, 
    data: {
      username: string,
      userId: string,
      color: string
    }[]
  }[] = []

  const ids: {
    username: string,
    color: string,
    peerId: string
  }[] = []

  io.on('connection', (socket: Socket<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >) => {
    console.log("VC: - connected")
    //id++
    //const yourId = id
    socket.on('join-room', (
      roomId: string, 
      username: string, 
      color: string,
      yourPeerId: string
    ) => {
      socket.join(roomId)
      console.log("VC: - joining: ", roomId, username)

      // Tell everybody your new peerjs id,
      // and they will call to you
      socket.to(roomId).emit('user-connected', username, color, yourPeerId)
      console.log("VC: - user-connected: ", username, " ", color, " ", yourPeerId)
      
      ids.push({username: username, color: color, peerId: yourPeerId})
      console.log("VC: added user:", ids)

      socket.on('disconnect', () => {
        socket.to(roomId).emit('user-disconnected', username, yourPeerId)
        const oldIndex = ids.findIndex(array => array.peerId === yourPeerId)
        if (oldIndex !== -1) {
          ids.splice(oldIndex, 1)
          console.log("Spliced")
        }
        console.log("VC: - disconnect: ", username)
      })

      socket.on("log", () => {
        const remove = ids.filter((array) => array.peerId !== yourPeerId)
        console.log("VC: remove: ", remove)
        socket.emit('log', remove)
        console.log("VC: - FULL log without remove: ", ids)
      })
    })

    /*
    socket.on('get-id', () => {
      socket.emit('get-id', yourPeerId)
    })
    */
  })
}

/*
function setupChatlog(
  username: string, 
  message: string, 
  color: string, 
  roomname: string
) {
  var room = voiceChatrooms.find(array => array.roomname === roomname)

  if (!room) {
    room = { roomname, data: [] }    
    voiceChatrooms.push(room)
  }

  room.data.push({username, message, color})

  if (room.data.length > chat.CHAT_LOG_LIMIT_AMNT) {
    room.data.shift()
  }
}

function getChatlog(roomname: string) {
  const room = voiceChatrooms.find(array => array.roomname === roomname)

  if (room) {
    var chatLog = room.data
    return chatLog
  }

  return []
}
*/