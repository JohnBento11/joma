const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const React=require('react')
const {renderToStaticMarkup}=require('react-dom/server')
const mod={exports:{}}
const js=ts.transpileModule(fs.readFileSync('components/ticket-intelligence.tsx','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText
const resolve=p=>p==='next/link'?props=>React.createElement('a',props):p==='@/lib/intelligence'?{LEAD_DAYS_REQUIRED:7,riskKey:a=>a.level}:p==='@/lib/tickets'?{fmt:v=>v}:require(p)
new Function('require','module','exports',js)(resolve,mod,mod.exports)
const {IntelligenceSummary,IntelligenceDetails}=mod.exports
const a={level:'critical',headline:'Bloqueio na operação',needDate:'2026-12-16',etaDate:'2026-12-25',findings:[{level:'critical',title:'Bloqueio na operação',message:'Necessidade em 16/12 e previsão posterior.',action:'Validar a etapa pendente.'},{level:'warning',title:'Dependência',message:'Aguardando retorno.'}],factors:[{kind:'impact',label:'Impacto informado',detail:'Rotina operacional'}],triage:{classification:'Requer ação',summary:'Diagnóstico completo com impacto.',correlation:'Possível impacto compartilhado.',alert:'Não presumir causa comum.',nextAction:'Validar a etapa pendente.',relations:[{id:'abc',number:42,type:'shared',reason:'mesmo recurso'}]}}
test('compact summary shows risk, action and related ticket without secondary blocks',()=>{
  const html=renderToStaticMarkup(React.createElement(IntelligenceSummary,{analysis:a,compact:true}))
  assert.match(html,/Requer ação/);assert.match(html,/Bloqueio na operação/);assert.match(html,/Validar a etapa pendente/);assert.match(html,/#42/)
  assert.doesNotMatch(html,/Fatores considerados|Classificação de inteligência|Diagnóstico completo|Data de necessidade/)
})
test('full detail retains the complete diagnosis, action and factors',()=>{
  const html=renderToStaticMarkup(React.createElement(IntelligenceDetails,{analysis:a}))
  assert.match(html,/Diagnóstico completo com impacto/);assert.match(html,/Não presumir causa comum/);assert.match(html,/Fatores considerados/);assert.match(html,/Rotina operacional/)
  assert.match(html,/Outras observações/)
})

test('ticket cards explicitly stretch across flex-column lists despite inline-size containment',()=>{
  const css=fs.readFileSync('app/globals.css','utf8')
  const cardRules=[...css.matchAll(/\.joma-ticket-card\s*\{([^}]+)\}/g)].map(match=>match[1])
  const containment=cardRules.find(rule=>/container-type:\s*inline-size/.test(rule))
  assert.ok(containment,'responsive card has inline-size containment')
  assert.match(containment,/width:\s*100%\s*[;}]/)
  assert.match(containment,/align-self:\s*stretch\s*[;}]/)
  assert.match(containment,/min-inline-size:\s*0\s*[;}]/)
})
