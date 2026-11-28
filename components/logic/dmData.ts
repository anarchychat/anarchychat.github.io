import * as userInfo from "@/components/logic/userInfo"
import type { Socket } from "socket.io-client"

export function checkCookie(): boolean{
  const cookieEnabled = navigator.cookieEnabled
  return !cookieEnabled
  //return true
}

export function addChatMessage(options: {
  username: string, 
  message: string,
  color: string,
  id: string,
  receiverId: string,
  setMessages: React.Dispatch<React.SetStateAction<{
    id: string,
    data: {
        username: string
        message: string
        color: string
        id: string
    }
  }[]>>
}) {
  console.log("Receiving message2: " + options.username +
    ": " + options.message)
  options.setMessages((current) => [
    {
        id: options.receiverId,
        data: {
            username: options.username, 
            message: options.message, 
            color: options.color,
            id: options.id
        }
    },
    ...current
  ])
}

export function addChatLog(options: {
  data: string[],
  setMessages: React.Dispatch<React.SetStateAction<{
    id: string,
    data: {
        username: string
        message: string
        color: string
        id: string
    }
  }[]>>
}) {
  options.data.forEach((prop: any) => {
    options.setMessages((current) => [
      {
        id: prop.receiverId,
        data: {
            username: prop.username, 
            message: prop.message, 
            color: prop.color,
            id: prop.id,
        }
      },
      ...current
    ])
  })
}

export function generateTestUsers(
  setChatrooms: React.Dispatch<React.SetStateAction<{
    username: string,
    color: string,
    id: string,
    unreadMsgs: number
  }[]>>
) {
  var yourChatrooms: {
    username: string, 
    color: string, 
    id: string,
    unreadMsgs: number
  }[] = []

  for (let i = 0; i < 100; i++) {
    yourChatrooms.push(
      {
        username: i.toString(), 
        color: "white",
        id: "null",
        unreadMsgs: 0
      }
    )
  }

  setChatrooms(yourChatrooms)
}

export function ifConnected(
  e: React.SubmitEvent<HTMLFormElement>,
  isConnected: boolean,
  yourId: string,
  yourName: string,
  yourMessage: string,
  color: string,
  socketio_dm: Socket,
  setYourMessage: React.Dispatch<React.SetStateAction<string>>,
) {
  e.preventDefault()
  if (!isConnected || yourId === "") return

  userInfo.handleSubmit({
    event: e, 
    yourName: yourName, 
    yourMessage: yourMessage, 
    color: color,
    socketio: socketio_dm, 
    id: yourId,
    setYourMessage: setYourMessage
  })
}

export function ifConnectedClick(
  isConnected: boolean,
  yourId: string,
  yourName: string,
  yourMessage: string,
  color: string,
  socketio_dm: Socket,
  setYourMessage: React.Dispatch<React.SetStateAction<string>>,
) {
  if (!isConnected || yourId === "") return

  userInfo.handleClick({
    yourName: yourName, 
    yourMessage: yourMessage,
    color: color,
    socketio: socketio_dm, 
    id: yourId,
    setYourMessage: setYourMessage
  })
}