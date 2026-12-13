"use client"

import { useState, useEffect, memo } from "react"
import dynamic from "next/dynamic"
import React from 'react'
import Topbar from "@/components/layout/topbar"
import Sidebar from "@/components/layout/sidebar"
import Bg from "@/components/ui/bg"
import Block from "@/components/ui/block"
import Chat from "@/components/ui/chat"
import Draw from "@/components/ui/draw"
import Game from "@/components/ui/game"
import Music from "@/components/ui/music"
import Dm from "@/components/ui/dm"
import Vc from "@/components/ui/vc"
import * as music from "@/components/ui/music"
import * as userInfo from "@/components/logic/userInfo"
import * as cookie from "@/components/logic/cookie"
import * as dmIndicator from "@/components/ui/dm"

var domLoaded: boolean = false
var cancelled: boolean = false

export default function FrontPage() {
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

  const [game, setGame] = useState(false)
  const [draw, setDraw] = useState(false)
  const [chat, setChat] = useState(false)
  const [block, setBlock] = useState(false)
  const [music, setMusic] = useState(false)
  const [bg, setBg] = useState(false)
  const [dm, setDm] = useState(false)
  const [vc, setVc] = useState(false)
  const [blur, setBlur] = useState(false)
  const [b1, setB1] = useState(false)
  const [b2, setB2] = useState(false)
  const [b3, setB3] = useState(false)
  const [b4, setB4] = useState(false)
  const [b5, setB5] = useState(false)
  const [b6, setB6] = useState(false)
  const [bgInput, setBgInput] = useState("")
  const [gameInput, setGameInput] = useState("")
  const [savedMusicInput, setSavedMusicInput] = useState("")
  const [blockData, setBlockData] = useState<string[]>([])
  const [yourName, setYourName] = useState("")
  const [color, setColor] = useState("")
  const [yourId, setYourId] = useState("")
  const [peerId, setPeerId] = useState<{
    username: string,
    color: string,
    id: string,
  }>({username: "", color: "", id: ""})
  const [openDm, setOpenDm] = useState(false)
  const [unreadMsgs, setUnreadMsgs] = useState(0)

  useEffect(() => {
    if (!cancelled) {
      domLoaded = true

      // For new users, open chat
      setChat(true)

      // For remembering which home page you are on
      if (getCookieValue("btn", "") !== "chat") {
        btnHandler(getCookieValue("btn", "") as string)
      }

      setBlur(getCookieValue("blur", "") as boolean)
      setGameInput(getCookieValue("game", "") as string)
      setSavedMusicInput(getCookieValue("music", "") as string)

      // Background
      const getValue = getCookieValue("bg", "") as string[]
      changeBg(getValue[1], getValue[0])
      setBgInput(getValue[0])

      setYourName(getCookieValue("name", "Guest") as string)
      setColor(getCookieValue("color", "") as string)
      setBlockData(getCookieValue("block", "") as string[])
      console.log("FRONTPAGE: getCookieValue dm tab indicator: ", getCookieValue("dm-tab-indicator", 0) as number)
      setUnreadMsgs(getCookieValue("dm-tab-indicator", 0) as number)
    }

    return () => {
      cancelled = true
    }
  }, [])

  function setCookieValue(
    name: string, 
    value: string | boolean | any[] | dmSave | number | dmChatroomIndicator | dmChatroomGrey
  ): 
    void
  {
    if (!domLoaded) return
    if (name === "name") {
      cookie.setCookie(name, value as string)
      setYourName(value as string)
    }
    if (name === "color") {
      cookie.setCookie(name, value as string)
      setColor(value as string)
    }
    if (name === "block") {
      setBlockData((current) => [
        ...current,
        value as string
      ])
      let setter = blockData
      setter.push(value as string)
      console.log("blockData: ", setter)
      cookie.setCookie("block", setter)
    }
    if (name === "dm-clear") {
      cookie.setCookie("dm", [])
    }
    if (name === "dm-indicator") {

    }
    if (name === "dm") {
      var getData = getCookieValue("dm", "")
      if (getData === "") {
        getData = []
      }
      var newData = getData as any[]
      var yourData: any = ""
      const propOwn = Object.getOwnPropertyNames(value)

      if (propOwn.length === 1) {
        console.log("frontpage: grey true")
        yourData = value as dmChatroomGrey
        const index = newData.findIndex(curr => curr.user.id === yourData.user.id)
          console.log("frontpage: finding grey")
        if (index !== -1) {
          console.log("frontpage: grey found: ", yourData.user.grey)
          newData[index].user.grey = yourData.user.grey
        }

        console.log("FRONTPAGE: grey newData: ", newData)
        var setData = JSON.stringify(newData)

        //console.log("FRONTPAGE: setData: ", setData)
        cookie.setCookie(name, setData)

        return
      }

      console.log("frontpage: grey false")
      yourData = value as dmSave
      console.log("FRONTPAGE: yourData: ", yourData)
      const index = newData.findIndex(curr => curr.user.id === yourData.user.id)
      if (index !== -1) {
        console.log("FRONTPAGE: index: ", index)
        newData[index].user.unreadMsgs = yourData.user.unreadMsgs
        newData[index].user.lastMsg = yourData.user.lastMsg
        newData[index].user.grey = yourData.user.grey
        newData[index].data.unshift(
          {
            username: yourData.data.username,
            message: yourData.data.message,
            color: yourData.data.color,
            id: yourData.data.id,
          }
        )
      } else {
        console.log("FRONTPAGE: index: not found")
        newData.push(
          {
            user: {
              username: yourData.user.username,
              color: yourData.user.color,
              id: yourData.user.id,
              unreadMsgs: yourData.user.unreadMsgs,
              lastMsg: yourData.user.lastMsg,
              grey: yourData.user.grey,
            },
            data: [{
              username: yourData.data.username,
              message: yourData.data.message,
              color: yourData.data.color,
              id: yourData.data.id,
            }]
          }
        )
      }

      console.log("FRONTPAGE: newData: ", newData)
      var setData = JSON.stringify(newData)

      //console.log("FRONTPAGE: setData: ", setData)
      cookie.setCookie(name, setData)
    }
    if (name === "unblock") {
      setBlockData((current) => current.filter((username) => 
        username !== value
      ))
      let setter = blockData.filter((username) =>
        username !== value
      )
      console.log("blockData: ", setter)
      cookie.setCookie("block", setter)
    }
    if (name === "unblock-all") {
      console.log("CALLED")
      setBlockData([])
      let setter: string[] = []
      console.log("blockData: ", setter)
      cookie.setCookie("block", setter)
    }
    if (name === "btn") {
      cookie.setCookie(name, value as string)
      btnHandler(value as string)
    }
    if (name === "blur") {
      cookie.setCookie(name, value as boolean)
      setBlur(value as boolean)
    }
    if (name === "game") {
      cookie.setCookie(name, value as string)
      setGameInput(value as string)
    }
    if (name === "music") {
      cookie.setCookie(name, value as string)
      console.log("MUSIC VALUE: ", value as string)
      setSavedMusicInput(value as string)
    }
    // Backgrounds
    console.log("debug: ", name, value)
    const bgNum = ["b1", "b2", "b3",
      "b4", "b5", "b6"
    ]
    for (const num of bgNum) {
      if (name === num) {
        cookie.setCookie("bg", [value as string, name])
        console.log("bg value: ", value)
        changeBg(name as string, value as string)
      }
    }
    if (name === "cust") {
      cookie.setCookie("bg", [value as string, name])
      console.log("bg value: ", value)
      setBgInput(value as string)
    }
    if (name === "no-bg") {
      cookie.setCookie("bg", [value as string, name])
      console.log("bg value: ", value)
      setBgInput(value as string)
    }
    // End of backgrounds
    if (name === "dm-tab-indicator") {
      console.log("FRONTPAGE: set cookie")
      const currentNum = getCookieValue("dm-tab-indicator", 0) as number

      console.log("FRONTPAGE: parsing json: ", currentNum)
      const added: number = currentNum + 1

      const json_str_set: dmIndicator = { num: added }
      cookie.setCookie("dm-tab-indicator", JSON.stringify(json_str_set))
      setUnreadMsgs(added as number)
    }
    if (name === "dm-tab-clear-indicator") {
      const obj: dmIndicator = { num: value as number }
      cookie.setCookie("dm-tab-indicator", JSON.stringify(obj))
      setUnreadMsgs(0)
    }
    /*
    if (name === "dm-chatroom-indicator") {
      var getData = getCookieValue("dm", "")
      if (getData === "") {
        getData = []
      }
      var newData = getData as any[]

      // yourData is peerId
      const yourData = value as dmChatroomIndicator
      const index = newData.findIndex(curr => curr.user.id === yourData.peerId)
      if (index === -1) return
      console.log("FRONTPAGE: index: ", index)
      newData[index].user.unreadMsgs = yourData.unreadMsgs

      const setData = JSON.stringify(newData)

      console.log("FRONTPAGE: setData: ", setData)
      cookie.setCookie(name, setData)
    }
    */
  }

  function getCookieValue(name: string, defaultValue: string | boolean | number): 
    string | string[] | boolean | dmSaveArr | any[] | number | dmIndicator
  {
    console.log("name: ", name, "name-return: ", cookie.getCookie(name))
    if (cookie.getCookie(name)) {
      if (name === "dm") {
        var json_str_get = cookie.getCookie(name) as string
        console.log("FRONTPAGE: json_str_get: ", json_str_get)

        console.log("DM: getCookieValue", json_str_get)
        return json_str_get
      }
      if (name === "dm-tab-indicator") {
        const json_str_get = cookie.getCookie(name) as dmIndicator
        console.log("FRONTPAGE: got cookie: ", json_str_get)

        console.log("DM: getCookieValue", json_str_get.num)
        return json_str_get.num
      }
      return cookie.getCookie(name)
    }
    console.log("did not get any cookie data...")
    if (name === "name") {
      const username = defaultValue as string + userInfo.getRandomDigit()
      console.log("name: ", username)
      setCookieValue("name", username)
      return defaultValue as string + userInfo.getRandomDigit()
    }
    if (name === "dm") {
      return ""
    }
    if (name === "color") {
      const color = userInfo.getRandomColor()
      setCookieValue("color", color)
      return "" + userInfo.getRandomColor()
    }
    if (name === "block") {
      setCookieValue("unblock-all", "")
      return []
    }
    if (name === "btn") {
      setCookieValue("btn", "")
      return ""
    }
    if (name === "blur") {
      setCookieValue("blur", false)
      return ""
    }
    if (name === "game") {
      setCookieValue("game", "")
      return ""
    }
    if (name === "music") {
      console.log("did not find music")
      setCookieValue("music", "")
      return ""
    }
    if (name === "dm-tab-indicator") {
      console.log("FRONTPAGE: no cookie")
      const obj: dmIndicator = { num: defaultValue as number }
      cookie.setCookie("dm-tab-indicator", JSON.stringify(obj))
      return 0
    }
    if (name === "dm-chatroom-indicator") {
      var getData = getCookieValue("dm", "")
      if (getData === "") {
        getData = []
      }
      var newData = getData as any[]

      // yourData is peerId
      const yourData = defaultValue as string
      const index = newData.findIndex(curr => curr.user.id === yourData)

      if (index === -1) {
        console.log("FRONTPAGE: dm-tab-indicator index: NOT FOUND")
        console.log("FRONTPAGE: getData: ", getData)
        console.log("FRONTPAGE: newData: ", newData)
        console.log("FRONTPAGE: yourData: ", yourData)
        return 0
      }
      console.log("FRONTPAGE: index: ", index)
      console.log("FRONTPAGE: unreadMsgs: ", newData[index].user.unreadMsgs)
      return newData[index].user.unreadMsgs as number
    }
    if (name === "bg") {
      setCookieValue("no-bg", "")
      return ""
    }
    return ""
  }

  function changeBg(bg: string, url: string) {
    const type = ["b1", "b2", "b3", "b4", "b5", "b6"]
    const set = [setB1, setB2, setB3, setB4, setB5, setB6]
    const bgBool = [b1, b2, b3, b4, b5, b6]
    for (const name of set) {
      name(false)
    }

    for (let i=0; i < set.length; i++) {
      if (bg == type[i]) {
        setBgInput(url)
        set[i](!bgBool[i])
        if (!bgBool[i] === false) {
          console.log("bg NONE")
          setCookieValue("no-bg", "")
          setBgInput("")
        }
        console.log("bgBool[i]: ", !bgBool[i])
      }
    }   
  }

  function unsetAll() {
    for (const setValue of [
      setGame,
      setDraw,
      setChat,
      setBlock,
      setMusic,
      setBg,
      setDm,
      setVc
    ]) {
      setValue(false);
    }
  }

  function btnHandler(btn: string) {
    console.log("name: " + btn);
    for (const [name, getValue, getSetter] of [
      ["game", game, setGame],
      ["draw", draw, setDraw],
      ["chat", chat, setChat],
      ["block", block, setBlock],
      ["music", music, setMusic],
      ["bg", bg, setBg],
      ["dm", dm, setDm],
      ["vc", vc, setVc],
    ] as const) {
      if (btn === name) {
        if (btn === "dm") {
          setUnreadMsgs(0)
          setCookieValue("dm-tab-clear-indicator", 0)
        }
        if (getValue) {
          console.log("true: " + name);
          unsetAll();
          getSetter(false);
          break;
        } else {
          console.log("false: " + name);
          unsetAll();
          getSetter(true);
          break;
        }
      }
    }
  }

  return (
    <>
      {bgInput ? (
        <div
          dangerouslySetInnerHTML={{
          __html: `
          <video 
            class="video-background" 
            autoPlay
            loop
            muted
            playsinline
            style="opacity: 0.6"
            src=${bgInput}
          >
          </video>
          `
          }}
        />
      ):(<></>)
      }
      <div className="main" id="gridLayer">
            <Topbar blur={blur} />
            <Sidebar 
              blur={blur}
              game={game}
              draw={draw}
              chat={chat}
              block={block}
              music={music}
              bg={bg}
              dm={dm}
              vc={vc}
              setCookieValue={setCookieValue}
              unreadMsgs={unreadMsgs}
            />
          <div className="mid" style={{ 'gridArea': 'mid', 'zIndex': '0' }}>
            <Bg 
              bg={bg} 
              blur={blur}
              b1={b1}
              b2={b2}
              b3={b3}
              b4={b4}
              b5={b5}
              b6={b6}
              setCookieValue={setCookieValue}
            />
            <Block 
              block={block} 
              blur={blur} 
              blockData={blockData} 
              color={color as string}
              setCookieValue={setCookieValue}
            />
            <Chat 
              chat={chat} 
              blur={blur} 
              blockData={blockData}
              yourName={yourName as string}
              color={color as string}
              setCookieValue={setCookieValue}
              yourId={yourId}
              setPeerId={setPeerId}
              setOpenDm={setOpenDm}
            />
            <Draw 
              draw={draw} 
              blur={blur} 
              blockData={blockData}
              yourName={yourName as string}
              color={color as string}
              setCookieValue={setCookieValue}
            />
            <Game 
              game={game}
              gameInput={gameInput} 
              blur={blur}
              setCookieValue={setCookieValue} 
            />
            <Music 
              music={music}
              savedMusicInput={savedMusicInput} 
              blur={blur} 
              setCookieValue={setCookieValue} 
            />
            <Dm 
              dm={dm} 
              blur={blur} 
              blockData={blockData} 
              yourName={yourName as string}
              color={color as string}
              setCookieValue={setCookieValue}
              yourId={yourId}
              setYourId={setYourId}
              peerId={peerId}
              openDm={openDm}
              setOpenDm={setOpenDm}
              getCookieValue={getCookieValue}
            />
            <Vc 
              vc={vc} 
              blur={blur} 
              blockData={blockData} 
              yourName={yourName as string}
              color={color as string}
              setCookieValue={setCookieValue}
            />
          </div>
      </div>
      
      <div className="performance-mode" id="performance-mode">
        <div style={{ 'display': 'inline' }}>Performance Mode Activated! </div>
        <i className="ti ti-leaf" style={{ 'display': 'inline' }}></i>
      </div>
    </>
  );
}