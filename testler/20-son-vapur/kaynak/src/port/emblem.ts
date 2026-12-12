// The enamel fish. Coordinates in the sign painter's drawing.
export function fish(g:CanvasRenderingContext2D,ivory='#ffdea1',coral='#bc5a3b',lacquer='#173e52',turquoise='#78c2bc'){
  const PI=Math.PI
  g.fillStyle=turquoise;g.strokeStyle=ivory;g.lineWidth=4
  g.beginPath()
  g.moveTo(-88,0);g.bezierCurveTo(-13,-68,78,-70,115,0)
  g.bezierCurveTo(67,68,-24,46,-88,0)
  g.lineTo(-134,47);g.lineTo(-118,0);g.lineTo(-134,-47);g.closePath();g.fill();g.stroke()
  for(let j=-2;j<=1;j++){
    g.strokeStyle=lacquer;g.beginPath()
    g.arc(j*17,0,29,PI*.67,PI*1.33);g.stroke()
  }
  g.strokeStyle=ivory;g.beginPath();g.arc(77,0,40,PI*.6,PI*1.4);g.stroke()
  g.fillStyle=coral;g.beginPath();g.arc(76,-11,14,0,2*PI);g.fill()
  g.fillStyle=lacquer;g.beginPath();g.arc(81,-14,7,0,2*PI);g.fill()
}
