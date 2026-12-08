/** Maps native scroll progress to a valid, reversible video timestamp. */
export function scrollToVideoTime(progress:number,duration:number){
  if(!Number.isFinite(duration)||duration<=0)return 0
  const p=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0
  return p*Math.max(0,duration-1/24)
}
