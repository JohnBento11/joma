import './globals.css'
import type {Viewport} from 'next'
import {Manrope} from 'next/font/google'
import Pwa from '@/components/pwa'
import Cosmos from '@/components/cosmos'
const f=Manrope({subsets:['latin'],variable:'--font'})
export const metadata={title:'JOMA',description:'Your Personal & Corporate Workspace',appleWebApp:{capable:true,title:'JOMA',statusBarStyle:'black-translucent' as const},icons:{apple:'/icons/apple-icon-180.png'}}
export const viewport:Viewport={themeColor:'#030406',viewportFit:'cover',width:'device-width',initialScale:1}
export default function Root({children}:{children:React.ReactNode}){return <html lang="pt-BR" className={f.variable}><body className="font-sans antialiased"><Pwa/><Cosmos/><div className="relative z-10">{children}</div></body></html>}
