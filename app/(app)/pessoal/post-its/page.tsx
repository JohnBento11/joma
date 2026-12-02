import {createClient} from '@/lib/supabase/server'
import Board from '@/components/board'
import type {Note} from '@/lib/study-types'
export default async function PostIts(){
  const sb=await createClient()
  const {data}=await sb.from('notes').select('id,body,color,pinned,tags,subject_id,x,y,w,h').order('created_at',{ascending:false})
  const {data:s}=await sb.from('subjects').select('id,name').order('name')
  return <div className="space-y-4"><h1 className="text-2xl font-semibold tracking-tight">Post-its</h1>
    <Board initial={(data??[]) as unknown as Note[]} subjects={(s??[]) as unknown as {id:string;name:string}[]}/></div>
}
