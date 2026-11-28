let isAudioVisualizerRunning = false

export function setAnalyserCanvasSize(
  analyserCanvasHolderLeft: HTMLDivElement,
  analyserCanvasHolderRight: HTMLDivElement,
  setAudioWidth: React.Dispatch<React.SetStateAction<number>>,
  setAudioHeight: React.Dispatch<React.SetStateAction<number>>,
) {
  // console.log("VC: ANALYSER LOADING")
  if (!analyserCanvasHolderRight) return
  if (!analyserCanvasHolderLeft) return

  const width = analyserCanvasHolderRight.offsetWidth
  const height = analyserCanvasHolderRight.offsetHeight

  setAudioWidth(width)
  setAudioHeight(height)

  console.log("VC: ANALYSER PASS: ", width, height)
}

export function muteYourself(
  stream: MediaStream, 
  audioRefs: HTMLAudioElement[],
  setMic: React.Dispatch<React.SetStateAction<boolean>>
) {
  audioRefs[0].muted = true
  setMic(false)
  isAudioVisualizerRunning = false
  stream.getAudioTracks()[0].enabled = false
}

export function microphone(
  stream: Promise<MediaStream>,
  mic: boolean,
  setMic: React.Dispatch<React.SetStateAction<boolean>>
) {
  setMic(!mic)

  if (!mic === true) {
    isAudioVisualizerRunning = true
    stream.then((stream: MediaStream) => {
      stream.getAudioTracks()[0].enabled = true
    })
    return
  }

  isAudioVisualizerRunning = false
  stream.then((stream: MediaStream) => {
    stream.getAudioTracks()[0].enabled = false
  })
}

export function updateSpeakerIndicator(
  index: number, 
  isActiveSpeaker: boolean,
  audioIndicatorRefs: HTMLDivElement[],
  namePlateRefs: HTMLLIElement[],
) {
  audioIndicatorRefs[index].classList.toggle('ti-volume', isActiveSpeaker)
  audioIndicatorRefs[index].classList.toggle('volume-indicator', isActiveSpeaker)
  namePlateRefs[index].classList.toggle('highlight-speaker', isActiveSpeaker)
}

export function blockInArray(item: {username: string}, blockData: string[]) {
  for (const blockedUsername of blockData) {
    if (item.username === blockedUsername) {
      console.log("VC: EQUAL")
      return false
    }
  }
  console.log("VC: NOT EQUAL")
  return true
}

export function draw(
  bufferLength: number,
  dataArray: Uint8Array<ArrayBuffer>,
  analyserCanvasLeft: HTMLCanvasElement,
  analyserCanvasRight: HTMLCanvasElement,
) {
  if (!analyserCanvasRight || 
    !analyserCanvasLeft) return
  const ctxRight = analyserCanvasRight.getContext('2d') as CanvasRenderingContext2D
  const ctxLeft = analyserCanvasLeft.getContext('2d') as CanvasRenderingContext2D
  if (!ctxRight || !ctxLeft) return
  const sizeRight = analyserCanvasRight
  const sizeLeft = analyserCanvasLeft

  drawCanvasSide(bufferLength, dataArray, ctxRight, sizeRight)
  drawCanvasSide(bufferLength, dataArray, ctxLeft, sizeLeft)
}

function clearAudioVisualizer(
  analyserCanvasLeft: HTMLCanvasElement,
  analyserCanvasRight: HTMLCanvasElement  
) {
  if (!analyserCanvasRight || 
    !analyserCanvasLeft) return
  const ctxRight = analyserCanvasRight.getContext('2d') as CanvasRenderingContext2D
  const ctxLeft = analyserCanvasLeft.getContext('2d') as CanvasRenderingContext2D
  if (!ctxRight || !ctxLeft) return
  const sizeRight = analyserCanvasRight
  const sizeLeft = analyserCanvasLeft

  ctxLeft.clearRect(0, 0, sizeLeft.width, sizeLeft.height)
  ctxRight.clearRect(0, 0, sizeRight.width, sizeRight.height)
}

export class analyserAudio {
  private index: number
  private bufferLength: number
  private analyserCanvasLeft: HTMLCanvasElement
  private analyserCanvasRight: HTMLCanvasElement
  private VOLUME_THRESHOLD: number
  private audioIndicatorRefs: HTMLDivElement[]
  private namePlateRefs: HTMLLIElement[]
  private analyserNode: AnalyserNode
  private dataArray: Uint8Array<ArrayBuffer>
  private isProcessAudio: boolean

  public processAudio() {
    if (!this.isProcessAudio) return
    //console.log("VC: processAudio() analyserNode: ", this.analyserNode)
    //console.log("VC: still running")
    this.analyserNode.getByteFrequencyData(this.dataArray)

    console.log("VC: index: ", this.index)

    if (this.index === 0 && isAudioVisualizerRunning) {
      draw(
        this.bufferLength,
        this.dataArray,
        this.analyserCanvasLeft,
        this.analyserCanvasRight,
      )
    } else if (this.index === 0) {
      clearAudioVisualizer(
        this.analyserCanvasLeft,
        this.analyserCanvasRight
      )
    }

    const averageVolume = this.dataArray.reduce(
      (acc, val) => acc + val, 0
    ) / this.bufferLength

    updateSpeakerIndicator(
      this.index, 
      averageVolume > this.VOLUME_THRESHOLD,
      this.audioIndicatorRefs,
      this.namePlateRefs,
    )

    requestAnimationFrame(() => {this.processAudio()})
  }

  public constructor(
    stream: MediaStream,
    AUDIO_WINDOW_SIZE: number,
    analyserCanvasLeft: HTMLCanvasElement,
    analyserCanvasRight: HTMLCanvasElement,
    analyserCanvasHolderLeft: HTMLDivElement,
    analyserCanvasHolderRight: HTMLDivElement,
    index: number,
    setAudioWidth: React.Dispatch<React.SetStateAction<number>>,
    setAudioHeight: React.Dispatch<React.SetStateAction<number>>,
    VOLUME_THRESHOLD: number,
    audioIndicatorRefs: HTMLDivElement[],
    namePlateRefs: HTMLLIElement[]
  ) {
    const audioContext = new AudioContext()
    const mediaStreamSource = audioContext.createMediaStreamSource(stream)
    this.analyserNode = audioContext.createAnalyser()
    this.analyserNode.fftSize = AUDIO_WINDOW_SIZE
    mediaStreamSource.connect(this.analyserNode)
    this.bufferLength = this.analyserNode.frequencyBinCount
    this.dataArray = new Uint8Array(this.bufferLength)
    this.isProcessAudio = true

    this.index = index
    this.analyserCanvasLeft = analyserCanvasLeft
    this.analyserCanvasRight = analyserCanvasRight
    this.VOLUME_THRESHOLD = VOLUME_THRESHOLD
    this.audioIndicatorRefs = audioIndicatorRefs
    this.namePlateRefs = namePlateRefs

    setAnalyserCanvasSize(
      analyserCanvasHolderLeft,
      analyserCanvasHolderRight,
      setAudioWidth,
      setAudioHeight
    )

    this.processAudio()
  }

  public getAnalyserNode() {
    //console.log("VC: RETURNING analyserNode")
    //console.log("VC: analyserNode: ", this.analyserNode)
    return this.analyserNode
  }

  public killProcessAudio() {
    this.isProcessAudio = false
  }
}

export function drawCanvasSide(
    bufferLength: number,
    dataArray: Uint8Array<ArrayBuffer>,
    ctx: CanvasRenderingContext2D, 
    size: HTMLCanvasElement,
  ) {
    // Clear the canvas
    //ctx.fillStyle = '#0a0a0f';
    //ctx.fillRect(0, 0, size.width, size.height);
    
    ctx.clearRect(0, 0, size.width, size.height)
    
    // Add 50, 
    // No empty space at the end of audio visualizer canvas
    const height = size.height + 80;


    /* ORIG (Downside-up)
      x: (i * barWidth)             loop x + 1
      y: (size.height - barHeight)  564
      w: (barWidth -1)              0.54
      h: (barHeight)                0
    */

    /* Upside-down
      x: size.width - (X-ORIG)
      y: size.height - (Y-ORIG)
      w: (W-ORIG) * -1
      h: (H-ORIG) * -1 
    */

    /* Left-side
      Do this in CSS: transform: rotate(180deg);
    */

    /* Right-side
      const barWidth = size.height / bufferLength
      (size.width - barHeight),        // Y-ORIG 564
      size.height - ((i * barWidth)),  // X-ORIG loop x + 1
      (barHeight),                     // H-ORIG 0-1000
      (barWidth - 1) * -1,             // W-ORIG 0.54
    */

    /* The maximum value can be is 256 */
    dataArray.forEach((value, i) => {
        //const barHeight = currentHeight
        const barWidth = height / bufferLength
        const barHeight = value / 1.5

        // Color gradient based on frequency
        const hue = (i / bufferLength) * 270 + 240
        ctx.fillStyle = `hsl(${hue}, 70%, 50%)`

        //console.log("VC: x: ", (i * barWidth))            // X-ORIG
        //console.log("VC: y: ", (size.height - barHeight)) // Y-ORIG
        //console.log("VC: w: ", (barWidth -1))             // W-ORIG
        //console.log("VC: h: ", (barHeight))               // H-ORIG

        /*
          ctx.fillRect(
            size.width,   // x
            size.height,  // y
            -20,          // w
            -20,          // h
          )
        */

        ctx.fillRect(
          (size.width - barHeight),  // Y-ORIG 564
          size.height - ((i * barWidth)),             // X-ORIG loop x + 1
          (barHeight),                // H-ORIG 0-1000
          (barWidth - 1) * -1,             // W-ORIG 0.54
        )
    })
    
    /*
    ctx.fillStyle = 'white'  //white background          
    ctx.lineWidth = 2 //width of candle/bar
    ctx.strokeStyle = '#d5d4d5' //color of candle/bar
    const space = size.width / dataParm.length
    dataArray.forEach((value: number, i: number) => {
      ctx.beginPath()
      ctx.moveTo(space * i, size.height) //x,y
      ctx.lineTo(space * i, size.height - value) //x,y
      ctx.stroke()
    })
    */
}