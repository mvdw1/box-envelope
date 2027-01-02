const assert = require('node:assert/strict')
function near(actual,expected) {
  assert.ok(Math.abs(actual-expected)<1e-6,`${actual} ≠ ${expected}`)
}

// Independently apply the preview's nested axis rotations to the paper.
function folded(panels,index,point) {
  if (!index) return point
  const {parent,points:[[x,y],[u,v]],angle} = panels[index]
  const length = Math.hypot(u-x,v-y)
  const dx = (u-x)/length
  const dy = (v-y)/length
  const [X,Y,Z] = point
  const run = dx*(X-x)+dy*(Y-y)
  const offset = -dy*(X-x)+dx*(Y-y)
  const cos = Math.cos(angle*Math.PI/180)
  const sin = Math.sin(angle*Math.PI/180)
  const rotated = offset*cos-Z*sin
  return folded(panels,parent,[x+dx*run-dy*rotated,y+dy*run+dx*rotated,offset*sin+Z*cos])
}

module.exports = {folded,near}
