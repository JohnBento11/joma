/** Maps native scroll progress to an actual frame in a 30fps film. */
export const OPENING_FPS=30
export function scrollToVideoTime(progress:number,duration:number){
  if(!Number.isFinite(duration)||duration<=0)return 0
  const p=Number.isFinite(progress)?Math.max(0,Math.min(1,progress)):0
  const lastFrame=Math.max(0,Math.ceil(duration*OPENING_FPS)-1)
  return Math.round(p*lastFrame)/OPENING_FPS
}

/** Prefer the lighter 1080p/30 film over UHD; keep 30fps on constrained devices too. */
export function openingQuality({desktop,reduced,saveData,effectiveType}:{desktop:boolean;reduced:boolean;saveData?:boolean;effectiveType?:string}):'fullhd30'|'hd30'|null{
  if(reduced)return null
  return desktop&&!saveData&&!['slow-2g','2g','3g'].includes(effectiveType??'')?'fullhd30':'hd30'
}
