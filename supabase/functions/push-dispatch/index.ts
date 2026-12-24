import {withSupabase} from 'npm:@supabase/server@1.10.0'
import {dispatchBatch,type PushJob,type Queue} from './core.ts'

// Authenticated service-to-service only. Never log requests, endpoints, keys or provider responses.
export default {
  fetch:withSupabase({auth:['secret','none']},async(req,ctx)=>{
  // Scheduled requests must consume a single-use database ticket before touching the queue.
  if(ctx.authMode!=='secret'){
   const ticket=req.headers.get('x-xodo-ticket')??''
   const deny=()=>new Response(null,{status:401,headers:{'Cache-Control':'no-store'}})
   if(req.method!=='POST'||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(ticket))return deny()
   const check=await ctx.supabaseAdmin.rpc('consume_push_ticket',{p_ticket:ticket})
   if(check.error||check.data!==true)return deny()
  }
  if(req.method!=='POST')return new Response(null,{status:405,headers:{'Cache-Control':'no-store'}})
  const publicKey=Deno.env.get('VAPID_PUBLIC_KEY'),privateKey=Deno.env.get('VAPID_PRIVATE_KEY'),subject=Deno.env.get('VAPID_SUBJECT')
  if(Deno.env.get('ECE_KEYLOG')==='1'||!publicKey||!privateKey||!subject||!/^([A-Za-z0-9_-]{87})$/.test(publicKey)||!/^([A-Za-z0-9_-]{43})$/.test(privateKey)||!(/^(mailto:[^\s@]+@[^\s@]+|https:\/\/(?!localhost(?:[/:]|$))[^\s]+)$/.test(subject)))
   return Response.json({error:'configuration unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})
  const queue:Queue={
   async claim(){const {data,error}=await ctx.supabaseAdmin.rpc('claim_push_jobs',{p_limit:5});if(error)throw new Error('claim failed');return (data??[]) as PushJob[]},
   async finish(job,result){const {error}=await ctx.supabaseAdmin.rpc('finish_push_job',{p_job_id:job.job_id,p_lease_id:job.lease_id,p_outcome:result.outcome,p_error_code:result.code});if(error)throw new Error('acknowledgement failed')},
  }
  try{
   // Load only after rejecting the dependency's opt-in key logging mode.
   const {default:webpush}=await import('npm:web-push@3.6.7')
   const result=await dispatchBatch(queue,async job=>{
    // Empty payload: the service worker shows a generic message without personal details.
    await webpush.sendNotification({endpoint:job.endpoint,keys:{p256dh:job.p256dh,auth:job.auth_key}},undefined,
     {vapidDetails:{subject,publicKey,privateKey},TTL:300,timeout:5000})
   })
   return Response.json(result,{status:result.acknowledgementFailures?503:200,headers:{'Cache-Control':'no-store'}})
  }catch{return Response.json({error:'dispatch unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})}
 })
}
