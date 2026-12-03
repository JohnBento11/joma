import type {MetadataRoute} from 'next'
export default function manifest():MetadataRoute.Manifest{
  return{name:'JOMA',short_name:'JOMA',description:'Your Personal & Corporate Workspace',start_url:'/corp',display:'standalone',background_color:'#030406',theme_color:'#030406',
    icons:[{src:'/icons/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/icons/maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]}
}
