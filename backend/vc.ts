import type { Server } from "socket.io"
import { Socket } from "socket.io"

export async function registerVc(io: Server) {
  console.log("Starting vc.ts")

  interface ServerToClientEvents {
    'user-connected': (a: string, b: string, c: string) => void
    'user-disconnected': (a: string) => void
    'log': (a: {username: string, color: string, peerId: string}[]) => void
    'chatroom_amnt_log': (a: {roomname: string, amnt: number}[]) => void
    'chatroom_amnt': (a: {roomname: string, amnt: number}) => void
    'roomname': (a: string) => void
  }

  interface ClientToServerEvents {
    'setup-join-room': (a: string, b: string, c: string, d: string) => void
		'log': (a: string) => void
    'chatroom_amnt_log': () => void
    'remove': () => void
    'roomname': () => void
  }

  interface InterServerEvents {
    ping: () => void
  }

  interface SocketData {
    name: string
    age: number
  }

  const CHATROOM_AMNT = 10

  const voiceChatrooms: {
    roomname: string, 
    data: {
      username: string,
      color: string,
      peerId: string
    }[]
  }[] = []

  io.on('connection', (socket: Socket<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >) => {
    var yourRoomId: string = ""
    var yourUsername: string = ""
    var yourPeerIdStr: string = ""

    console.log("VC: - connected")

    // Give the number of users connected in each chatroom
    socket.emit('chatroom_amnt_log', getChatroomData())

    socket.on('setup-join-room', (
      roomId: string, 
      username: string, 
      color: string,
      yourPeerId: string
    ) => {
      if (username.length > 128) return

      if (isChatroomFull(roomId)) return

      console.log("Joining room: " + roomId)
      socket.leave(yourRoomId)
      yourRoomId = roomId
      socket.join(yourRoomId)

      yourUsername = username
      yourPeerIdStr = yourPeerId
      console.log("VC: - joining: ", roomId, username)

      // Tell everybody your new peerjs id,
      // and they will call to you
      socket.to(roomId).emit('user-connected', 
        username,
        color,
        yourPeerId
      )
      console.log("VC: - user-connected: ", 
        roomId,
        username,
        color,
        yourPeerId
      )
      
      setupChatlog(username, color, roomId, yourPeerId)
      console.log("VC: added user:", voiceChatrooms)
      const room = voiceChatrooms.find(array => array.roomname === roomId)
      if (!room) {
        console.log("VC: not found")
        return
      }
      console.log("VC: room.data:", room.data)
      console.log("VC: emit")
      io.emit('chatroom_amnt', {
        roomname: roomId,
        amnt: room.data.length
      })
    })

    socket.on('roomname', () => {
      socket.emit('roomname', yourRoomId)
    })

    socket.on('remove', () => {
      removeUser(socket, yourRoomId, yourPeerIdStr)
    })

    socket.on('disconnect', () => {
      removeUser(socket, yourRoomId, yourPeerIdStr)
    })

    socket.on("log", (chatroom: string) => {
      console.log("VC: received log emit")
      const room = voiceChatrooms.find(array => array.roomname === chatroom)

      if (!room) {
        socket.emit('log', [])
        return
      }

      const remove = room.data.filter((array) => array.peerId !== yourPeerIdStr)
      console.log("VC: remove: ", remove)
      socket.emit('log', remove)
      console.log("VC: - FULL log without remove: ", room.data)
    })
  })

  function removeUser(
    socket: Socket<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
    >,
    yourRoomId: string,
    yourPeerIdStr: string
) {
    socket.to(yourRoomId).emit('user-disconnected', yourPeerIdStr)
    const room = voiceChatrooms.find(array => array.roomname === yourRoomId)

    if (!room) return

    const oldIndex = room.data.findIndex(array => array.peerId === yourPeerIdStr)

    if (oldIndex !== -1) {
      room.data.splice(oldIndex, 1)
      console.log("Spliced: ", oldIndex)
    }

    console.log("VC: - room.data.length: ", room.data.length)
    console.log("VC: - peer to remove id: ", yourPeerIdStr)
    console.log("VC: - room.data: ", room.data)
    console.log("VC: removed user:", voiceChatrooms)

    io.emit('chatroom_amnt', {
      roomname: yourRoomId,
      amnt: room.data.length
    })
  }

  function isChatroomFull(
    roomname: string
  ) {
    const room = voiceChatrooms.find(array => array.roomname === roomname)

    if (!room) return false

    if (room.data.length > CHATROOM_AMNT) return true

    return false
  }

  function setupChatlog(
    username: string, 
    color: string, 
    roomname: string,
    yourPeerId: string
  ) {
    var room = voiceChatrooms.find(array => array.roomname === roomname)

    if (!room) {
      room = { roomname, data: [] }    
      voiceChatrooms.push(room)
    }

    room.data.push(
      {
        username: username, 
        color: color, 
        peerId: yourPeerId
      }
    )
  }

  function getChatroomData() {
    var voiceChatroomsData: {
      roomname: string,
      amnt: number
    }[] = []
    
    for (let i = 0; i < voiceChatrooms.length; i++) {
      voiceChatroomsData.push({
        roomname: voiceChatrooms[i].roomname,
        amnt: voiceChatrooms[i].data.length
      })
    }
    
    console.log("VC: voiceChatrooms", voiceChatrooms)
    console.log("VC: voiceChatroomsData", voiceChatroomsData)

    return voiceChatroomsData
  }
}