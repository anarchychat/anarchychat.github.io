import { useState, useEffect, useRef } from "react"
import { socketio_vc } from "../logic/socket"
import * as userInfo from "../logic/userInfo"
import * as vcData from "../logic/vcData"
import { MediaConnection, Peer } from "peerjs"

var stream: Promise<MediaStream>
var myPeer: Peer
var yourStream: MediaStream
//var peerCall: MediaConnection

var cancelled = false
var cancelon = false

var copyUsers: {
  username: string,
  color: string,
  peerId: string
}[] = []

export default function Vc({
  vc, blur, blockData, yourName, color, setCookieValue
}: {
  vc: boolean,
  blur: boolean,
  blockData: string[]
  yourName: string,
  color: string,
  setCookieValue: (name: string, value: string) => void,
}) {
  const [yourMessage, setYourMessage] = useState("")
  const [roomname, setRoomname] = useState("Chatroom 1")
  const [chatrooms, setChatrooms] = useState<{
    roomname: string,
    amnt: number
  }[]>([])
  const [users, setUsers] = useState<{
    username: string,
    color: string,
    peerId: string
  }[]>([])
  type peer = { a: MediaConnection }
  const peers: peer = {} as peer
  const [mic, setMic] = useState(false)
  const [chatroomBtns, setChatroomBtns] = useState(true)
  const analyserCanvasHolderLeft = useRef<HTMLDivElement>(null)
  const analyserCanvasLeft = useRef<HTMLCanvasElement>(null)
  const analyserCanvasHolderRight = useRef<HTMLDivElement>(null)
  const analyserCanvasRight = useRef<HTMLCanvasElement>(null)
  const audioRefs = useRef<HTMLAudioElement[]>([])
  const audioIndicatorRefs = useRef<HTMLDivElement[]>([])
  const namePlateRefs = useRef<HTMLLIElement[]>([])
  const VOLUME_THRESHOLD = 30
  const AUDIO_WINDOW_SIZE = 256
  const [audioWidth, setAudioWidth] = useState(0);
  const [audioHeight, setAudioHeight] = useState(0);
  let audioStreams = new Map()

  useEffect(() =>  {
    if (!cancelled) {
      cancelled = true
      console.log("VC: ran here")
      userInfo.addChatroomsVc({setChatrooms: setChatrooms})
      socketio_vc.emit("chatroom_amnt_log")
    }

    // Properly make client disconnect on page refresh 
    const onBeforeUnload = () => {
      socketio_vc.disconnect()
    }
    window.addEventListener("beforeunload", onBeforeUnload)

    socketio_vc.on("connect", () => {
      console.log("VC: Client connected:", socketio_vc.id)
      console.log("VC: Client room: " + roomname)
    })

    socketio_vc.on("chatroom_amnt_log", (data: {
      roomname: string,
      amnt: number,
    }[]) => {
      console.log("VC: chatroom_amnt_log: ", data)
      console.log("VC: chatrooms: ", chatrooms)
      data.forEach((element) => 
        setChatrooms(
          chatrooms.map((current) => {
            if (current.roomname === element.roomname) {
              console.log("VC: match: ", current.roomname, element.roomname)
              return {
                roomname: current.roomname,
                amnt: element.amnt
              }
            } else {
              console.log("VC: difference: ", current.roomname, element.roomname)
              return {
                roomname: current.roomname,
                amnt: current.amnt
              }
            }
          })
        )
      )
    })

    socketio_vc.on("chatroom_amnt", (data: {
      roomname: string,
      amnt: number,
    }) => {
      console.log("VC: chatroom_amnt: ", data)
      console.log("VC: chatrooms: ", chatrooms)
      setChatrooms(
        chatrooms.map((current) => {
          if (current.roomname === data.roomname) {
            console.log("VC: match: ", current.roomname, data.roomname)
            return {
              roomname: current.roomname,
              amnt: data.amnt
            }
          } else {
            console.log("VC: difference: ", current.roomname, data.roomname)
            return {
              roomname: current.roomname,
              amnt: current.amnt
            }
          }
        })
      )
    })

    socketio_vc.on("connect_error", (error) => {
      console.log("VC: Socket connection error:", error.message)
    })

    socketio_vc.on('disconnect', () => {
      console.log("VC: Disconnected")
    })

    // Existing users connect to
    // the new user with the below
    socketio_vc.on('user-connected', (
      username,
      color,
      peerId
    ) => {
      console.log("VC: run this")
      console.log("VC: user-connected")
      console.log("VC: myPeer, ", myPeer)
      console.log("VC: users connected: ", users)
      console.log("VC: other peerId connected: ", peerId)
      setUsers((current) => [
        ...current,
        {username: username, color: color, peerId: peerId}
      ])
      connectToNewUser(
        username, 
        color, 
        yourStream, 
        peerId,
        [...users, {username: username, color: color, peerId: peerId}]
      )
    })

    socketio_vc.on('user-disconnected', (
      peerId: string
    ) => {
      console.log("VC: socketio_vc user-disconnected")
      console.log("VC: before remove users", users)
      setUsers((current) =>
        current.filter(
          (user) => user.peerId !== peerId
        )
      )
      disconnectUser(peers, peerId)
    })
   
    socketio_vc.on('log', (data: {
      username: string,
      color: string,
      peerId: string
    }[]) => {
      console.log("VC: LOG: ", data)
      console.log("VC: users connected LOG: ", users)
      copyUsers = Array.from(users)
      const copyData = Array.from(data)
      Array.prototype.push.apply(copyUsers, copyData)
      data.forEach((element) => 
        setUsers((current) => [
          ...current,
          element
        ])
      )
    })

    if (chatroomBtns && !cancelon) {
      cancelon = true

      console.log("VC: remove")
      socketio_vc.emit('remove')
      copyUsers = []
      setUsers([])
      if (!users.length) return
      console.log("VC: users: ", users)
      for (let i = 0; i < users.length; i++) {
        console.log("VC: users.length: ", users.length - 1)
        disconnectUser(peers, users[users.length - 1].peerId)
      }
    }

    if (!chatroomBtns && !cancelon) {      
      socketio_vc.emit('join-room', roomname)

      socketio_vc.on('roomname', (
        roomname: string
      ) => {
        console.log("VC: your roomname: ", roomname)
      })

      console.log("VC: clicked chatroom")
      cancelon = true

      myPeer = new Peer({
        host: "/",
        port: 3001
      })
      console.log("VC: myPeer", myPeer)
      stream = navigator.mediaDevices.getUserMedia({
        video: false,
        audio: true
      })

      stream.then((stream: MediaStream) => {
        yourStream = stream

        // This is for the new user who joins,
        // existing users in the room will use 
        // the below to call the new user
        myPeer.on('call', (call: MediaConnection) => {
          console.log("VC: myPeer call and users length: ", users.length)
          // You provide your stream
          call.answer(yourStream)

          // Existing users provide their stream
          call.on('stream', (userAudioStream: MediaStream) => {
            console.log("VC: peer's ID: ", call.peer)
            console.log("VC: existing users to connect: ", copyUsers)
            addAudioStream(userAudioStream, call.peer, copyUsers)
          })
        })

        // If you successfully connected to peerjs server,
        // send your new peer id to the socketio server
        // so peers know where to connect to with your id
        myPeer.on('open', (yourPeerId) => {
          console.log("VC: myPeer open")
          console.log("VC: yourPeerId: ", yourPeerId)
          addAudioStream(stream, "yourself", users)
          vcData.muteYourself(stream, audioRefs.current, setMic)
          console.log("VC: LOG emitted...")
          socketio_vc.emit('log', roomname)
          socketio_vc.emit('setup-join-room', roomname, yourName, color, yourPeerId)
          socketio_vc.emit('roomname')
        })

      })
    }

    function addAudioStream(
      stream: MediaStream, 
      peerId: string,
      users: {
        username: string,
        color: string,
        peerId: string
      }[]
    ) {
      console.log("VC: existing users to connect 2: ", users)
      const index = users.findIndex(
        (element) => element.peerId === peerId
      )

      if (index === -1) {
        console.log("VC: index not found")
        console.log("VC: inf users", users)
        console.log("VC: inf peerId", peerId)
        return
      }

      console.log("VC: USERS: ", users)
      console.log("VC: index of addAudioStream: ", index)
      audioRefs.current[index].srcObject = stream
      console.log("VC: audioRefs.current[index].srcObject", 
        audioRefs.current[index].srcObject)
      audioRefs.current[index].addEventListener('loadedmetadata', () => {
        audioRefs.current[index].play()
      })
      console.log("VC: audioRefs: ", audioRefs)
      console.log("VC: audioIndicatorRefs: ", audioIndicatorRefs)

      const audioContext = new AudioContext()
      const mediaStreamSource = audioContext.createMediaStreamSource(stream)
      const analyserNode = audioContext.createAnalyser()
      analyserNode.fftSize = AUDIO_WINDOW_SIZE
      mediaStreamSource.connect(analyserNode)
      const bufferLength = analyserNode.frequencyBinCount
      const dataArray = new Uint8Array(bufferLength)

      function processAudio() {
        analyserNode.getByteFrequencyData(dataArray)
        if (!analyserCanvasLeft.current ||
          !analyserCanvasRight.current ||
          !analyserCanvasHolderLeft.current ||
          !analyserCanvasHolderRight.current
        ) return
        
        if (index === 0) {
          vcData.draw(
            bufferLength, 
            dataArray,
            analyserCanvasLeft.current,
            analyserCanvasRight.current,
            analyserCanvasHolderLeft.current,
            analyserCanvasHolderRight.current,
            setAudioWidth,
            setAudioHeight,
          )
        }

        const averageVolume = dataArray.reduce((acc, val) => acc + val, 0) / bufferLength
        vcData.updateSpeakerIndicator(
          index, 
          averageVolume > VOLUME_THRESHOLD,
          audioIndicatorRefs.current,
          namePlateRefs.current,
        )

        requestAnimationFrame(processAudio)
      }
    
      processAudio()

      audioStreams.set(index, { stream, analyserNode })
    }

    function removeAudioStream(
      peerId: string,
      users: {
        username: string,
        color: string,
        peerId: string
      }[]
    ) {
      const index = users.findIndex((user) => user.peerId === peerId)
      const streamData = audioStreams.get(index.toString())
      if (streamData) {
        streamData.stream.getTracks().forEach(
          (track: MediaStreamTrack) => track.stop()
        );
        streamData.analyserNode.disconnect()
        audioStreams.delete(index.toString())
      }
      console.log("VC: audioRefs remove: ", audioRefs.current)
    }

    // Existing users in the room
    // will connect to the new user
    function connectToNewUser(
      username: string, 
      color: string, 
      stream: MediaStream, 
      peerId: string,
      users: {
        username: string,
        color: string,
        peerId: string
      }[]
    ) {
      console.log("VC: connect to new user")
      console.log("VC: setUsers users now: ", {
        name: username,
        color: color,
        peerId: peerId
      })
      console.log("VC: setUsers users: ", users)
      // You provide your stream
      const call = myPeer.call(peerId, stream)
      console.log("VC: users ", users)

      // New user provides their stream
      call.on('stream', (userAudioStream: MediaStream) => {
        console.log("VC: Peer's ID: ", call.peer)
        addAudioStream(userAudioStream, call.peer, users)
      })

      call.on('close', () => {
        removeAudioStream(call.peer, users)
      })

      peers[peerId as keyof typeof peers] = call
    }

    function disconnectUser(peers: peer, peerId: string) {
      console.log("VC: before remove users", users)
      //console.log("VC: yourId before user remove", yourId)
      console.log("VC: user's id remove", peerId)

      if (peers[peerId as keyof typeof peers]) peers[peerId as keyof typeof peers].close()

      removeAudioStream(peerId, users)
    }

    return () => {
      console.log("VC: off")
      socketio_vc.off()
    }
  }, [
    users, chatroomBtns
  ])

  function clickChatBtn(roomname: string) {
    console.log("VC: roomname: ", roomname)
    setRoomname(roomname)
    setUsers([{username: yourName, color: color, peerId: "yourself"}])
    setChatroomBtns(false)
  }

  return (
    <div id="voicechat-page" 
      className={`voicechat-page ${blur ? "blur" : ""} ${vc ? "active" : ""}`} 
      tabIndex={vc ? 0 : -1}
      inert={!vc}
    >
      <div 
        id="voice-chatroom-btns-page3" 
        className={`voice-chatroom-btns-page ${chatroomBtns ? "active" : "" }`}
      >
        <form id="voice-name-home" onSubmit={
          (e) => userInfo.handleSubmit({
            event: e, 
            yourName: yourName, 
            yourMessage: yourMessage, 
            color: color,
            socketio: socketio_vc, 
            setYourMessage: setYourMessage
          })
        }>
          <input
            value={yourName}
            onChange={(e) => userInfo.updateName({
              newName: e.target.value, 
              socketio: socketio_vc, 
              setCookieValue: setCookieValue
            })} 
            type="text" 
            id="home-voice-nme" 
            placeholder="Name" 
            size={58}
            autoComplete="off"
          />
          <button
            id="voice-colorpicker-home" 
            className="ti ti-palette"
            style={{
              color: color,
            }}
            onClick={() => setCookieValue("color", userInfo.getRandomColor())}
          />
        </form>
        <div className="voice-chatroom-btns">
          <li className="header">Voice Chatrooms</li>
          <li className="chatroom-btns">
            {chatrooms.map((chatroom, i) => (
              <div
                key={i}
                className="vc-inline"
              >
                <button 
                  className="hoverButton chatroom-btns" 
                  onClick={function() { clickChatBtn(chatroom.roomname); cancelon = false }}
                >
                  {chatroom.roomname}
                  <div className="vc-arrow-right ti ti-arrow-right"/>
                </button>
                <div className="vc-left">{chatroom.amnt} / 10</div>
              </div>
            ))}
          </li>							
        </div>
      </div>

      <div 
        id="voice-chatroom" 
        className={`voice-chatroom ${chatroomBtns ? "" : "active" }`}
      >
        <div id="voice-chat" className="voice-chat">
          <form id="voice-message" onSubmit={(e) => userInfo.handleSubmit({
            event: e, 
            yourName: yourName, 
            yourMessage: yourMessage, 
            color: color,
            socketio: socketio_vc, 
            setYourMessage: setYourMessage
          })}>
            <button 
              type="submit" 
              id="voice-send"
              value="Send" 
              className={`hoverButton ti ${mic ? 'ti-microphone green' :
                "ti-microphone-off red"}`}
              onClick={() => vcData.microphone(stream, mic, setMic)}
            />
          </form>
          <div id="voice-log">
            {users.filter(username => vcData.blockInArray(username, blockData)).map((user, i) => (
              <li key={i}
                className={`name-plate ${user.peerId === "yourself" ? "yourself" : ""}`} 
                style={{color: user.color}}
                ref={(node) => {
                  if (node) {
                    namePlateRefs.current[i] = node
                  }
                }}
              >
                {user.username}
                <div 
                  className="ti"
                  ref={(node) => {
                    if (node) {
                      audioIndicatorRefs.current[i] = node
                    }
                  }}
                />
                <audio
                  ref={(node) => {
                    if (node) {
                      audioRefs.current[i] = node
                    }
                  }}
                ></audio>
              </li>
            ))} 
          </div>
          <div
            ref={analyserCanvasHolderRight} 
            className="voice-visualizer-left"
          >
            <canvas 
              ref={analyserCanvasRight} 
              width={audioWidth}
              height={audioHeight}
              className="analyser-canvas" 
            />
          </div>
          <div
            ref={analyserCanvasHolderLeft}
            className="voice-visualizer-right"
          >
            <canvas 
              ref={analyserCanvasLeft} 
              width={audioWidth}
              height={audioHeight}
              className="analyser-canvas" 
            />
          </div>
          <form id="voice-name" onSubmit={(e) => userInfo.handleSubmit({
            event: e, 
            yourName: yourName, 
            yourMessage: yourMessage, 
            color: color,
            socketio: socketio_vc, 
            setYourMessage: setYourMessage
          })}>
            <button
              id="voice-backarrow" 
              className="ti ti-logout voice-backarrow hoverButton"
              onClick={function() { setChatroomBtns(true); cancelon = false }}
            />
            <input 
              value={yourName}
              onChange={(e) => setCookieValue("name", e.target.value)} 
              type="text" 
              id="voice-nme" 
              placeholder="Name" 
              size={58}
              autoComplete="off"
            />
            <button
              id="voice-colorpicker" 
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