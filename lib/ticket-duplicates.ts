export type DuplicateCandidate={id:string;number:number;title:string;description:string|null;requester_name:string|null;department:string|null}
const normalized=(v:string|null|undefined)=>(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const tokens=(v:string|null|undefined)=>new Set(normalized(v).split(' ').filter(s=>s.length>2))
function similarity(a:string|null,b:string|null){const x=tokens(a),y=tokens(b);const common=[...x].filter(t=>y.has(t)).length;return common/Math.max(1,new Set([...x,...y]).size)}
export function similarTicket(draft:Pick<DuplicateCandidate,'title'|'description'|'requester_name'|'department'>,row:DuplicateCandidate){
  const title=normalized(draft.title),other=normalized(row.title)
  const requester=normalized(draft.requester_name),r=normalized(row.requester_name)
  if(requester&&r&&requester!==r)return false
  const department=normalized(draft.department),d=normalized(row.department)
  if(department&&d&&department!==d)return false
  if(title&&title===other)return !draft.description||!row.description||similarity(draft.description,row.description)>=.55
  return similarity(draft.title,row.title)>=.65&&similarity(draft.description,row.description)>=.65
}
