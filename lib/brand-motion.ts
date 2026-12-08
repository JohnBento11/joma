// Motion de marca: parâmetros editáveis, compartilhados por componentes.
export const BRAND_EASE=[.23,1,.32,1] as const
export const BRAND_MOTION={panelEnter:.32,panelExit:.20,press:.14,stagger:.038,heroReveal:.65,heroStagger:[0,.11,.19]} as const
export const panelEnter={opacity:0,y:12,scale:.985}
export const panelVisible={opacity:1,y:0,scale:1}
export const panelExit={opacity:0,y:-8,scale:.99}
