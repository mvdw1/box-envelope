const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {createEnvelope} = require('../envelope.js')

const box = {
  w:124, h:98, d:22, tabs:true, includeFolds:true, vertical:10, horizontal:-20,
  rounding:6, angle:45, tabWidth:10, inset:2
}

test('published examples match the SVG generator', () => {
  const card = {...box, w:86.5, h:54.5, d:2, tabs:false}
  const examples = {
    'box-124_98_22_with_tabs': box,
    'box-124_98_22_without_tabs': {...box, tabs:false},
    'credit_card-86.5_54.5_2_without_tabs': card,
    'credit_card-86.5_54.5_2_without_tabs-sharp': {...card, rounding:0}
  }
  for (const [name,settings] of Object.entries(examples)) {
    const file = fs.readFileSync(__dirname + '/../examples/' + name + '.svg','utf8')
    assert.equal(createEnvelope(settings).svg.replace(/\s+/g,' '), file.trim().replace(/\s+/g,' '))
  }
})

test('a gap equal to the box width uses a recoverable preview', () => {
  const small = {...box,w:20,h:100,d:20}
  const result = createEnvelope(small)
  assert.equal(result.side,10)
  assert.deepEqual(result.corrections.map(item => item.field), ['horizontal'])
  assert.equal(result.svg,createEnvelope({...small,horizontal:0}).svg)
  assert.deepEqual(createEnvelope({...small,horizontal:-19}).corrections, [])
})

test('reject invalid dimensions, angles and collapsed tabs', () => {
  for (const values of [{w:0},{d:-1},{h:Infinity},{angle:90},{angle:NaN},{d:4},{inset:0},{rounding:-1}]) {
    assert.throws(() => createEnvelope({...box,...values}),RangeError)
  }
})

test('disabled tabs and folds leave only the closed cut path', () => {
  const {svg} = createEnvelope({...box,tabs:false,inset:NaN,tabWidth:NaN,includeFolds:false})
  assert.doesNotMatch(svg,/green|NaN|Infinity/)
  assert.match(svg,/stroke="red" d="M.*Z"/)
})

test('sheet bounds include wide tabs', () => {
  const {width,height} = createEnvelope({...box,tabWidth:100})
  assert.equal(width,324)
  assert.equal(height,250)
})

test('trapezoid shoulders widen only the selected flaps without changing reach', () => {
  const square = {...box,w:100,h:100,horizontal:0,vertical:0,rounding:0}
  const plain = createEnvelope({...square,extensionPair:'off'})
  const path = (model,pair) => model.flap(pair,(x,y)=>[x,y])
  for (const pair of ['vertical','horizontal']) {
    const model = createEnvelope({...square,extensionPair:pair})
    assert.equal(model.width,plain.width)
    assert.equal(model.height,plain.height)
    assert.equal(path(model,pair),'L 3,10 L 50,50 L 97,10 L 100,0')
    const other = pair === 'vertical' ? 'horizontal' : 'vertical'
    assert.equal(path(model,other),path(plain,other))
  }
  const custom = createEnvelope({...square,extensionPair:'vertical',setback:2,shoulderHeight:14})
  assert.match(path(custom,'vertical'),/^L 2,14 /)
  assert.throws(()=>createEnvelope({...square,extensionPair:'horizontal',setback:-1}),RangeError)
})
