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
    name: string
  }[]>([])
  const [users, setUsers] = useState<{
    name: string,
    color: string,
    peerId: string
  }[]>([])
  type peer = { a: MediaConnection }
  const peers: peer = {} as peer
  const [mic, setMic] = useState(false)
  const [chatroomBtns, setChatroomBtns] = useState(true)
  const indexRefs = useState([])
  const analyserCanvasHolderLeft = useRef<HTMLDivElement>(null)
  const analyserCanvasLeft = useRef<HTMLCanvasElement>(null)
  const analyserCanvasHolderRight = useRef<HTMLDivElement>(null)
  const analyserCanvasRight = useRef<HTMLCanvasElement>(null)
  const audioRefs = useRef<HTMLAudioElement[]>([])
  const audioIndicatorRefs = useRef<HTMLDivElement[]>([])
  const namePlateRefs = useRef<HTMLLIElement[]>([])
  // Global variables to keep track of audio streams and their volume level
  const VOLUME_THRESHOLD = 30 // Adjust this threshold to suit your needs
  const LOW_GAIN_VALUE = 0.5
  const AUDIO_WINDOW_SIZE = 256
  const [audioWidth, setAudioWidth] = useState(0);
  const [audioHeight, setAudioHeight] = useState(0);
  //const [yourId, setYourId] = useState(0);
  let audioStreams = new Map()

  useEffect(() =>  {
    if (!cancelled) {
      userInfo.addChatrooms({setChatrooms: setChatrooms})
    }

    // Properly make client disconnect on page refresh 
    const onBeforeUnload = () => {
      socketio_vc.disconnect()
    }
    window.addEventListener("beforeunload", onBeforeUnload)

    socketio_vc.on("connect", () => {
      console.log("VC: Client connected:", socketio_vc.id)
      console.log("VC: Client room: " + roomname)
      //socketio_vc.emit('get-id')
    })

    /*
    socketio_vc.on("get-id", (id: number) => {
      console.log("VC: Setting id: ", id)
      setYourId(id)
    })
    */

    socketio_vc.on("connect_error", (error) => {
      console.log("VC: Socket connection error:", error.message)
    })

    socketio_vc.on('disconnect', () => {
      console.log("VC: Disconnected")
    })

    socketio_vc.on('log', (data: {
      username: string,
      color: string,
      peerId: string
    }[]) => {
      console.log("VC: LOG: ", data)
      console.log("VC: users connected: ", users)
      data.forEach((element) => 
        connectToNewUser(
          element.username,
          element.color, 
          yourStream, 
          element.peerId,
        )
      )
    })

    socketio_vc.on('user-connected', (
      username: string,
      color: string,
      peerId: string
    ) => {
      console.log("VC: socketio_vc user-connected")
      console.log("VC: myPeer, ", myPeer)
      console.log("VC: users connected: ", users)
      console.log("VC: other peerId connected: ", peerId)
      connectToNewUser(
        username, 
        color, 
        yourStream, 
        peerId,
      )
    })
    
    socketio_vc.on('user-disconnected', (
      username: string, 
      peerId: string
    ) => {
      console.log("VC: socketio_vc user-disconnected")
      disconnectToNewUser(username, peers, peerId)
    })
    
    return () => {
      console.log("VC: off")
      socketio_vc.off()
      cancelled = true
    }
  }, [socketio_vc])

  function clickChatBtn(roomname: string) {
    console.log("VC: roomname: ", roomname)
    setRoomname(roomname)
    setChatroomBtns(false)
    setUsers([{name: yourName, color: color, peerId: "yourself"}])
    //console.log("VC: yourId: ", yourId)

    myPeer = new Peer(undefined, {
      host: "/",
      port: 3001
    })
    console.log("VC: myPeer", myPeer)
    stream = navigator.mediaDevices.getUserMedia({
      video: false,
      audio: true
    })

    console.log("VC: myPeer: ", myPeer)
    console.log("VC: stream: ", stream)

    stream.then((stream: MediaStream) => {
      // Below is for yourself
      vcData.muteYourself(stream, audioRefs.current, setMic)
      addAudioStream(stream, 0)
      yourStream = stream

      // For a new peer connecting to you,
      // you provide your mediaStream back
      myPeer.on('call', (call: MediaConnection) => {
        console.log("VC: myPeer call and users length: ", users.length)
        call.answer(yourStream)
        //peerCall = call
        // Below is the peer providing you
        // their mediaStream back too
        call.on('stream', (userAudioStream: MediaStream) => {
          console.log("VC: users.length - 1: ", users.length + 1)
          addAudioStream(userAudioStream, users.length + 1)
        })
      })

      // If you successfully connected to peerjs server,
      // send your new peer id to the socketio server
      // so peers know where to connect to with your id
      myPeer.on('open', (yourPeerId) => {
        console.log("VC: myPeer open")
        console.log("VC: yourPeerId: ", yourPeerId)
        socketio_vc.emit('join-room', roomname, yourName, color, yourPeerId)
        socketio_vc.emit('log')
      })
    })
  }

  function updateSpeakerIndicator(index: number, isActiveSpeaker: boolean) {
    audioIndicatorRefs.current[index].classList.toggle('ti-volume', isActiveSpeaker)
    audioIndicatorRefs.current[index].classList.toggle('volume-indicator', isActiveSpeaker)
    namePlateRefs.current[index].classList.toggle('highlight-speaker', isActiveSpeaker)
  }

  function addAudioStream(stream: MediaStream, index: number) {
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
    //analyserNode.smoothingTimeConstant = 0.4;
    const bufferLength = analyserNode.frequencyBinCount
    const dataArray = new Uint8Array(bufferLength)

    /*
    const audioContextBass = new AudioContext()

    const bassFilter = audioContextBass.createBiquadFilter()
    bassFilter.type = "lowshelf"
    bassFilter.frequency.value = 20000000
    bassFilter.gain.value = 10000000

    const mediaStreamSourceBass = audioContextBass.createMediaStreamSource(stream)
    const analyserNodeBass = audioContextBass.createAnalyser()
    analyserNodeBass.fftSize = AUDIO_WINDOW_SIZE
    mediaStreamSourceBass.connect(analyserNodeBass)
    //bassFilter.connect(analyserNodeBass)
    const bufferLengthBass = analyserNodeBass.frequencyBinCount
    const dataArrayBass = new Uint8Array(bufferLengthBass)
    */

    function processAudio() {
      // console.log("VC: Processing...")
      analyserNode.getByteFrequencyData(dataArray)
      //analyserNodeBass.getByteFrequencyData(dataArrayBass)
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
        //draw(bufferLengthBass, dataArrayBass)
      }

      const averageVolume = dataArray.reduce((acc, val) => acc + val, 0) / bufferLength
      updateSpeakerIndicator(index, averageVolume > VOLUME_THRESHOLD)

      requestAnimationFrame(processAudio)
    }
  
    processAudio()

    audioStreams.set(index, { stream, analyserNode })
  }

  function removeAudioStream(username: string, id: number) {
    const streamData = audioStreams.get(id.toString())
    if (streamData) {
      streamData.stream.getTracks().forEach(
        (track: MediaStreamTrack) => track.stop()
      );
      streamData.analyserNode.disconnect()
      audioStreams.delete(id.toString())
    }
    console.log("VC: audioRefs remove: ", audioRefs.current)
    // const index = audioRefs.current.findIndex(id.toString())
    //audioRefs.current[id].remove()
  }

  function connectToNewUser(
    username: string, 
    color: string, 
    stream: MediaStream, 
    peerId: string,
  ) {
    console.log("VC: connect to new user")
    const call = myPeer.call(peerId, stream)
    setUsers((current) => [
      ...current,
      {name: username, color: color, peerId: peerId}
    ])
    console.log("VC: users ", {name: username, color: color, peerId: peerId})
    call.on('stream', (userAudioStream: MediaStream) => {
      const index = users.findIndex((user) => user.peerId === peerId)
      console.log("VC: before index of addAudioStream: ", users.length + 1)
      addAudioStream(userAudioStream, users.length + 1)
    })
    call.on('close', () => {
      const index = users.findIndex((user) => user.peerId === peerId)
      removeAudioStream(username, index)
    })

    peers[peerId as keyof typeof peers] = call
  }

  function disconnectToNewUser(username: string, peers: peer, peerId: string) {
    console.log("VC: before remove users", users)
    //console.log("VC: yourId before user remove", yourId)
    console.log("VC: user's id remove", peerId)
    if (peers[peerId as keyof typeof peers]) peers[peerId as keyof typeof peers].close()
    const index = users.findIndex((user) => user.peerId === peerId)
    console.log("VC: before remove users", users)
    setUsers((current) =>
      current.filter(
        (user) => user.peerId !== peerId
      )
    )
    removeAudioStream(username, index)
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
            {chatrooms.map((chatroom) => (
              <button 
                key={chatroom.name} 
                className="hoverButton chatroom-btns" 
                onClick={() => clickChatBtn(chatroom.name)}
              >
                {chatroom.name}
                <div className="vc-arrow-right ti ti-arrow-right"/>
              </button>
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
              <li key={user.peerId}
                className={`name-plate ${user.peerId === "yourself" ? "yourself" : ""}`} 
                style={{color: user.color}}
                ref={(node) => {
                  if (node) {
                    namePlateRefs.current[i] = node
                  }
                }}
              >
                {user.name}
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
              onClick={() => setChatroomBtns(true)}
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