const wedgeFlapPath = typeof module === 'undefined' ? roundedFlap : require('./envelope.js').roundedFlap

// Develop the wedge face by face. Each child starts with its hinge, followed
// by the free corners. Its points also drive the folded browser preview.
function createWedge({longA,longB,baseWidth,baseHeight,tipWidth = baseWidth,
                      overlap = 10,sideLengths,baseSetback = 15,tipSetback = 15,
                      endDepth = 24,wedgeRounding = 12,tabs = true,tabSize = 10,includeFolds = true}) {
  const values = [longA,longB,baseWidth,baseHeight,tipWidth]
  if (!values.every(Number.isFinite) || Math.min(...values) < 0.1 || Math.max(...values) > 5000) {
    throw new RangeError('Enter both long edges, both widths and the base height between 0.1 and 5000 mm.')
  }
  if (!sideLengths && (!Number.isFinite(overlap) || overlap < 0 || overlap >= Math.min(baseWidth,tipWidth))) {
    throw new RangeError('Overlap must be at least zero and smaller than both widths. Check Advanced.')
  }
  if (tabs && (!Number.isFinite(tabSize) || tabSize < 0.1 || tabSize*2 > baseWidth)) {
    throw new RangeError('Tab size must be at least 0.1 mm and at most half the base width.')
  }
  if (![endDepth,wedgeRounding].every(Number.isFinite) || Math.min(endDepth,wedgeRounding)<0) {
    throw new RangeError('End flap depth and corner rounding must be nonnegative. Check Advanced.')
  }
  const H = baseHeight
  const W = baseWidth
  const delta = (tipWidth-W)/2
  // Lengths are measured across face B at its wide base. Following half
  // the change in width keeps the gap or overlap constant along the seam.
  const reaches = sideLengths || {left:(W+overlap)/2, right:(W+overlap)/2}
  const minReach = Math.max(0,-delta)
  const maxReach = Math.min(W,W+delta)
  for (const [label,reach] of [['Left',reaches.left],['Right',reaches.right]]) {
    if (!Number.isFinite(reach) || reach <= minReach || reach > maxReach) {
      throw new RangeError(`${label} flap length must be greater than ${+minReach.toFixed(3)} and at most ${+maxReach.toFixed(3)} mm to fit both ends. Check Advanced.`)
    }
  }
  const seam = reaches.left + reaches.right - W
  if (Math.abs(delta) >= Math.min(longA,longB)) {
    throw new RangeError('The width change is too large for the long edges. Move the tip width closer to the base width.')
  }
  // With centred taper, both side edges include a lateral displacement.
  // Remove it before solving the centreline triangle.
  const a = Math.sqrt(longA**2-delta**2)
  const b = Math.sqrt(longB**2-delta**2)
  if (![baseSetback,tipSetback].every(Number.isFinite) || Math.min(baseSetback,tipSetback) < 0 ||
      baseSetback + tipSetback >= b) {
    throw new RangeError(`Side flap setbacks must be nonnegative and total less than ${+b.toFixed(3)} mm. Reduce them in Advanced.`)
  }
  if (2*endDepth > b) {
    throw new RangeError(`End flaps are too deep. Set their depth to at most ${Math.floor(b*50)/100} mm in Advanced.`)
  }
  const min = Math.abs(a-b)
  const max = a+b
  if (H <= min || H >= max) {
    throw new RangeError(`The three sides cannot form a wedge. Base height must be greater than ${+min.toFixed(3)} and less than ${+max.toFixed(3)} mm.`)
  }
  const projection = (a*a-b*b+H*H)/(2*a)
  const rise = Math.sqrt(H*H-projection**2)
  if (!(rise >= 0.1)) throw new RangeError('The wedge is almost flat. Change the long edges or the base height.')
  // Coordinates of the upper base corner after flattening one triangular side.
  const along = projection*a/longA
  const across = Math.sqrt(H*H-along*along)
  const x = (along*a-across*delta)/longA
  const y = (along*delta+across*a)/longA
  if (y <= 0) throw new RangeError('The side crosses the base in the flat pattern. Reduce the taper or swap A and B.')
  const panels = []
  const base = [[0,-W/2],[a,-tipWidth/2],[a,tipWidth/2],[0,W/2]]
  panels.push({points:base,color:'#dfeee8'})

  // Angle between the two panels about their common edge, using their
  // final 3D positions. The flat winding determines the direction of rotation.
  function attach(parent, points, color, axis, inside, outside, phase) {
    const [p,q,r] = points
    const direction = q.map((v,i)=>v-p[i])
    const dot = (u,v) => u.reduce((sum,n,i)=>sum+n*v[i],0)
    const unit = v => v.map(n=>n/Math.hypot(...v))
    const along = unit(axis)
    function perpendicular(v) {
      const t = dot(v,along)
      return unit(v.map((n,i)=>n-t*along[i]))
    }
    const cosine = dot(perpendicular(inside),perpendicular(outside))
    const sign = Math.sign(direction[0]*(r[1]-p[1])-direction[1]*(r[0]-p[0]))
    const angle = sign * Math.acos(Math.max(-1,Math.min(1,-cosine))) * 180/Math.PI
    panels.push({parent,points,color,angle,phase})
    return panels.length-1
  }
  const spine = attach(0,[base[0],base[3],[-H,W/2],[-H,-W/2]],'#7cb4a8',
    [0,1,0],[1,0,0],[projection,0,rise],0)
  if (tabs) {
    const back = panels[spine].points
    // At the tab tip, each end needs clearance from the two sloping faces.
    const bottomTrim = Math.max(0,projection/rise,-x/y)*tabSize + 0.5
    const topTrim = Math.max(0,(H-projection)/rise)*tabSize + 0.5
    if (bottomTrim+topTrim >= H || tabSize >= b) {
      throw new RangeError('Corner tabs would stick out of the triangle. Reduce tab size or disable corner tabs.')
    }
    for (const sign of [-1,1]) {
      const i = sign > 0 ? 1 : 0
      const y = sign*(W/2+tabSize)
      attach(spine,[base[i*3],back[3-i],[-H+topTrim,y],[-bottomTrim,y]],
        '#599a8c',[projection,0,rise],[0,-sign,0],[1,0,0],-1)
    }
  }

  // Both dust flaps tuck onto face B. At the thin end the hinge turns
  // almost 180 degrees, while the other flap follows the base panel.
  if (endDepth) {
    const back = panels[spine].points
    function endWidth(width, shrink) {
      const trim = Math.max(Math.min(endDepth*0.55,width/4), shrink*endDepth/b)
      if (width-2*trim < 0.1) {
        throw new RangeError('End flap too wide for this taper. Reduce the end flap depth in Advanced.')
      }
      return width/2-trim
    }
    const wide = endWidth(W,-delta)
    const thin = endWidth(tipWidth,delta)
    attach(spine,[back[3],back[2],[-H-endDepth,wide],[-H-endDepth,-wide]],
      '#a4d5c6',[0,1,0],[-projection,0,-rise],[a-projection,0,-rise],1)
    attach(0,[base[1],base[2],[a+endDepth,thin],[a+endDepth,-thin]],
      '#a4d5c6',[0,1,0],[-1,0,0],[projection-a,0,rise],1)
  }

  for (const sign of [-1,1]) {
    const [origin,tip] = sign < 0 ? [base[0],base[1]] : [base[3],base[2]]
    const corner = [x,sign*(W/2+y)]
    const wall = attach(0,[origin,tip,corner],'#82bcaf',
      [a,sign*delta,0],[0,-sign,0],[projection,0,rise],0)

    // The second face is a trapezoid. Unfold its transverse direction
    // perpendicular to its centreline, not necessarily to its tapered edge.
    const dx = a-x
    const dy = delta-y
    const vx = (-b*dy-delta*dx)/(longB*longB)
    const vy = (b*dx-delta*dy)/(longB*longB)
    const length = sign < 0 ? reaches.left : reaches.right
    // Slide each free corner along the seam, keeping the whole hinge.
    // Interpolate the taper too, so unequal flaps still meet on the same line.
    function freeCorner(fraction) {
      const reach = length + delta*fraction
      return [x+dx*fraction+vx*reach, sign*(W/2+y+dy*fraction+vy*reach)]
    }
    const atBase = freeCorner(baseSetback/b)
    const atTip = freeCorner(1-tipSetback/b)
    attach(wall,[corner,tip,atTip,atBase],'#f2c583',
      [a-projection,sign*delta,-rise],[-projection,0,-rise],[0,-sign,0],sign<0 ? 2 : 3)
  }

  // A convex pair overlaps if no edge normal separates their projections.
  function separated(first,second) {
    return first.some(([x,y],i) => {
      const [u,v] = first[(i+1)%first.length]
      const project = ([px,py]) => ((px-x)*(v-y)-(py-y)*(u-x))/Math.hypot(u-x,v-y)
      const left = first.map(project)
      const right = second.map(project)
      return Math.max(...left) <= Math.min(...right)+1e-7 || Math.max(...right) <= Math.min(...left)+1e-7
    })
  }
  // Every hinge occurs twice. Keep only the unpaired edges and walk
  // their shared corner references to make one continuous cut.
  const neighbors = new Map()
  function toggle(p,q) {
    if (!neighbors.has(p)) neighbors.set(p,new Set())
    const edges = neighbors.get(p)
    if (!edges.delete(q)) edges.add(q)
  }
  // The cut path and preview share the very same corner references.
  // Never trim a hinge endpoint, even where several panels meet.
  const rounded = new Set()
  for (const {points,phase} of panels) {
    if (phase >= 1) {
      rounded.add(points[2])
      rounded.add(points[3])
    }
  }
  function outline(points) {
    return 'M'+points[0]+' '+wedgeFlapPath([...points,points[0]],wedgeRounding,rounded)+' Z'
  }
  const hinges = []
  for (const [index,{points,angle}] of panels.entries()) {
    if (!points.flat().every(Number.isFinite) || (index && !Number.isFinite(angle))) {
      throw new RangeError('Invalid wedge geometry. Check dimensions and taper.')
    }
    for (const other of panels.slice(0,index)) {
      if (!separated(points,other.points) && !separated(other.points,points)) {
        throw new RangeError('The unfolded panels intersect. Shorten the flaps or reduce the taper, or turn off corner tabs.')
      }
    }
    if (index) hinges.push('M'+points[0]+' L'+points[1])
    points.forEach((p,i) => {
      const q = points[(i+1)%points.length]
      toggle(p,q)
      toggle(q,p)
    })
  }
  const path = []
  let previous
  let current = base[0]
  do {
    const edges = neighbors.get(current)
    if (edges.size !== 2 || path.length >= neighbors.size) throw new RangeError('Invalid cut edge junction.')
    path.push(current)
    const next = [...edges].find(point=>point !== previous)
    previous = current
    current = next
  } while (current !== base[0])
  if (path.length !== neighbors.size) throw new RangeError('Disconnected cut outline.')
  const xs = path.map(p=>p[0])
  const ys = path.map(p=>p[1])
  const left = Math.min(...xs)
  const low = Math.min(...ys)
  const width = Math.max(...xs)-left
  const height = Math.max(...ys)-low
  const folds = includeFolds ? `<path stroke="green" d="${hinges.join(' ')}"/>` : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="${left} ${low} ${width} ${height}" fill="none" stroke-width="0.2">
    ${folds}<path stroke="red" d="${outline(path)}"/></svg>`
  return {svg, width, height, folds, seam, corrections:[], panels, outline, a, rise, left, low}
}

if (typeof module !== 'undefined') module.exports = {createWedge}
