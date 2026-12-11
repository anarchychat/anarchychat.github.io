import { SetStateAction, Dispatch, useEffect, useState } from "react"
import { socketio_dm } from "../logic/socket"
import * as userInfo from "../logic/userInfo"
import * as dmData from "../logic/dmData"

type dmSaveArr = {
  user: {
    username: string,
    color: string,
    id: string,
    unreadMsgs: number,
    lastMsg: string,
    grey: boolean,
  },
  data: {
    username: string,
    message: string,
    color: string,
    id: string,
  }[]
}[]

type dmSave = {
  user: {
    username: string,
    color: string,
    id: string,
    unreadMsgs: number,
    lastMsg: string,
    grey: boolean,
  },
  data: {
    username: string,
    message: string,
    color: string,
    id: string,
  }
}

type dmIndicator = {
  num: number,
}

type dmChatroomIndicator = {
  peerId: string,
  unreadMsgs: number,
}

type dmChatroomGrey = {
  user: {
    id: string,
    grey: boolean,
  }
}

var cancelled = false

/* Debugging Direct Messages

Since this uses cookies to store chat logs,
use two tabs storing their own cookie data,
because otherwise it will overwrite both
cookies.

*/

export default function Dm({
  dm, 
  blur, 
  blockData, 
  yourName, 
  color, 
  setCookieValue, 
  yourId, 
  setYourId, 
  peerId,
  openDm,
  setOpenDm,
  getCookieValue,
}: {
  dm: boolean,
  blur: boolean,
  blockData: string[],
  yourName: string,
  color: string,
  setCookieValue: (
    name: string, 
    value: dmSave | string | number | dmChatroomIndicator | dmChatroomGrey
  ) => void,
  yourId: string,
  setYourId: React.Dispatch<React.SetStateAction<string>>,
  peerId: {username: string, color: string, id: string},
  openDm: boolean,
  setOpenDm: React.Dispatch<React.SetStateAction<boolean>>, 
  getCookieValue: (
    name: string, 
    defaultValue: string | boolean | number
  ) => string | 
      boolean | 
      any[] | 
      dmSaveArr | 
      string[] | 
      number | 
      dmIndicator,
}) {
  const [yourMessage, setYourMessage] = useState("")
  const [roomname, setRoomname] = useState<{
    username: string,
    color: string,
    id: string,
  }>({username: "", color: "", id: ""})
  const [messages, setMessages] = useState<{
    username: string,
    message: string,
    color: string,
    id: string,
  }[]>([])
  const [chatrooms, setChatrooms] = useState<{
    username: string,
    color: string,
    id: string,
    unreadMsgs: number,
    lastMsg: string,
    grey: boolean,
  }[]>([])
  const [chatroomBtns, setChatroomBtns] = useState(true)
  const [isCookieExit, setIsCookieExit] = useState(false)
  const [isConnected, setIsConnected] = useState(false)

  //console.log("test")

  useEffect(() =>  {
    if (!cancelled) {
      /*
        dmData.generateTestUsers(setChatrooms)
      */

      socketio_dm.emit('get-id')  
      
      // Setup users from cookie
      const dmUsers = getCookieValue("dm", "")

      if (dmUsers !== "") {
        const newData = dmUsers as dmSaveArr
        for (let i = 0; i < newData.length; i++) {
          console.log("DM: grey: ", newData[i].user.grey)
          addUser(
            newData[i].user.username, 
            newData[i].user.color, 
            newData[i].user.id,
            newData[i].user.unreadMsgs,
            newData[i].user.lastMsg,
            newData[i].user.grey,
          )
        }
      }
    }

    // Properly make client disconnect on page refresh 
    const onBeforeUnload = () => {
      socketio_dm.disconnect()
    }
    window.addEventListener("beforeunload", onBeforeUnload)

    socketio_dm.on('get-id', (id: string) => {
      console.log("DM: socket.id: ", id)
      setYourId(id)
    })

    socketio_dm.on("connect", () => {
      console.log("Client connected:", socketio_dm.id)
      // console.log("Client room: " + roomname)
      socketio_dm.emit("username", yourName, color)
      socketio_dm.emit("username list")
    })

    socketio_dm.on("connect_error", (error) => {
      console.log("Socket connection error:", error.message)
    })

    socketio_dm.on("new message", (
      username: string, 
      message: string, 
      color: string, 
      id: string
    ) => {
      console.log("DM: Receiving message: " +
         username + ": " + message + ": " + id + ": ")
      if (id === "") return
      // Messages
      userInfo.addChatMessage({
        username: username, 
        message: message, 
        color: color,
        id: id,
        setMessages: setMessages
      })
      if (yourId === "") return

      console.log("DM: sentId: ", id, " yourId: ", yourId)
      var userUsername = ""
      var userColor = ""
      var userId = ""
      var indicator = 0

      if (id === yourId) { // if you sent message
        console.log("DM: roomname")
        userUsername = roomname.username
        userColor = roomname.color
        userId = roomname.id
        indicator = 0
        console.log("DM: indicator: ", indicator)
      } else { // if peer sent message
        console.log("DM: non-roomname")
        userUsername = username
        userColor = color
        userId = id
        indicator = 0
        // See if there is already a saved indicator 
        const add = getCookieValue(
          "dm-chatroom-indicator", userId
        ) as number
        indicator = add + 1
        console.log("DM: indicator add: ", add)
        console.log("DM: indicator: ", indicator)
        /*
        setCookieValue(
          "dm-chatroom-indicator", {
            peerId: userId, unreadMsgs: indicator
          }
        )
        */
        if (roomname.id === id && !chatroomBtns) indicator = 0
      }

      setCookieValue("dm", {
          user: {
            username: userUsername,
            color: userColor,
            id: userId,
            unreadMsgs: indicator,
            lastMsg: username + ": " + message,
            grey: false,
          },
          data: {
            username: username,
            message: message,
            color: color,
            id: id,
          }
        }
      )

      // Update indicator for tab
      if (!dm) {
        const indicator = getCookieValue("dm-tab-indicator", 0)
        console.log("DM: notifications: ", indicator)
        setCookieValue("dm-tab-indicator", 0)
      } else {
        console.log("DM: chatroomBtns is false")
      }

      // Update indicator for chatroom
      const index = chatrooms.findIndex((curr) => curr.id === userId)
      if (index !== -1) {
        chatrooms[index].unreadMsgs = indicator
      }

      // Update last message for chatroom
      if (index !== -1) {
        console.log("DM: last message found")
        chatrooms[index].lastMsg = username + ": " + message
      }

      // Put the chatroom to the top of the array
      if (index !== -1) {
        const arr = Array.from(chatrooms)
        arr.forEach(function(item,i){
          if(item.id === id){
            arr.splice(i, 1);
            arr.unshift(item);
          }
        });

        setChatrooms(arr)
      }

      // Check if user exists in user list
      if (
        chatrooms.find((curr) => curr.id === id) || 
        id === yourId
      ) return
      console.log("DM: chatrooms.find true")

      addUser(username, color, id, indicator, username + ": " + message, false)
    })

    socketio_dm.on('disconnect', () => {
      console.log("Disconnected")
    })

    socketio_dm.on('peer-disconnected', (sentPeerId: string) => {
      console.log("DM: peer disconnected: ", sentPeerId)
      //if (peerId.id !== sentPeerId) return
      if (!chatroomBtns && roomname.id === sentPeerId) setIsConnected(false)

      const index = chatrooms.findIndex(curr => curr.id === sentPeerId)
      console.log("DM: peer disconnected index: ", index)
      if (index === -1) return
      console.log("DM: peer disconnected index found: ", index)
      const arr = Array.from(chatrooms)
      arr[index].grey = true
      setChatrooms(arr)
      setCookieValue("dm", {
        user: {
          id: sentPeerId,
          grey: true,
        },
      })
    })

    socketio_dm.on('is-peer-connected', (connected: boolean, sentPeerId: string) => {
      console.log("DM: is peer connected: ", connected)
      setIsConnected(connected)

      if (connected !== false) return
      const index = chatrooms.findIndex(curr => curr.id === sentPeerId)
      if (index === -1) return
      chatrooms[index].grey = true
      setCookieValue("dm", {
        user: {
          id: sentPeerId,
          grey: true,
        },
      })
    })

    if (openDm) {
      setOpenDm(false)

      setCookieValue("btn", "dm")
      console.log("DM: clickChatBtn: ")
      clickChatBtn(peerId.username, peerId.color, peerId.id)

      if (chatrooms.find((curr) => curr.id === peerId.id)) return
      console.log("DM: chatrooms.find true")
      addUser(peerId.username, peerId.color, peerId.id, 0, "", false)
    }

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload)
      console.log("off")
      socketio_dm.off()
      cancelled = true
    }
  }, [
    socketio_dm, 
    chatrooms, 
    yourName, 
    openDm, 
    roomname, 
    isConnected,
    getCookieValue,
    chatroomBtns,
    dm
  ])

  function addUser(
    username: string, 
    color: string, 
    id: string, 
    unreadMsgs: number,
    lastMsg: string,
    grey: boolean,
  ) {
    console.log("DM: add user: ", username)
    setChatrooms((current) => [
      {
        username: username, 
        color: color, 
        id: id,
        unreadMsgs: unreadMsgs,
        lastMsg: lastMsg,
        grey: grey,
      },
      ...current
    ])
  }

  function clickChatBtn(username: string, color: string, id: string) {
    if (id === yourId) return

    socketio_dm.emit("join room", id)
    socketio_dm.emit('is-peer-connected', id)
    //console.log(name)
    const dmMessage = getCookieValue("dm", "")
    setMessages([])
    console.log("DM: setRoomname: ", username, " ", color, " ", id)
    setRoomname({
      username: username, 
      color: color, 
      id: id,
    })
    //console.log("DM: Joining room: " + [yourName, roomname])

    setChatroomBtns(false)

    // Set messages
    if (dmMessage === "") return
    const newData = dmMessage as dmSaveArr
    const index = newData.findIndex(curr => curr.user.id === id)
    if (index != -1) {
      setMessages(newData[index].data)
    }

    // Clear red indicator number,
    // because you can see the messages
    const chatroomIndex = chatrooms.findIndex(curr => curr.id === id)
    if (chatroomIndex !== -1) {
      const arr = Array.from(chatrooms)
      arr[chatroomIndex].unreadMsgs = 0
      setChatrooms(arr)
      setCookieValue("dm-chatroom-indicator", {peerId: id, unreadMsgs: 0})
    }
  }

  function updateName(newName: string) {
    setCookieValue("name", newName)
    socketio_dm.emit('username', newName)
  }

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

  function clearUserList() {
    setChatrooms([])
    setMessages([])
    setCookieValue("dm-clear", "")
  }

  return (
    <div id="dm-page" 
      className={`dm-page ${blur ? "blur" : ""} ${dm ? "active" : ""}`} 
      tabIndex={dm ? 0 : -1}
      inert={!dm}
    >
      <div 
        id="dm-chatroom-btns-page" 
        className={`dm-chatroom-btns-page ${chatroomBtns ? "active" : "" }`}
      >
        <form id="dm-name-home" onSubmit={
          (e) => dmData.ifConnected(
            e, 
            isConnected, 
            yourId,
            yourName,
            yourMessage,
            color,
            socketio_dm,
            setYourMessage
          )
        }>
          <input
            value={yourName}
            onChange={(e) => updateName(e.target.value)} 
            type="text" 
            id="home-dm-nme" 
            placeholder="Name" 
            size={58}
            autoComplete="off"
            maxLength={128}
          />
          <button
            id="dm-colorpicker-home" 
            className="ti ti-palette"
            style={{
              color: color,
            }}
            onClick={() => setCookieValue("color", userInfo.getRandomColor())}
          />
        </form>
        <div className="dm-section-holder">
          <div className="dm-chatroom-btns-holder">
            <li className="header">Your Direct Messages</li>
            <li className="dm-chatroom-btns-section">
              {chatrooms.length === 0 ? (
                <div className="start-new-dm">Click a username in a chatroom to get started with direct messaging!</div>
              ):(<></>)}
              {chatrooms.filter(username => blockInArray(username)).map((chatroom, i) => (
                <button 
                  key={i} 
                  className={`hoverButton dm-chatroom-btns ${chatroom.grey ? "grey" : ""}`} 
                  onClick={() => clickChatBtn(chatroom.username, chatroom.color, chatroom.id)}
                  style={{color: chatroom.color}}
                >
                  <div style={{display: "inline-block"}}>
                    {chatroom.username}&nbsp;-&nbsp;
                    <div style={{display: "inline-block", color: "grey"}}>{chatroom.id}</div>
                  </div>
                  <div className="dm-arrow-right ti ti-arrow-right"/>
                  {chatroom.lastMsg !== "" ? (
                    <div className="dm-last-msg">Last Message: {chatroom.lastMsg}</div>
                  ):(<></>)}
                  {chatroom.unreadMsgs > 0 ? (
                    <div className="dm-indicator">{chatroom.unreadMsgs}</div>
                  ):(<></>)}
                </button>
              ))}
            </li>
          </div>
          <div 
            className="clear-user-list ti ti-trash"
            onClick={() => clearUserList()}
          />
        </div>
        {dmData.checkCookie() && !isCookieExit ? (
          <div className="cookie-popup">
            <div className="cookie ti ti-cookie"/>
            <p>
              Cookies are not enabled!
              <br/>
              Your chat logs will be gone 
              when exiting the direct message chat!
            </p>
            <div 
              className="exit-cookie ti ti-x"
              onClick={() => setIsCookieExit(true)}
            />
          </div>
        ):(<></>)}
      </div>

      <div 
        id="dm-chatroom" 
        className={`dm-chatroom ${chatroomBtns ? "" : "active" }`}
      >
        <div id="dm-chat" className="dm-chat">
          {dmData.checkCookie() && !isCookieExit ? (
            <div className="cookie-popup">
              <div className="cookie ti ti-cookie"/>
              <p>
                Cookies are not enabled!
                <br/>
                Your chat logs will be gone 
                when exiting the direct message chat!
              </p>
              <div 
                className="exit-cookie ti ti-x"
                onClick={() => setIsCookieExit(true)}
              />
            </div>
          ):(<></>)}
          <form id="dm-message" onSubmit={(e) => dmData.ifConnected(
            e, 
            isConnected, 
            yourId,
            yourName,
            yourMessage,
            color,
            socketio_dm,
            setYourMessage
          )}>
            <input
              value={yourMessage}
              onChange={(e) => setYourMessage(e.target.value)}
              type="text" 
              id="dm-msg" 
              placeholder="Message" 
              size={58} 
              autoComplete="off"
              maxLength={256}
            />
            <button 
              type="submit"
              id="dm-send"
              value="Send"
              className="ti ti-send"
              onClick={() => dmData.ifConnectedClick(
                isConnected, 
                yourId,
                yourName,
                yourMessage,
                color,
                socketio_dm,
                setYourMessage
              )}
            />
          </form>
          <div id="dm-log">
            {messages.length === 0 && isConnected === true ? (
              <li>
                <p className="dm-username" style={{color: "white"}}>
                  Console
                </p>
                <p className="dm-message">: You are now direct messaging {roomname.username}.</p>
              </li>
            ):(<></>)}
            {isConnected === false ? (
              <li>
                <p className="dm-username" style={{color: "white"}}>
                  Console
                </p>
                <p className="dm-message">: {roomname.username} is disconnected.</p>
              </li>
            ):(<></>)}
            {messages.map((message, i) => (
              <li key={i} className={message.id}>
                <p className="dm-username" style={{color: message.color}}>
                  {message.username}
                </p>
                <p className="dm-message">:&nbsp;</p>
                <p className="dm-message">{message.message}</p>
              </li>
            ))} 
          </div>
          <form id="dm-name" onSubmit={(e) => dmData.ifConnected(
            e, 
            isConnected, 
            yourId,
            yourName,
            yourMessage,
            color,
            socketio_dm,
            setYourMessage
          )}>
            <button
              id="dm-backarrow" 
              className="ti ti-logout dm-backarrow hoverButton"
              onClick={() => setChatroomBtns(true)}
            />
            <input
              value={yourName}
              onChange={(e) => setCookieValue("name", e.target.value)} 
              type="text" 
              id="dm-nme" 
              placeholder="Name" 
              size={58}
              autoComplete="off"
            />
            <button
              id="dm-colorpicker" 
              className="ti ti-palette"
              style={{
                color: color,
              }}
              onClick={() => setCookieValue("color", userInfo.getRandomColor())}
            />
          </form>
        </div>
      </div>
    </div>
  )
}
