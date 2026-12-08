const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
// Executa o mesmo TypeScript usado pelo Next sem dependências extras.
function load(path,resolve=require){
  const mod={exports:{}}
  const js=ts.transpileModule(fs.readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  new Function('require','module','exports',js)(resolve,mod,mod.exports)
  return mod.exports
}
const tickets=load('lib/tickets.ts')
const {analyzeTicketFull,operationalDate}=load('lib/intelligence.ts',p=>p==='@/lib/tickets'?tickets:require(p))
const today='2026-03-12'
const base={title:'Notebook para admissão',description:'',equipment:'notebook',category:null,attention:null,impact:null,dependencies:null,next_action:null,notes:null,opened_at:today+'T12:00:00Z',updated_at:today+'T12:00:00Z',due_date:'2026-03-25',scheduled_date:null,status:'em_andamento',comments:[]}
function run(changes={},now=today){return analyzeTicketFull({...base,...changes},now)}
function comment(body,day='2026-03-12'){return {body,created_at:day+'T15:00:00Z'}}
test('caso real: quinta 12, admissão dia 16, entrega dia 25',()=>{
  const a=run({description:'Colaboradora inicia dia 16. O notebook deve estar pronto para ela.',comments:[comment('Fornecedor informou que o notebook só vai chegar dia 25.')]})
  assert.equal(a.needDate,'2026-03-16');assert.equal(a.etaDate,'2026-03-25');assert.equal(a.leadDays,4);assert.equal(a.level,'critical')
  assert.match(a.findings[0].message,/9 dias/);assert.match(a.findings[0].action,/reserva/)
})
test('prazo de atendimento posterior, mesmo sem previsão do fornecedor',()=>{
  const t={...base,description:'A colaboradora começa dia 16.'};const a=analyzeTicketFull(t,today)
  assert.equal(a.level,'critical');assert.equal(operationalDate(t,a),'2026-03-16');assert.equal(a.etaDate,null)
})
test('comentário novo prevalece inclusive quando antecipa a entrega',()=>{
  const a=run({description:'Precisa em 16/03.',due_date:'2026-03-16',comments:[comment('Previsão de chegada dia 25.'),comment('Nova previsão de chegada dia 14.','2026-03-13')]},'2026-03-13')
  assert.equal(a.etaDate,'2026-03-14');assert.equal(a.level,'warning')
})
test('data relativa ancorada no dia da abertura, não no dia em que é lida',()=>{
  const a=run({description:'O colaborador começa na segunda-feira.',comments:[comment('Previsão de chegada dia 25.')]},'2026-03-13')
  assert.equal(a.needDate,'2026-03-16')
})
test('prazo cancelado não mantém ETA antiga',()=>{
  const a=run({description:'Precisa dia 16.',comments:[comment('Previsão de chegada dia 15.'),comment('Fornecedor cancelou, sem previsão.','2026-03-13')]},'2026-03-13')
  assert.equal(a.etaDate,null);assert.equal(a.level,'critical')
})
test('datas inválidas e ausência de prazo não dão certeza falsa',()=>{
  const a=run({description:'Precisa em 31/02/2026.',due_date:null})
  assert.equal(a.needDate,null);assert.match(a.headline,/não confirmada/)
})
test('chamado encerrado não aparece como risco',()=>{
  assert.deepEqual(run({status:'resolvido'}).findings,[])
})
test('serviço de acesso, não apenas notebook',()=>{
  const a=run({title:'Acesso ao sistema',equipment:null,description:'O colaborador inicia dia 16 e precisa de acesso.',comments:[comment('Previsão de liberação dia 25.')],due_date:'2026-03-25'})
  assert.equal(a.level,'critical');assert.equal(a.needDate,'2026-03-16')
})
test('sem conflito e com antecedência adequada',()=>{
  const a=run({description:'Precisa dia 22. Previsão de chegada dia 19.',due_date:'2026-03-22'})
  assert.equal(a.level,'ok');assert.equal(a.etaDate,'2026-03-19')
})
test('confirmação de atendimento pede revisão sem afirmar que ainda não chegou',()=>{
  const a=run({description:'Precisa dia 16.',comments:[comment('Previsão de chegada dia 25.'),comment('Notebook entregue ao colaborador.','2026-03-25')]},'2026-03-25')
  assert.equal(a.level,'warning');assert.match(a.headline,/concluído/)
})
test('nova previsão de liberação de acesso é reconhecida',()=>{
  const a=run({title:'Criação de acesso',equipment:null,description:'O colaborador inicia dia 16.',comments:[comment('Previsão de liberação dia 25.')]})
  assert.equal(a.etaDate,'2026-03-25');assert.match(a.findings[0].action,/acessos/)
})
test('corte de transmissão anterior a evento, mesmo se prazo formal foi registrado depois',()=>{
  const a=run({title:'Rotina de transmissão',equipment:null,description:'A auditoria ocorre dia 23. O sistema fecha dia 18 às 14h; precisamos enviar os dados antes do fechamento.',scheduled_date:'2026-03-23',due_date:'2026-03-23',status:'novo'})
  assert.equal(a.needDate,'2026-03-18');assert.equal(a.needTime,'14:00');assert.equal(a.level,'critical');assert.doesNotMatch(a.findings.map(f=>f.action).join(' '),/fornecedor|equipamento reserva|compra/)
})
test('certificado no notebook não é aquisição de hardware',()=>{
  const a=run({title:'Renovar certificado digital',equipment:'Notebook',description:'Certificado expira dia 16. A emissão está prevista para dia 25.',due_date:'2026-03-25'})
  assert.equal(a.needDate,'2026-03-16');assert.equal(a.domain,'Certificados');assert.doesNotMatch(a.findings.map(f=>f.action).join(' '),/fornecedor|equipamento reserva|compra/)
})
test('comentário de etapa posterior não apaga marco restritivo da descrição',()=>{
  const a=run({title:'Acesso à rede',description:'O sistema fecha dia 16 às 10h.',comments:[comment('A reunião é dia 20.')],due_date:'2026-03-20'})
  assert.equal(a.needDate,'2026-03-16');assert.equal(a.level,'critical')
})
test('descrição com tentativa histórica não toma a data passada como necessidade',()=>{
  const a=run({title:'Acesso ao sistema',description:'Já tentamos no dia 10/03. A auditoria será dia 20/03.',due_date:'2026-03-20'})
  assert.equal(a.needDate,'2026-03-20')
})
test('duplicidade por título semelhante e descrição, sem confundir solicitantes diferentes',()=>{
  const {similarTicket}=load('lib/ticket-duplicates.ts')
  const draft={title:'Renovação certificado digital',description:'Certificado expira amanhã',requester_name:'Ana',department:'TI'}
  assert.equal(similarTicket(draft,{...draft,id:'x',number:1,title:'Renovacao certificado digital'}),true)
  assert.equal(similarTicket(draft,{...draft,id:'x',number:1,requester_name:'João'}),false)
  assert.equal(similarTicket(draft,{...draft,id:'x',number:1,title:'Troca de impressora'}),false)
})
test('antecedência explícita em dias corridos antes do evento',()=>{
  const a=run({title:'Preparar integração',equipment:null,description:'O envio deve acontecer 2 dias antes da auditoria dia 22.',due_date:'2026-03-22'})
  assert.equal(a.needDate,'2026-03-20');assert.equal(a.level,'critical')
})
test('janela sem data não inventa data nem recomenda aquisição',()=>{
  const a=run({title:'Acesso ao sistema',equipment:'Notebook',description:'Precisa liberar o acesso antes do corte de transmissão.',due_date:null})
  assert.equal(a.needDate,null);assert.equal(a.level,'warning');assert.doesNotMatch(a.findings.map(f=>f.action).join(' '),/fornecedor|equipamento reserva|compra/)
})
