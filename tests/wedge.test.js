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

test('180 × 180 edges, 124 wide, 44 high: one perimeter, nine hinges and compact layout',()=>{
  const {svg,panels,width,height} = createWedge(example)
  const file = require("node:fs").readFileSync(__dirname + "/../examples/wedge-180-180-124-44.svg","utf8")
  assert.equal(svg,file.trim())
  assert.equal(panels.length,10)
  assert.equal((svg.match(/stroke="red"/g)||[]).length,1)
  assert.equal(svg.match(/stroke="green" d="([^"]+)"/)[1].split('M').length-1,9)
  const outline = svg.match(/stroke="red" d="M([^"]+) Z"/)[1]
  assert.equal((outline.match(/Q/g)||[]).length,8)
  const cut = outline.split(/[ LQ]+/).map(pair=>pair.split(',').map(Number))
  assert.ok(cut.flat().every(Number.isFinite))
  near(width,272)
  near(height,334.05843251)
  for(const [axis,size] of [width,height].entries()) {
    const values = cut.map(p=>p[axis])
    near(Math.max(...values)-Math.min(...values),size)
  }
  assert.ok(width<297 && height<420)
})

test('folded end corners coincide and flaps overlap on face B from base to tip',()=>{
  for (const change of [{},{longB:165,tipWidth:86},{longA:170,tipWidth:160},{tabs:false,overlap:0}]) {
    const options = {...example,baseSetback:0,tipSetback:0,...change}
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

test('short flaps fold onto face B, following the taper at both ends',()=>{
  for (const change of [{},{longB:165,tipWidth:86},{longA:170,tipWidth:160}]) {
    const settings = {...example,...change,endDepth:24}
    const {panels,a,rise} = createWedge(settings)
    const highX = (a*a+settings.baseHeight**2-settings.longB**2+(((settings.tipWidth??124)-124)/2)**2)/(2*a)
    const centreRun = Math.sqrt(settings.longB**2-(((settings.tipWidth??124)-124)/2)**2)
    const ends = panels.filter(panel=>panel.phase===1)
    assert.equal(ends.length,2)
    for (const end of ends) {
      const index = panels.indexOf(end)
      const points = end.points.map(p=>folded(panels,index,[...p,0]))
      for (const j of [2,3]) {
        const [x,y,z] = points[j]
        const fraction = end.parent ? 24/centreRun : 1-24/centreRun
        near(z,(1-fraction)*rise)
        near(x,highX+(a-highX)*fraction)
        const localWidth = 124+((settings.tipWidth??124)-124)*fraction
        assert.ok(Math.abs(y)<=localWidth/2+1e-6)
      }
    }
  }
})

test('rounding is confined to the free corners and can be switched off',()=>{
  const rounded = createWedge({...example,wedgeRounding:100})
  const square = createWedge({...example,wedgeRounding:0,endDepth:0})
  assert.equal(rounded.folds.split('M').length-1,9)
  assert.equal(square.panels.length,8)
  assert.doesNotMatch(square.svg,/Q/)
  for (const panel of rounded.panels) {
    const d = rounded.outline(panel.points)
    assert.equal((d.match(/Q/g)||[]).length,panel.phase>=1 ? 2 : 0)
    assert.ok(d.startsWith('M'+panel.points[0]+' L '+panel.points[1]+' '))
    assert.doesNotMatch(d,/NaN|Infinity/)
  }
})

test('optional tabs and fold lines can be omitted independently',()=>{
  const plain = createWedge({...example,tabs:false,tabSize:NaN})
  assert.equal(plain.panels.length,8)
  assert.equal(plain.svg.match(/stroke="green" d="([^"]+)"/)[1].split('M').length-1,7)
  const cutOnly = createWedge({...example,includeFolds:false})
  assert.doesNotMatch(cutOnly.svg,/green/)
  assert.equal(cutOnly.panels.length,10)
})

test('impossible triangles, unusable widths, overlap and oversized tabs give actionable errors',()=>{
  for (const [change,message] of [
    [{endDepth:-1},/depth/], [{endDepth:91},/too deep/], [{wedgeRounding:NaN},/rounding/],
    [{longA:NaN},/long edges/], [{baseHeight:0},/height/],
    [{longA:136},/cannot form/], [{baseHeight:360},/cannot form/],
    [{tipWidth:0},/width/], [{tipWidth:500},/width change/],
    [{overlap:-1},/overlap/i], [{tipWidth:10},/overlap/i],
    [{tabSize:65},/Tab size/], [{tabSize:44},/tabs/],
    [{longB:90,baseHeight:181,tipWidth:15,baseSetback:0,tipSetback:0},/intersect/]
  ]) assert.throws(()=>createWedge({...example,...change}),message)
})

test('independent long flaps keep their overlap or gap on a tapered wedge',()=>{
  const original = createWedge(example)
  const symmetric = createWedge({...example,sideLengths:{left:67,right:67}})
  assert.equal(symmetric.svg,original.svg)
  for (const [left,right] of [[35,99],[46,78],[40,60]]) {
    const {panels,seam} = createWedge({...example,baseSetback:0,tipSetback:0,tipWidth:86,sideLengths:{left,right}})
    const lids = []
    for (const [index,panel] of panels.entries()) {
      if (panel.phase<2 || !index) continue
      const points = panel.points.map(p=>folded(panels,index,[...p,0]))
      const reach = panel.phase===2 ? left : right
      near(distance(points[0],points[3]),reach)
      near(distance(points[1],points[2]),reach-19)
      lids.push(points)
    }
    near(seam,left+right-124)
    for (const j of [2,3]) near(lids[0][j][1]-lids[1][j][1],seam)
  }
  for (const left of [NaN,0,19,106]) {
    assert.throws(()=>createWedge({...example,tipWidth:86,sideLengths:{left,right:65}}),/Left flap/)
  }
})

test('side setbacks shorten only the free edges, keeping the folded seam parallel to the centreline',()=>{
  for (const tipWidth of [124,86,160]) {
    const settings = {...example,tipWidth,baseSetback:9,tipSetback:18,sideLengths:{left:60,right:74}}
    const {panels,a,rise,seam} = createWedge(settings)
    const run = Math.sqrt(settings.longB**2-((tipWidth-settings.baseWidth)/2)**2)
    const flaps = []
    for (const [i,panel] of panels.entries()) {
      if (!(panel.phase>=2)) continue
      const points = panel.points.map(p=>folded(panels,i,[...p,0]))
      near(distance(points[0],points[1]),settings.longB)
      near(distance(points[2],points[3]),run-9-18)
      near(points[2][2],rise*18/run)
      near(points[3][2],rise*(1-9/run))
      assert.ok(points[2][0]<a)
      flaps.push(points)
    }
    for (const j of [2,3]) near(flaps[0][j][1]-flaps[1][j][1],seam)
  }
})

test('setbacks leave space for the seam and reject invalid inputs',()=>{
  for (const change of [{baseSetback:-1},{tipSetback:NaN},{baseSetback:100,tipSetback:80},
    {tipWidth:84,baseSetback:90,tipSetback:89}]) {
    assert.throws(()=>createWedge({...example,...change}),/setback/i)
  }
})
