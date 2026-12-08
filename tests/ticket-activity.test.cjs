const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const code=ts.transpileModule(fs.readFileSync('lib/ticket-actions.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const uuid='12345678-1234-4234-8234-123456789abc'
function setup(){
  const tickets=[{id:'ticket-a',workspace_id:'ws-a',status:'novo',updated_at:'version1',next_action:null},{id:'ticket-b',workspace_id:'ws-b',status:'novo',updated_at:'version1',next_action:null}]
  const comments=[]
  let inserts=0
  const paths=[]
  const sb={auth:{getUser:async()=>({data:{user:{id:'user'}}})},rpc:async()=>({data:'ws-a',error:null}),from(table){
    const rows=table==='tickets'?tickets:comments
    const filters=[]
    let op='select',patch=null
    const query={
      select(){return this},eq(k,v){filters.push([k,v]);return this},update(value){op='update';patch=value;return this},insert(value){op='insert';patch=value;return this},
      async maybeSingle(){return execute(true)},then(resolve,reject){return Promise.resolve(execute(false)).then(resolve,reject)}
    }
    function execute(single){
      const matching=rows.filter(r=>filters.every(([k,v])=>r[k]===v))
      if(op==='insert'){if(rows.some(r=>r.id===patch.id))return {error:{code:'23505'}};inserts++;rows.push({...patch});return {data:null,error:null}}
      if(op==='update'){for(const r of matching)Object.assign(r,patch);return {data:single?matching[0]??null:matching,error:null}}
      return {data:single?matching[0]??null:matching,error:null}
    }
    return query
  }}
  const mod={exports:{}}
  const resolve=p=>p==='next/cache'?{revalidatePath:path=>paths.push(path)}:p==='@/lib/supabase/server'?{createClient:async()=>sb}:p==='@/lib/ticket-duplicates'?{}:p==='@/lib/tickets'?{}:p==='@/lib/flash'?{}:require(p)
  new Function('require','module','exports',code)(resolve,mod,mod.exports)
  return {...mod.exports,tickets,comments,paths,getInserts:()=>inserts}
}
test('atualização persiste uma vez e revalida as telas',async()=>{
  const s=setup()
  assert.equal((await s.registerTicketUpdate('ticket-a',uuid,'Teste concluído')).ok,true)
  assert.equal((await s.registerTicketUpdate('ticket-a',uuid,'Teste concluído')).ok,true)
  assert.equal(s.getInserts(),1);assert.equal(s.comments[0].body,'Teste concluído')
  assert.ok(s.paths.includes('/corp/chamados'))
})
test('idempotência impede reusar o ID para conteúdo diferente',async()=>{
  const s=setup();await s.registerTicketUpdate('ticket-a',uuid,'Primeiro')
  assert.equal((await s.registerTicketUpdate('ticket-a',uuid,'Segundo')).ok,false);assert.equal(s.comments.length,1)
})
test('painel não escreve em workspace diferente nem aceita status inválido',async()=>{
  const s=setup()
  assert.equal((await s.registerTicketUpdate('ticket-b',uuid,'Teste')).ok,false)
  assert.equal((await s.saveTicketProgress('ticket-b','version1','em_andamento','teste')).ok,false)
  assert.equal((await s.saveTicketProgress('ticket-a','version1','resolvido','teste')).ok,false)
  assert.equal(s.comments.length,0);assert.equal(s.tickets[0].status,'novo')
})
test('andamento protege alteração concorrente e mantém demais campos',async()=>{
  const s=setup()
  assert.equal((await s.saveTicketProgress('ticket-a','versao-antiga','em_andamento','teste')).ok,false)
  assert.equal((await s.saveTicketProgress('ticket-a','version1','em_andamento','Validar retorno')).ok,true)
  assert.equal(s.tickets[0].status,'em_andamento');assert.equal(s.tickets[0].next_action,'Validar retorno')
  assert.equal((await s.saveTicketProgress('ticket-a','version1','pendente','Outra ação')).ok,false)
})
