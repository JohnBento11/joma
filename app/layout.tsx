import './globals.css'
import type {Viewport} from 'next'
import {Sora} from 'next/font/google'
import Pwa from '@/components/pwa'
const f=Sora({subsets:['latin'],variable:'--font'})
export const metadata={title:'JOMA',description:'Your Personal & Corporate Workspace',appleWebApp:{capable:true,title:'JOMA',statusBarStyle:'default' as const},icons:{apple:'/icons/apple-icon-180.png'}}
export const viewport:Viewport={themeColor:'#F4F7F9',viewportFit:'cover',width:'device-width',initialScale:1}
export default function Root({children}:{children:React.ReactNode}){return <html lang="pt-BR" className={f.variable}><body className="font-sans antialiased"><Pwa/><div className="relative z-10">{children}</div></body></html>}
