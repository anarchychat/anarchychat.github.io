import { SetStateAction, Dispatch, useEffect, useState } from "react"
import { socketio_chat } from "../logic/socket"
import * as userInfo from "../logic/userInfo"
import { setCookie } from "../logic/cookie"

var cancelled = false

export default function Chat({
  chat, 
  blur, 
  blockData, 
  yourName, 
  color, 
  setCookieValue, 
  yourId,
  setPeerId,
  setOpenDm,
}: {
  chat: boolean,
  blur: boolean,
  blockData: string[],
  yourName: string,
  color: string,
  setCookieValue: (name: string, value: string) => void,
  yourId: string,
  setPeerId: React.Dispatch<React.SetStateAction<{
    username: string,
    color: string,
    id: string,
  }>>, 
  setOpenDm: React.Dispatch<React.SetStateAction<boolean>>,
}) {
  const [yourMessage, setYourMessage] = useState("")
  const [roomname, setRoomname] = useState("Chatroom 1")
  const [messages, setMessages] = useState<{
    username: string,
    message: string,
    color: string,
    id: string,
  }[]>([])
  const [chatrooms, setChatrooms] = useState<{
    name: string
  }[]>([])
  const [chatroomBtns, setChatroomBtns] = useState(false)

  console.log("CHAT TEST")

  useEffect(() =>  {
    if (!cancelled) {
      userInfo.addChatrooms({setChatrooms: setChatrooms})
      //socketio_chat.emit("join room", roomname)
    }

    // Properly make client disconnect on page refresh 
    const onBeforeUnload = () => {
      socketio_chat.disconnect()
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    
    console.log("CHAT TEST 2")

    socketio_chat.on("connect", () => {
      console.log("CHAT Client connected:", socketio_chat.id)
      console.log("CHAT Client room: " + roomname)
      socketio_chat.emit("join room", roomname)
    })

    socketio_chat.on("connect_error", (error) => {
      console.log("Socket connection error:", error.message)
    })

    socketio_chat.on("new message", (username, message, color, id) => {
      console.log("CHAT: Receiving message: " +
         username + ": " + message + ": " + id)
      userInfo.addChatMessage({
        username: username, 
        message: message, 
        color: color,
        id: id,
        setMessages: setMessages
      })
    })

    socketio_chat.on('log', (data: string[]) => {
      setMessages([])
      console.log("Receiving logs: " + data)
      userInfo.addChatLog({
        data: data,
        setMessages: setMessages
      })
    })

    socketio_chat.on('muted', () => {
      console.log("muted...")
      userInfo.addChatMessage({
        username: "Console", 
        message: "You've been muted, please wait",
        color: "#000000",
        id: "Console",
        setMessages: setMessages
      })
    })

    socketio_chat.on('username exists', () => {
      userInfo.addChatMessage({
        username: "Console", 
        message: "Username is already being used!",
        color: "white",
        id: "Console",
        setMessages: setMessages
      })
      console.log("Username exists")
    })

    socketio_chat.on('disconnect', () => {
      console.log("Disconnected")
    })
    return () => {
      console.log("off")
      socketio_chat.off()
      cancelled = true
    }
  }, [socketio_chat])

  function blockInArray(item: {username: string}) {
    for (const blockedUsername of blockData) {
      if (item.username === blockedUsername) {
        console.log("EQUAL")
        return false
      }
    }
    console.log("NOT EQUAL")
    return true
  }

  function sendDm(username: string, color: string, id: string) {
    if (id === yourId) return

    setPeerId({username, color, id})
    setOpenDm(true)
  }

  return (
    <div id="chat-page" 
      className={`chat-page ${blur ? "blur" : ""} ${chat ? "active" : ""}`}
      tabIndex={chat ? 0 : -1}
      inert={!chat}
    >
      <div 
        id="chatroom-btns-page" 
        className={`chatroom-btns-page ${chatroomBtns ? "active" : ""}`}
      >
        <form id="chat-name-home" onSubmit={
          (e) => userInfo.handleSubmit({
            event: e, 
            yourName: yourName, 
            yourMessage: yourMessage, 
            color: color,
            socketio: socketio_chat, 
            id: yourId,
            setYourMessage: setYourMessage
          })
        }>
          <input
            value={yourName}
            onChange={function(e) { e.preventDefault(); setCookieValue("name", e.target.value) } } 
            type="text" 
            id="chat-nme" 
            placeholder="Name" 
            size={58}
            autoComplete="off"
            maxLength={128}
          />
          <button
            id="chat-colorpicker-home" 
            className="ti ti-palette"
            style={{
              color: color,
            }}
            onClick={function(e) { e.preventDefault(); setCookieValue("color", userInfo.getRandomColor()) } }
          />
        </form>
        <div className="chatroom-btns-list">
          <li className="chat-header">Chatrooms</li>
          <li className="chatroom-btns">
          {chatrooms.map((chatroom, i) => (
            <button 
              className="hoverButton chatroom-btns" 
              key={i}
              onClick={() => userInfo.clickChatBtn({
                roomname: chatroom.name, 
                setMessages: setMessages, 
                setRoomname: setRoomname, 
                socketio: socketio_chat, 
                setChatroomBtns: setChatroomBtns
              })}
            >
              {chatroom.name}
              <div className="chat-arrow-right ti ti-arrow-right"/>
            </button>
          ))}
          </li>
        </div>
      </div>

      <div id="chatroom" className={`chatroom ${chatroomBtns ? "" : "active"}`}>
        <div id="chat" className="chat">
          <form id="message" onSubmit={(e) => userInfo.handleSubmit({
            event: e, 
            yourName: yourName, 
            yourMessage: yourMessage, 
            color: color,
            socketio: socketio_chat, 
            id: yourId,
            setYourMessage: setYourMessage
          })}>
            <input
              value={yourMessage}
              onChange={function(e) {e.preventDefault(); setYourMessage(e.target.value) } }
              type="text" 
              id="msg" 
              placeholder="Message" 
              size={58} 
              autoComplete="off"
              maxLength={256}
            />
            <button 
              type="submit"
              id="send"
              value="Send"
              className="ti ti-send"
              onClick={function(e) {
                e.preventDefault();
                userInfo.handleClick({
                  yourName: yourName, 
                  yourMessage: yourMessage,
                  color: color,
                  socketio: socketio_chat,
                  id: yourId, 
                  setYourMessage: setYourMessage
                })
              }}
            />
          </form>
          <div id="log">
            {messages.length === 0 ? (
              <li className="start-new-drawing">
                Console: Be the first to send a message!
              </li>
            ):(<></>)}
            {messages.filter(username => blockInArray(username)).map((message, i) => (
              <li key={i} className={message.id}>
                <p 
                  className="chat-username" 
                  style={{color: message.color}}
                  onClick={() => sendDm(message.username, message.color, message.id)}
                >
                  {message.username}
                </p>
                <p className="chat-message">:&nbsp;</p>
                <p className="chat-message">{message.message}</p>
              </li>
            ))} 
          </div>
          <form id="name" onSubmit={(e) => userInfo.handleSubmit({
            event: e, 
            yourName: yourName, 
            yourMessage: yourMessage, 
            color: color,
            socketio: socketio_chat, 
            id: yourId,
            setYourMessage: setYourMessage
          })}>
            <button
              id="backarrow" 
              className="ti ti-logout backarrow hoverButton"
              onClick={function(e) { e.preventDefault(); setChatroomBtns(true) } }
            />
            <input
              value={yourName}
              onChange={function(e) { e.preventDefault(); setCookieValue("name", e.target.value) } } 
              type="text" 
              id="nme" 
              placeholder="Name" 
              size={58}
              autoComplete="off"
              maxLength={128}
            />
            <button
              id="colorpicker" 
              className="ti ti-palette"
              style={{
                color: color,
              }}
              onClick={function(e) { e.preventDefault(); setCookieValue("color", userInfo.getRandomColor()) } }
            />
          </form>
        </div>
      </div>
    </div>
  )
}
