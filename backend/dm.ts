import type { Server } from "socket.io"
import { Socket } from "socket.io"

export async function registerDm(io: Server) {
	console.log("Starting dm.ts")

	interface ServerToClientEvents {
		'log': (a: { username: string, message: string, color: string }[]) => void
		'new message': (a: string, b: string, c: string, d: string) => void
		'add to userlist': (a: string, b: string) => void
		'remove from userlist': (a: string) => void
		'userlist': (a: {username: string, color: string}[]) => void
		'get-id': (a: string) => void
		'peer-disconnected': (a: string) => void
		'is-peer-connected': (a: boolean, b: string) => void
	}

	interface ClientToServerEvents {
		'username': (a: string, b: string) => void
		'username list': () => void
		'join room': (a: string) => void
		'new message': (a: string, b: string, c: string, d: string) => void
		'get-id': () => void
		'is-peer-connected': (a: string) => void
	}

	interface InterServerEvents {
		ping: () => void
	}

	interface SocketData {
		name: string
		age: number
	}

	io.on('connection', (socket: Socket<
		ClientToServerEvents,
		ServerToClientEvents,
		InterServerEvents,
		SocketData
	>) => {
		var yourUsername: string = ""
		var yourColor: string = ""
		var peerId: string = ""

		socket.on('get-id', () => {
			socket.emit('get-id', socket.id)
		})

		socket.on('disconnect', () => {
			console.log("Disconnected: ", yourUsername, socket.id)
			io.emit('peer-disconnected', socket.id)
		})

		socket.on('join room', (id: string) => {
			console.log("Joining room: " + id)
			peerId = id
		})

		socket.on('username', (username: string, color: string) => {
      if (username.length > 128) return

			console.log("DM: Changed username: ", username, " ", color)
			yourUsername = username
			yourColor = color
		})

		socket.on('is-peer-connected', async (sentPeerId: string) => {
			const sockets = await io.in(sentPeerId).fetchSockets()
			var socketIds: string = ""

			for (let i = 0; i < sockets.length; i++) {
				socketIds += sockets[i].id + " "
			}

			console.log("DM: sentPeerId: ", sentPeerId)
			console.log("DM: sockets: ", socketIds)

			if (!sockets.find((curr) => curr.id === sentPeerId)) {
				socket.emit('is-peer-connected', false, sentPeerId)
				console.log("DM: peer not connected")
				return
			}

			socket.emit('is-peer-connected', true, sentPeerId)
			console.log("DM: peer is connected")
		})

		socket.on('new message', async (
			username: string, 
			message: string, 
			color: string, 
			id: string
		) => {
      if (message.length > 256) return
      if (username.length > 128) return

			console.log("DM: new message: ", username, message, color, id)
			const sockets = await io.in(peerId).fetchSockets()

			//if(sockets.length < 1) return
			io.to(peerId).emit("new message", username, message, color, id)
			io.to(socket.id).emit("new message", username, message, color, id)
			console.log("DM: socket-connected", peerId, sockets.length, message); 
		})
	})
}