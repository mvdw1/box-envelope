const test = require('node:test')
const assert = require('node:assert/strict')
const {readFileSync} = require('node:fs')
const {folded,near} = require('./fold.js')
const {createPolygon} = require('../polygon.js')

const example = {edge:70,boxHeight:40}

test('regular polygons close at the requested height and reach past the centre',()=>{
  for (let sides=4;sides<=12;sides++) {
    const {panels,svg,folds} = createPolygon({...example,sides})
    assert.equal(panels.length,1+3*sides)
    assert.equal(folds.match(/M/g).length,3*sides)
    assert.equal(svg.match(/Q/g).length,2*sides)
    for (let i=0;i<sides;i++) {
      const wall = 1+3*i
      const next = 1+3*((i+1)%sides)
      const point = (index,j)=>folded(panels,index,[...panels[index].points[j],0])
      const corner = point(wall,2)
      const adjacent = point(next,3)
      corner.forEach((v,k)=>near(v,adjacent[k]))
      near(corner[2],40)
      const angle = 2*Math.PI*i/sides
      const tip = [point(wall+2,2),point(wall+2,3)]
      tip.forEach(([x,y,z])=>{
        near(z,40)
        near(x*Math.sin(angle)-y*Math.cos(angle),-5)
      })
      const [x,y,z] = point(wall+1,2)
      const normal = angle+2*Math.PI/sides
      near(x*Math.sin(normal)-y*Math.cos(normal),35/Math.tan(Math.PI/sides))
      assert.ok(z>0 && z<40)
    }
  }
})

test('hexagon and octagon exports match the examples',()=>{
  for (const sides of [6,8]) {
    const {svg} = createPolygon({...example,sides})
    assert.equal(svg,readFileSync(__dirname+'/../examples/polygon-'+sides+'-70-40.svg','utf8').trim())
  }
})

test('tabs, fold lines and rounding can be omitted',()=>{
  const {svg,panels} = createPolygon({...example,polygonTabs:false,includeFolds:false,petalRounding:0})
  assert.equal(panels.length,13)
  assert.doesNotMatch(svg,/green|Q/)
})

test('invalid input cannot produce a cut file',()=>{
  for (const values of [{sides:3},{sides:13},{sides:5.1},{edge:NaN},{boxHeight:0},
    {pastCentre:-1},{pastCentre:31},{petalRounding:Infinity}]) {
    assert.throws(()=>createPolygon({...example,...values}),RangeError)
  }
})
