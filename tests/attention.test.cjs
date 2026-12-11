const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const ts=require('typescript')
const src=fs.readFileSync('lib/attention.ts','utf8')
const js=ts.transpileModule(src,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
const mod={exports:{}}
new Function('require','module','exports',js)((id)=>{throw Error('Unexpected runtime dependency: '+id)},mod,mod.exports)
const {buildAttentionItems}=mod.exports
const ticket=(id,changes={})=>({id,number:Number(id),title:'Solicitação '+id,description:'Precisa dia 16 e o fornecedor informou chegada dia 25.',comments:[],...changes})
const analysis=(level,changes={})=>({level,headline:'Análise',findings:[{level,title:'Conflito de datas',message:'Necessidade anterior à previsão',action:'Confirmar disponibilidade'}],evidence:'precisa dia 16',needSource:'Descrição do chamado',...changes})
test('orders critical, warning, then review regardless of input order',()=>{
 const items=buildAttentionItems([{t:ticket('2'),a:analysis('warning')},{t:ticket('3'),a:analysis('ok',{findings:[],triage:{classification:'Prazo não confirmado'}})},{t:ticket('1'),a:analysis('critical')}])
 assert.deepEqual(items.map(x=>x.ticketId),['1','2','3'])
 assert.deepEqual(items.map(x=>x.priority),['immediate','anticipated','review'])
})
test('does not present a generated summary as a literal quotation',()=>{
 const items=buildAttentionItems([{t:ticket('1',{description:'Sem data registrada.'}),a:analysis('critical',{evidence:'texto inventado',needSource:undefined})}])
 assert.equal(items[0].evidence,null)
 assert.equal(items[0].confidence,'requires-confirmation')
})
test('preserves a real original source, not the analysis paraphrase',()=>{
 const items=buildAttentionItems([{t:ticket('1'),a:analysis('critical')}])
 assert.equal(items[0].evidence.source,'Descrição')
 assert.match(items[0].evidence.excerpt,/fornecedor informou/)
})
test('does not generate attention cards for ordinary no-alert cases',()=>{
 assert.deepEqual(buildAttentionItems([{t:ticket('1'),a:analysis('ok',{findings:[]})}]),[])
})
test('keeps stable alert identity across priority changes',()=>{
 const a=buildAttentionItems([{t:ticket('1'),a:analysis('critical')}])[0]
 const b=buildAttentionItems([{t:ticket('1'),a:analysis('warning')}])[0]
 assert.equal(a.id,b.id)
})
