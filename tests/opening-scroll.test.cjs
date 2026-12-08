const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const mod={exports:{}}
new Function('module','exports',ts.transpileModule(fs.readFileSync('lib/opening-scroll.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(mod,mod.exports)
const {scrollToVideoTime}=mod.exports
test('scroll is reversible and proportional to duration',()=>{
  const p=[0,.25,.5,.75,1,.75,.5,.25,0].map(x=>scrollToVideoTime(x,10))
  assert.equal(p[0],0);assert.ok(p[4]<10&&p[4]>9.9);assert.equal(p[1],p[7]);assert.equal(p[2],p[6]);assert.equal(p[3],p[5]);assert.equal(p[8],0)
})
test('out-of-range progress and invalid duration are clamped',()=>{
  assert.equal(scrollToVideoTime(-.2,10),0)
  assert.equal(scrollToVideoTime(4,10),scrollToVideoTime(1,10))
  for(const d of [NaN,Infinity,0,-1])assert.equal(scrollToVideoTime(.5,d),0)
  assert.equal(scrollToVideoTime(NaN,10),0)
})

test('UHD desktop, HD constrained devices, static reduced motion',()=>{
  const {openingQuality}=mod.exports
  assert.equal(openingQuality({desktop:true,reduced:false}),'uhd')
  assert.equal(openingQuality({desktop:false,reduced:false}),'hd')
  assert.equal(openingQuality({desktop:true,reduced:false,saveData:true}),'hd')
  assert.equal(openingQuality({desktop:true,reduced:false,effectiveType:'3g'}),'hd')
  assert.equal(openingQuality({desktop:true,reduced:true}),null)
})
