const netFlapPath = typeof module === 'undefined' ? roundedFlap : require('./envelope.js').roundedFlap

// Panels share vertex objects at hinges. The first edge of each child
// is its fold line. Only the free corners of closure flaps are rounded.
function renderNet(panels, rounding, includeFolds) {
  const base = panels[0].points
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
    return 'M'+points[0]+' '+netFlapPath([...points,points[0]],rounding,rounded)+' Z'
  }
  const hinges = []
  for (const [index,{points,angle}] of panels.entries()) {
    if (!points.flat().every(Number.isFinite) || (index && !Number.isFinite(angle))) {
      throw new RangeError('Invalid panel geometry. Check dimensions.')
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
  return {svg, width, height, folds, corrections:[], panels, outline, left, low}
}

if (typeof module !== 'undefined') module.exports = {renderNet}
