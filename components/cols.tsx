export default function Cols({title,rows,unit=''}:{title:string;rows:{l:string;n:number}[];unit?:string}){
  const m=Math.max(0.0001,...rows.map(r=>r.n)),few=rows.length<=12
  return <section className="rounded-xl border border-line bg-surface p-4"><h2 className="mb-3 text-sm font-semibold">{title}</h2>
    <div className="flex h-32 items-end gap-1">{rows.map(r=><div key={r.l} title={`${r.l}: ${r.n}${unit}`} className="flex h-full min-w-0 flex-1 flex-col justify-end"><div className="w-full rounded-t bg-accent" style={{height:`${Math.max(r.n>0?3:0,r.n/m*100)}%`}}/></div>)}</div>
    <div className="mt-1 flex gap-1 text-[10px] text-muted">{rows.map((r,i)=><span key={r.l} className="min-w-0 flex-1 truncate text-center">{few||i===0||i===rows.length-1?r.l:''}</span>)}</div></section>
}
