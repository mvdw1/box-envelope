const test = require('node:test')
const assert = require('node:assert/strict')
const {createWedge} = require('../wedge.js')

const example = {longA:180,longB:180,baseWidth:124,baseHeight:44,overlap:10,tabSize:10,tabs:true}
const distance = (a,b) => Math.hypot(...a.map((x,i)=>x-b[i]))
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

test('180 × 180 edges, 124 wide, 44 high: one perimeter, eight hinges and compact layout',()=>{
  const {svg,panels,width,height} = createWedge(example)
  const file = require("node:fs").readFileSync(__dirname + "/../examples/wedge-180-180-124-44.svg","utf8")
  assert.equal(svg,file.trim())
  assert.equal(panels.length,9)
  assert.equal((svg.match(/stroke="red"/g)||[]).length,1)
  assert.equal(svg.match(/stroke="green" d="([^"]+)"/)[1].split('M').length-1,8)
  const cut = svg.match(/stroke="red" d="M([^"]+) Z"/)[1].split(' L').map(pair=>pair.split(',').map(Number))
  assert.equal(cut.length,18)
  assert.equal(new Set(cut.map(String)).size,18)
  for(const [axis,size] of [width,height].entries()) {
    const values = cut.map(p=>p[axis])
    near(Math.max(...values)-Math.min(...values),size)
  }
  assert.ok(width<251 && height<342)
})

test('folded end corners coincide and flaps overlap on face B from base to tip',()=>{
  for (const change of [{},{longB:165,tipWidth:86},{longA:170,tipWidth:160},{tabs:false,overlap:0}]) {
    const options = {...example,...change}
    const {panels,a,rise} = createWedge(options)
    const {longA,longB,baseWidth,baseHeight,tipWidth=baseWidth,overlap} = options
    const spine = panels[1]
    const corners = spine.points.slice(2).map(p=>folded(panels,1,[...p,0]))
    const flaps = []
    for (const [i,panel] of panels.entries()) {
      if (panel.points.length !== 3) continue
      const [origin,tip,high] = panel.points
      near(distance(origin,tip),longA)
      near(distance(high,tip),longB)
      near(distance(high,origin),baseHeight)
      const corner = folded(panels,i,[...high,0])
      near(Math.min(...corners.map(p=>distance(corner,p))),0)
      near(corner[2],rise)
      const flapIndex = panels.findIndex(child=>child.parent===i)
      const pts = panels[flapIndex].points.map(p=>folded(panels,flapIndex,[...p,0]))
      near(distance(pts[0],pts[3]),(baseWidth+overlap)/2)
      near(distance(pts[1],pts[2]),(tipWidth+overlap)/2)
      near(pts[2][0],a)
      near(pts[2][2],0)
      near(pts[3][0],corner[0])
      near(pts[3][2],rise)
      flaps.push(pts)
    }
    assert.equal(flaps.length,2)
    for (const j of [2,3]) near(flaps[0][j][1]-flaps[1][j][1],overlap)
  }
})

test('optional tabs and fold lines can be omitted independently',()=>{
  const plain = createWedge({...example,tabs:false,tabSize:NaN})
  assert.equal(plain.panels.length,6)
  assert.equal(plain.svg.match(/stroke="green" d="([^"]+)"/)[1].split('M').length-1,5)
  const cutOnly = createWedge({...example,includeFolds:false})
  assert.doesNotMatch(cutOnly.svg,/green/)
  assert.equal(cutOnly.panels.length,9)
})

test('impossible triangles, unusable widths, overlap and oversized tabs give actionable errors',()=>{
  for (const [change,message] of [
    [{longA:NaN},/long edges/], [{baseHeight:0},/height/],
    [{longA:136},/cannot form/], [{baseHeight:360},/cannot form/],
    [{tipWidth:0},/width/], [{tipWidth:500},/width change/],
    [{overlap:-1},/overlap/i], [{tipWidth:10},/overlap/i],
    [{tabSize:65},/Tab size/], [{tabSize:44},/tabs/],
    [{longB:90,baseHeight:181,tipWidth:15},/intersect/]
  ]) assert.throws(()=>createWedge({...example,...change}),message)
})
