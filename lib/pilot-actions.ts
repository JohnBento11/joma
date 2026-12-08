'use server'
import {enterpriseContext} from './enterprise-server'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
export async function addPilot(fd:FormData){
 const ctx=await enterpriseContext(true);if(!ctx)redirect('/corp')
 const manual=Number(fd.get('manual')),joma=Number(fd.get('joma')),risk=fd.get('risk')==='on',prevented=fd.get('prevented')==='on'
 if(!Number.isInteger(manual)||manual<1||manual>1440||!Number.isInteger(joma)||joma<0||joma>1440||(prevented&&!risk))redirect('/corp/piloto?error=invalid')
 const {error}=await ctx.sb.from('enterprise_pilot').insert({workspace_id:ctx.workspace,owner_id:ctx.user.id,manual_minutes:manual,joma_minutes:joma,validated_risk:risk,prevented_delay:prevented})
 if(error)redirect('/corp/piloto?error=save')
 revalidatePath('/corp/piloto');redirect('/corp/piloto?success=1')
}
