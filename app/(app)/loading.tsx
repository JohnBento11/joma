export default function Loading(){
  return <div className="space-y-6" role="status" aria-label="Carregando">
    <div className="h-8 w-64 animate-pulse rounded-lg bg-surface2"/>
    <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
      {[0,1,2,3].map(i=><div key={i} className="h-24 animate-pulse rounded-xl border border-line bg-surface"/>)}
    </div>
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="h-56 animate-pulse rounded-xl border border-line bg-surface"/>
      <div className="h-56 animate-pulse rounded-xl border border-line bg-surface"/>
    </div>
  </div>
}
