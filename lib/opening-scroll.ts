/** Maps native scroll progress to a valid, reversible video timestamp. */
export function scrollToVideoTime(progress:number,duration:number){
  if(!Number.isFinite(duration)||duration<=0)return 0
  const p=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0
  return p*Math.max(0,duration-1/24)
}

/** Choose the high-resolution desktop film without forcing a heavy stream on constrained devices. */
export function openingQuality({desktop,reduced,saveData,effectiveType}:{desktop:boolean;reduced:boolean;saveData?:boolean;effectiveType?:string}):'uhd'|'hd'|null{
  if(reduced)return null
  return desktop&&!saveData&&!['slow-2g','2g','3g'].includes(effectiveType??'')?'uhd':'hd'
}
