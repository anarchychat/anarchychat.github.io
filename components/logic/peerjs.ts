import { Peer } from "peerjs"

const prod = process.env.NODE_ENV === 'production'
//const prod = false
var host: string = "localhost"
var port: number = 3001
var secure: boolean = false

if (!prod) {
  console.log("PEERJS: Development Mode")
  host = window.location.hostname.toString()
  port = 3001
  secure = false
} else {
  console.log("PEERJS: Production Mode")
  host = "peer." + window.location.host.toString()
  port = 443
  secure = true
}

export const myPeer: Peer = new Peer({
  host: host,
  port: port,
  path: "/",
  secure: secure
})
