// Generates a short test tone in memory and removes only its own test data.
import {createClient} from '@supabase/supabase-js'
import {chromium} from '@playwright/test'
import {randomUUID,randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import assert from 'node:assert/strict'
const {XODO_TEST_URL:url,XODO_TEST_ANON:anon,XODO_TEST_SERVICE:service}=process.env
if(!url||!anon||!service)throw new Error('Missing test environment')
if(new URL(url).hostname!==`${readFileSync('supabase/.temp/project-ref','utf8').trim()}.supabase.co`)throw new Error('Linked project does not match Auth project')
const options={auth:{persistSession:false,autoRefreshToken:false}}
const privileged=createClient(url,service,options),client=createClient(url,anon,options)
const email=`xodo-music-${randomUUID()}@example.com`,password=randomBytes(24).toString('base64url')
let id='',trackId='',objectPath='',browser
const check=(r,label)=>{if(r.error)throw new Error(`${label}: ${r.error.message}`);return r.data}
function runSql(sql){
 const dir=mkdtempSync(join(tmpdir(),'xodo-music-'))
 try{const file=join(dir,'fixture.sql');writeFileSync(file,sql);execFileSync('cmd.exe',['/c','npx.cmd','--yes','supabase','db','query','--remote','--file',file,'--yes'],{stdio:'ignore'})}
 finally{rmSync(dir,{recursive:true,force:true})}
}
try{
 const created=check(await privileged.auth.admin.createUser({email,password,email_confirm:true}),'create user');id=created.user.id
 runSql(`do $$begin if exists(select 1 from public.music_tracks) then raise exception 'Music test requires an empty music library'; end if; end$$; insert into public.user_roles(user_id,role) values ('${id}','admin');`)
 check(await client.auth.signInWithPassword({email,password}),'sign in')
 browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']})
 const page=await browser.newPage()
 await page.goto('https://bastiiiuuu.github.io/xodo/')
 const bytes=await page.evaluate(async()=>{
  const context=new AudioContext(),oscillator=context.createOscillator(),gain=context.createGain(),destination=context.createMediaStreamDestination()
  gain.gain.value=0.02;oscillator.connect(gain);gain.connect(destination);oscillator.start()
  const recorder=new MediaRecorder(destination.stream,{mimeType:'audio/mp4'}),chunks=[]
  recorder.ondataavailable=event=>chunks.push(event.data)
  const stopped=new Promise(resolve=>{recorder.onstop=resolve})
  recorder.start();await new Promise(resolve=>setTimeout(resolve,350));recorder.stop();await stopped
  oscillator.stop();await context.close()
  return Array.from(new Uint8Array(await new Blob(chunks,{type:'audio/mp4'}).arrayBuffer()))
 })
 const audio=Buffer.from(bytes);assert.ok(audio.length>0,'No audio was recorded')
 const track=check(await client.rpc('reserve_music',{p_title:'Prueba temporal',p_mime:'audio/mp4',p_size:audio.length}),'reserve track')
 objectPath=track.object_path;trackId=track.id
 check(await client.storage.from('xodo-audio').upload(objectPath,audio,{contentType:'audio/mp4'}),'upload track')
 check(await client.rpc('activate_music',{p_track_id:trackId}),'activate track')
 const signed=check(await client.storage.from('xodo-audio').createSignedUrl(objectPath,60),'sign track')
 const playable=await page.evaluate(async signedUrl=>{
  const audio=new Audio(signedUrl)
  await Promise.race([new Promise((resolve,reject)=>{audio.onloadedmetadata=resolve;audio.onerror=()=>reject(new Error('Audio decoding failed'))}),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Audio loading timed out')),10000))])
  await audio.play();const duration=audio.duration;audio.pause();return duration
 },signed.signedUrl)
 assert.ok(Number.isFinite(playable)&&playable>0,'Audio duration invalid')
 console.log('Private audio upload, activation, decoding and playback passed.')
}finally{
 try{await browser?.close()}catch{console.error('Browser cleanup failed');process.exitCode=1}
 if(objectPath){const r=await privileged.storage.from('xodo-audio').remove([objectPath]);if(r.error){console.error('Audio cleanup failed:',r.error.message);process.exitCode=1}}
 if(trackId){const r=await client.rpc('forget_music',{p_track_id:trackId});if(r.error){console.error('Track cleanup failed:',r.error.message);process.exitCode=1}}
 if(id){const r=await privileged.auth.admin.deleteUser(id);if(r.error){console.error('User cleanup failed:',r.error.message);process.exitCode=1}}
}
