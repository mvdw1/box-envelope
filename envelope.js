function roundedFlap(points, trim, roundedCorners) {
  function towards(point, neighbor, distance) {
    const dx = neighbor[0] - point[0]
    const dy = neighbor[1] - point[1]
    const length = Math.hypot(dx, dy)
    const fraction = length ? Math.min(0.5, distance / length) : 0
    return [point[0] + dx * fraction, point[1] + dy * fraction]
  }
  const commands = []
  for (let i = 1; i < points.length - 1; i++) {
    const corner = points[i]
    if (roundedCorners && !roundedCorners.has(corner)) {
      commands.push('L', corner)
      continue
    }
    const before = points[i-1]
    const after = points[i+1]
    const length = p => Math.hypot(p[0]-corner[0], p[1]-corner[1])
    const distance = Math.min(trim, length(before)/2, length(after)/2)
    commands.push('L', towards(corner, before, distance))
    if (distance) commands.push('Q', corner, towards(corner, after, distance))
  }
  commands.push('L', points.at(-1))
  return commands.join(' ')
}

function createEnvelope(settings) {
  const {w,h,d,vertical,horizontal,rounding,angle,tabWidth,inset,tabs,includeFolds} = settings
  const {extensionPair = "off", setback = 3, shoulderHeight = 10} = settings
  const required = [w,h,d,vertical,horizontal,rounding,angle]
  if (tabs) required.push(tabWidth,inset)
  if (!required.every(Number.isFinite) || Math.min(w,h,d) <= 0 || rounding < 0 || angle < 1 || angle > 89) {
    throw new RangeError('Enter positive dimensions, nonnegative rounding and an angle from 1° to 89°. Check Advanced for missing values.')
  }
  if (tabs && (tabWidth <= 0 || inset <= 0 || inset*2 >= d)) {
    throw new RangeError('In Advanced, use a positive tab width and an inset above zero and below half the depth.')
  }
  const corrections = []
  function flapReach(size, overlap, name, field) {
    if (overlap <= -size || overlap > size) {
      corrections.push({field, message: `Using 0 mm for ${name} overlap. In Advanced, enter more than ${-size} mm and at most ${size} mm.`})
      return size / 2
    }
    return (size + overlap) / 2
  }
  if (extensionPair !== 'off' && (![setback, shoulderHeight].every(Number.isFinite) || Math.min(setback, shoulderHeight) < 0)) {
    throw new RangeError('Use a nonnegative side setback and shoulder height in Advanced.')
  }
  const top = flapReach(h, vertical, 'top / bottom', 'vertical')
  const side = flapReach(w, horizontal, 'left / right', 'horizontal')
  const slope = Math.tan(angle * Math.PI / 180)
  function flap(pair, transform) {
    const [base,reach] = pair === 'vertical' ? [w,top] : [h,side]
    const run = Math.min(reach / slope, base / 2)
    const points = [[0,0],[run,reach]]
    if (run < base / 2) points.push([base-run,reach])
    points.push([base,0])

    // Keep the shoulder below the rounded tip and outside the original diagonal.
    const rise = Math.min(shoulderHeight, reach / 2)
    if (extensionPair === pair && setback < run * (rise / reach)) {
      points.splice(1,0,[setback,rise])
      points.splice(-1,0,[base-setback,rise])
    }
    return roundedFlap(points.map(([x,y]) => transform(x,y)), rounding)
  }
  const right = w+d
  const bottom = h+d
  const W = w+2*d
  const H = h+2*d
  const extra = tabs ? Math.max(0, tabWidth-d) : 0
  const margin = Math.max(side, extra)
  const width = W+2*margin
  const height = H+2*top
  const outline = [
    'M', [d,0], flap('vertical',(x,y)=>[d+x,-y]),
    tabs ? ['L',[right+tabWidth,inset],'L',[right+tabWidth,d-inset]].join(' ') : '',
    'L',[right,d],'L',[W,d], flap('horizontal',(x,y)=>[W+y,d+x]),
    'L',[right,bottom],
    tabs ? ['L',[right+tabWidth,bottom+inset],'L',[right+tabWidth,H-inset]].join(' ') : '',
    'L',[right,H], flap('vertical',(x,y)=>[right-x,H+y]),
    tabs ? ['L',[d-tabWidth,H-inset],'L',[d-tabWidth,bottom+inset]].join(' ') : '',
    'L',[d,bottom],'L',[0,bottom], flap('horizontal',(x,y)=>[-y,bottom-x]),
    'L',[d,d],
    tabs ? ['L',[d-tabWidth,d-inset],'L',[d-tabWidth,inset]].join(' ') : '',
    'Z'
  ].join(' ')
  const folds = includeFolds ? `
    <g stroke="green">
      <rect width="${W}" height="${H}"/>
      <rect x="${d}" y="${d}" width="${w}" height="${h}"/>
      ${tabs ? `<path d="M${d} 0v${d} M${right} 0v${d} M${d} ${bottom}v${d} M${right} ${bottom}v${d}"/>` : ''}
    </g>` : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="${-margin} ${-top} ${width} ${height}" fill="none" stroke-width="0.2">
    ${folds}<path stroke="red" d="${outline}"/></svg>`
  if (![width,height].every(Number.isFinite) || /NaN|Infinity/.test(svg)) {
    throw new RangeError('Dimensions are too large to draw. Enter smaller values.')
  }
  return {svg, width, height, folds, corrections, flap, top, side}
}

if (typeof module !== 'undefined') module.exports = {createEnvelope, roundedFlap}
