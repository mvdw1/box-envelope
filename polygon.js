const polygonNet = typeof module === 'undefined' ? renderNet : require('./net.js').renderNet

function createPolygon({sides = 6, edge, boxHeight, pastCentre = 5, petalRounding = 8,
                        polygonTabs = true, includeFolds = true}) {
  if (!Number.isInteger(sides) || sides < 4 || sides > 12) {
    throw new RangeError('Choose a whole number of sides from 4 to 12.')
  }
  if (![edge,boxHeight].every(n=>Number.isFinite(n) && n>=1 && n<=5000)) {
    throw new RangeError('Enter an edge length and box height between 1 and 5000 mm.')
  }
  const turn = 2*Math.PI/sides
  const radius = edge/(2*Math.sin(turn/2))
  const apothem = radius*Math.cos(turn/2)
  if (!Number.isFinite(pastCentre) || pastCentre < 0 || pastCentre > apothem/2) {
    throw new RangeError(`Set the reach past centre between 0 and ${Math.floor(apothem*50)/100} mm in Advanced.`)
  }
  if (!Number.isFinite(petalRounding) || petalRounding < 0) {
    throw new RangeError('Enter a nonnegative flap rounding in Advanced.')
  }

  // Start with a horizontal edge at the top. Each wall extends along
  // the outward normal, then its flap folds back towards the centre.
  const base = Array.from({length:sides},(_,i)=>{
    const angle = (i-0.5)*turn
    return [radius*Math.sin(angle),-radius*Math.cos(angle)]
  })
  const panels = [{points:base,color:'#dfeee8'}]
  for (let i=0; i<sides; i++) {
    const p = base[i]
    const q = base[(i+1)%sides]
    const c = Math.cos(i*turn)
    const s = Math.sin(i*turn)
    const point = (along,out) => [along*c+out*s,along*s-out*c]
    const rim = apothem+boxHeight
    const u = point(-edge/2,rim)
    const v = point(edge/2,rim)
    const parent = panels.length
    panels.push({parent:0,points:[p,q,v,u],angle:-90,phase:0,color:'#82bcaf'})
    if (polygonTabs) {
      // Keep one tab per seam inside the angular gap between adjacent walls.
      const width = Math.min(10,edge/3,boxHeight*Math.tan(turn/2)*0.6)
      const trim = boxHeight*0.15
      const x = edge/2+width
      panels.push({parent,points:[q,v,point(x,rim-trim),point(x,apothem+boxHeight/2)],
        angle:360/sides,phase:-1,color:'#599a8c'})
    }
    const reach = rim+apothem+pastCentre
    const halfTip = edge/6
    panels.push({parent,points:[u,v,point(halfTip,reach),point(-halfTip,reach)],
      angle:-90,phase:1+2*i/(sides-1),color:i%2 ? '#f2c583' : '#f8dcae'})
  }
  return {...polygonNet(panels,petalRounding,includeFolds),a:0,rise:boxHeight,
    acrossFlats:2*apothem,acrossCorners:2*radius}
}

if (typeof module !== 'undefined') module.exports = {createPolygon}
