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
const operational=load('lib/operational-risk.ts')
const {analyzeTicketFull,analyzeTicketQueue,operationalDate}=load('lib/intelligence.ts',p=>p==='@/lib/tickets'?tickets:p==='./operational-risk'?operational:require(p))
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

const problem={...base,title:'Falha no portal Medicsys',description:'',equipment:null,category:null,due_date:null,status:'novo',workspace_id:'ws-a',department:'Financeiro',requester_name:'Ana'}
function row(id,changes={}){return {...problem,id,number:Number(id.replace(/\D/g,''))||1,...changes}}
test('bloqueio ativo sem datas prevalece: não cobra prazo',()=>{
  const a=analyzeTicketFull(row('1',{title:'Emissão de guias',description:'Não conseguimos emitir as guias. Já reiniciamos e limpamos o cache, sem sucesso.'}),today)
  assert.equal(a.triage.classification,'Requer ação');assert.equal(a.needDate,null)
  assert.match(a.triage.nextAction,/etapa impedida/);assert.match(a.triage.nextAction,/testes já relatados/)
  assert.doesNotMatch(a.triage.nextAction,/confirme.*data|limpar cache|reiniciar/i)
})
test('falha em lote e integração: ações específicas sem recomendar repetição',()=>{
  const batch=analyzeTicketFull(row('1',{title:'Envio de remessa',description:'Ao processar o lote de 300 registros, a rotina fica parada e não envia.'}),today)
  assert.equal(batch.level,'critical');assert.match(batch.triage.nextAction,/antes de reprocessar/)
  const integration=analyzeTicketFull(row('2',{title:'Integração com Medicsys',description:'O webservice não retorna e não conseguimos transmitir os registros.'}),today)
  assert.match(integration.triage.nextAction,/origem e destino/)
})
test('recurso concorrente: sessões e limites antes de alterações',()=>{
  const a=analyzeTicketFull(row('1',{title:'Licenças no Protheus',description:'Quando outro usuário entra, não conseguimos abrir o sistema. Licenças ocupadas.'}),today)
  assert.equal(a.level,'critical');assert.match(a.triage.nextAction,/sessões simultâneas/)
})
test('correlaciona bloqueio e lentidão geral no mesmo setor e janela',()=>{
  const a=row('1',{title:'Emissão de guias',description:'Não conseguimos gerar as guias no sistema Medicsys.'})
  const b=row('2',{title:'Lentidão geral',description:'Todo o setor está com lentidão no sistema Medicsys.',requester_name:'João'})
  const q=analyzeTicketQueue([a,b],today)
  assert.equal(q.get('1').triage.relations[0].type,'shared');assert.equal(q.get('2').triage.relations[0].number,1)
  assert.match(q.get('1').triage.correlation,/medicsys/)
  assert.match(q.get('1').triage.alert,/não presuma causa comum/)
})
test('correlaciona bloqueio específico com degradação geral do mesmo setor sem inventar recurso',()=>{
  const a=row('1',{title:'Emissão de guias',description:'Não conseguimos gerar as guias.'})
  const b=row('2',{title:'Lentidão geral',description:'Todo o setor está com lentidão.'})
  assert.equal(analyzeTicketQueue([a,b],today).get('1').triage.relations[0].type,'shared')
})
test('possível duplicidade entre usuários distintos, nunca altera chamados',()=>{
  const a=row('1',{title:'Erro ao emitir guias no Medicsys',description:'Não conseguimos emitir guias no Medicsys, mensagem de falha.'})
  const b=row('2',{title:a.title,description:a.description,requester_name:'João'})
  const q=analyzeTicketQueue([a,b],today)
  assert.equal(q.get('1').triage.relations[0].type,'duplicate')
  assert.match(q.get('1').triage.correlation,/Possível duplicidade/)
})
test('não associa apenas departamento, chamados encerrados ou outros workspaces',()=>{
  const a=row('1',{title:'Falha de emissão no Medicsys',description:'Não conseguimos emitir guias no Medicsys.'})
  const unrelated=row('2',{title:'Erro na impressora Zebra',description:'Não conseguimos imprimir etiquetas na impressora Zebra.'})
  const other=row('3',{title:a.title,description:a.description,workspace_id:'ws-b'})
  const closed=row('4',{title:a.title,description:a.description,status:'resolvido'})
  const distant=row('5',{title:a.title,description:a.description,opened_at:'2026-02-01T12:00:00Z'})
  const q=analyzeTicketQueue([a,unrelated,other,closed,distant],today)
  assert.deepEqual(q.get('1').triage.relations,[]);assert.match(q.get('1').triage.correlation,/Sem correlação consistente/)
  assert.equal(q.get('4').level,'ok')
})
test('negação, recuperação posterior e demanda preventiva não viram incidentes',()=>{
  const neg=analyzeTicketFull(row('1',{title:'Verificação',description:'Não houve falhas nem lentidão. Sistema funcionando normalmente.'}),today)
  assert.equal(neg.level,'ok')
  const recovered=analyzeTicketFull(row('2',{title:'Falha no Medicsys',description:'Não conseguimos emitir guias.',comments:[comment('Sistema voltou a funcionar normalmente.')] }),today)
  assert.equal(recovered.level,'ok')
  const preventive=analyzeTicketFull(row('3',{title:'Configuração de rotina',description:'Solicito configuração para evitar falhas no processamento.'}),today)
  assert.equal(preventive.level,'ok')
})
test('prévia isolada não finge ter consultado a fila',()=>{
  assert.match(analyzeTicketFull(row('1'),today).triage.correlation,/não consultada/)
})
test('processamento parcial sem palavra erro gera investigação do lote',()=>{
  const a=analyzeTicketFull(row('1',{title:'Importação de registros',description:'Na carga de 300 registros, só processa 5. O restante fica pendente.'}),today)
  assert.equal(a.level,'critical');assert.match(a.triage.nextAction,/reprocessar/)
})
test('atualização recente de chamado antigo participa da janela de correlação',()=>{
  const a=row('1',{opened_at:'2026-02-01T12:00:00Z',title:'Emissão Medicsys',description:'Falha na emissão de guias Medicsys.',comments:[comment('Ainda não conseguimos emitir guias no Medicsys.')]})
  const b=row('2',{title:'Lentidão Medicsys',description:'Lentidão no Medicsys.'})
  assert.equal(analyzeTicketQueue([a,b],today).get('1').triage.relations[0].type,'shared')
})
