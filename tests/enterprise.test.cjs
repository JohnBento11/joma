const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),ts=require('typescript')
function load(file,resolve=require){const m={exports:{}};new Function('require','module','exports',ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(resolve,m,m.exports);return m.exports}
const tickets=load('lib/tickets.ts'),{metrics,pilotMetrics}=load('lib/enterprise.ts',p=>p==='./tickets'?tickets:require(p))
test('registered deadline compliance excludes missing deadlines and cancelled tickets',()=>{
 const base={status:'resolvido',opened_at:'2026-03-10T12:00:00Z',resolved_at:'2026-03-12T12:00:00Z',due_date:'2026-03-12',category:'Acesso'}
 const r=metrics([base,{...base,due_date:null},{...base,due_date:'2026-03-11'},{...base,status:'cancelado'},{...base,status:'novo',resolved_at:null,due_date:'2026-03-11'}],'2026-03-12')
 assert.equal(r.rate,50);assert.equal(r.eligible,2);assert.equal(r.active,1);assert.equal(r.late,1);assert.equal(r.avgHours,48)
})
test('no samples produce no invented SLA or mean',()=>{const r=metrics([],'2026-03-12');assert.equal(r.rate,null);assert.equal(r.avgHours,null)})
test('pilot reports net time including negative savings and counts only validated prevention',()=>{assert.deepEqual(pilotMetrics([{manual_minutes:20,joma_minutes:15,validated_risk:true,prevented_delay:true},{manual_minutes:5,joma_minutes:12,validated_risk:false,prevented_delay:false}]),{samples:2,minutes:-2,risks:1,prevented:1})})
test('migration removes automatic membership and prohibits application writes to audit',()=>{const sql=fs.readFileSync('supabase/enterprise.sql','utf8');assert.doesNotMatch(sql,/insert into public.workspace_members/i);assert.match(sql,/revoke all on public.enterprise_audit from public,anon,authenticated/);assert.match(sql,/grant select on public.enterprise_audit to authenticated/);assert.match(sql,/after insert or update or delete on public.tickets/)})
test('xlsx contains valid package parts and treats formula-like values as text',()=>{
 const {reportXlsx}=load('lib/report-xlsx.ts')
 const {unzipSync,strFromU8}=require('fflate')
 const f=unzipSync(reportXlsx([['=1+1',7],['A & B','<text>']],'2026-03-12'))
 assert.ok(f['[Content_Types].xml']);assert.ok(f['xl/workbook.xml'])
 const xml=strFromU8(f['xl/worksheets/sheet1.xml'])
 assert.match(xml,/t="inlineStr"><is><t xml:space="preserve">=1\+1/);assert.match(xml,/<v>7<\/v>/);assert.match(xml,/A &amp; B/);assert.match(xml,/&lt;text&gt;/)
})
