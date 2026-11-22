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

  // console.log("VC: ANALYSER PASS: ", width, height)
}

export function muteYourself(
  stream: MediaStream, 
  audioRefs: HTMLAudioElement[],
  setMic: React.Dispatch<React.SetStateAction<boolean>>
) {
  audioRefs[0].muted = true
  setMic(false)
  stream.getAudioTracks()[0].enabled = false
}

export function microphone(
  stream: Promise<MediaStream>,
  mic: boolean,
  setMic: React.Dispatch<React.SetStateAction<boolean>>
) {
  setMic(!mic)

  if (!mic === true) {
    stream.then((stream: MediaStream) => {
      stream.getAudioTracks()[0].enabled = true
    })
    return
  }

  stream.then((stream: MediaStream) => {
    stream.getAudioTracks()[0].enabled = false
  })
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
  analyserCanvasHolderLeft: HTMLDivElement,
  analyserCanvasHolderRight: HTMLDivElement,
  setAudioWidth: React.Dispatch<React.SetStateAction<number>>,
  setAudioHeight: React.Dispatch<React.SetStateAction<number>>,
) {
  if (!analyserCanvasRight || 
    !analyserCanvasLeft) return
  const ctxRight = analyserCanvasRight.getContext('2d') as CanvasRenderingContext2D
  const ctxLeft = analyserCanvasLeft.getContext('2d') as CanvasRenderingContext2D
  if (!ctxRight || !ctxLeft) return
  const sizeRight = analyserCanvasRight
  const sizeLeft = analyserCanvasLeft

  setAnalyserCanvasSize(
    analyserCanvasHolderLeft, 
    analyserCanvasHolderRight,
    setAudioWidth,
    setAudioHeight,
  )

  drawCanvasSide(bufferLength, dataArray, ctxRight, sizeRight)
  drawCanvasSide(bufferLength, dataArray, ctxLeft, sizeLeft)
}

export function drawCanvasSide(
    bufferLength: number,
    dataArray: Uint8Array<ArrayBuffer>,
    ctx: CanvasRenderingContext2D, 
    size: HTMLCanvasElement
  ) {
    // Clear the canvas
    //ctx.fillStyle = '#0a0a0f';
    //ctx.fillRect(0, 0, size.width, size.height);
    ctx.clearRect(0, 0, size.width, size.height)
    // Add 50, 
    // No empty space at the end of audio visualizer canvas
    const height = size.height + 50;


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

    /*
    let currentHeight = 0; 
    const attack = 1.0; // Instant jump
    const decay = 0.92;  // Slow fall (adjust between 0.8 and 0.98)
    */

    /* The maximum value can be is 255 */
    dataArray.forEach((value, i) => {
        /*
        if (value > currentHeight) {
          currentHeight = value * attack;
        } else {
          currentHeight *= decay;
        }
        */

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