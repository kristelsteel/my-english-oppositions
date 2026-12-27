(() => {
'use strict';
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search),topic=Number(query.get('topic'));
const videos=(window.STUDY_VIDEOS?.[String(topic)]||[]).filter(v=>v&&/^[\w-]{11}$/.test(v.id));
const topics=window.DAILY_TOPICS||[],topicName=topics.find(t=>t.n===topic)?.title||('Topic '+topic);
const AUTH='oppositions_auth_v1', GAME='daily_study_plan_v1', API='https://lagznzhvhbngxvykhlvp.supabase.co', KEY='sb_publishable_o8Hppv3VgTF3lbR09RW4pQ_ol1K7_HF';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const auth=()=>read(AUTH,null);
const uid=auth()?.user?.id||'guest', storeKey='meep_daily_events_v1_'+uid;
const readEvents=()=>{const v=read(storeKey,[]);return Array.isArray(v)?v:[]};
const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const uuid=()=>globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);
const active=list=>{const deleted=new Set(list.filter(e=>e.kind==='delete').map(e=>e.target));return list.filter(e=>!deleted.has(e.id))};
function merge(a,b){const map=new Map();for(const e of [...a,...b])if(e&&typeof e.id==='string'&&typeof e.kind==='string'&&typeof e.at==='string')map.set(e.id,e);return [...map.values()].sort((x,y)=>x.at.localeCompare(y.at)||x.id.localeCompare(y.id))}
let index=0,recorded=new Set(),syncing=false,syncAgain=false;
const validTopic=Number.isInteger(topic)&&topic>0&&topics.some(t=>t.n===topic);
if(validTopic){$('backLink').href='topic'+topic+'-menu.html';$('backLink').textContent='← Topic '+topic+' · Choose mode';$('videoTopic').textContent='TOPIC '+topic;$('topicTitle').textContent=topicName;document.title='Topic '+topic+' · Video Overview';$('openContents').href='topic'+topic+'-explore.html'}
if(!validTopic||!videos.length){$('missing').hidden=false;return}
$('videoContent').hidden=false;
function planTask(list){
  const events=active(list),p=events.find(e=>e.kind==='plan'&&e.id===query.get('plan')&&e.date===day());
  const task=p?.tasks?.find(t=>String(t.id)===query.get('task')&&t.type==='watch'&&t.topic===topic);
  return p&&task&&!events.some(e=>e.kind==='done'&&e.plan===p.id&&e.task===task.id)?{p,task}:null;
}
function renderCounts(){
 const list=readEvents(),watch=active(list).filter(e=>e.kind==='log'&&e.topic===topic&&e.type==='watch');
 const specific=watch.filter(e=>e.video===videos[index].id);
 $('topicCount').textContent=watch.length;$('videoCount').textContent=specific.length;
 const last=watch.map(e=>e.date).sort().at(-1);
 $('lastWatched').textContent=last?new Date(last+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'—';
 const pending=planTask(list);$('plannedTask').hidden=!pending;
 if(pending)$('plannedTask').textContent='This video is part of today’s study plan. Mark as watched to complete the task.';
 $('markWatched').textContent=recorded.has(videos[index].id)?'Log another viewing':'✓ Mark as watched';
}
function selectVideo(i){
 index=i;const v=videos[index];
 $('videoTitle').textContent=v.title;$('videoLabel').textContent=v.label||'NotebookLM video overview';
 $('videoNumber').textContent='Video '+(i+1)+' / '+videos.length;
 $('openYoutube').href='https://youtu.be/'+v.id;
 $('player').innerHTML='<div class="player-placeholder"><span class="play-icon" aria-hidden="true">▶</span><button type="button" id="loadPlayer">Play video</button><p>Load the YouTube player to start watching.</p></div>';
 $('loadPlayer').onclick=()=>{
  const frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+v.id+'?autoplay=1';frame.title=v.title+' · YouTube video';frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';$('player').replaceChildren(frame);
 };
 $('watchStatus').textContent='';$('watchStatus').className='video-page-notice notice';
 $('playlist').hidden=videos.length<2;$('playlistItems').replaceChildren();
 for(const [j,item] of videos.entries()){
  const b=document.createElement('button');b.type='button';b.className='video-card';b.setAttribute('aria-pressed',String(j===i));
  const title=document.createElement('span');title.textContent=item.title;const sub=document.createElement('small');sub.textContent=item.label||'Video overview';title.append(sub);b.append(title);b.onclick=()=>selectVideo(j);$('playlistItems').append(b);
 }
 renderCounts();
}
function message(text,error=false){$('watchStatus').textContent=text;$('watchStatus').className='video-page-notice notice '+(error?'record-error':'recorded')}
async function locked(fn){if(navigator.locks?.request)return navigator.locks.request(storeKey,{mode:'exclusive'},fn);return fn()}
async function mark(){
 const v=videos[index];if(recorded.has(v.id)&&!confirm('Record another completed viewing of this video?'))return;
 const minutes=$('watchMinutes').value===''?0:Number($('watchMinutes').value);
 if(!Number.isFinite(minutes)||minutes<0||minutes>1440){message('Enter a valid number of minutes.',true);return}
 if((auth()?.user?.id||'guest')!==uid){location.reload();return}
 $('markWatched').disabled=true;
 try{
  let completed=false;
  await locked(()=>{const list=readEvents(),at=new Date().toISOString(),record={id:uuid(),kind:'log',topic,type:'watch',minutes,date:day(),at,video:v.id};
   const task=planTask(list);if(task)record.plannedMinutes=task.task.minutes;
   list.push(record);
   if(task){list.push({id:uuid(),kind:'done',plan:task.p.id,task:task.task.id,date:day(),at});completed=true}
   localStorage.setItem(storeKey,JSON.stringify(list));
  });
  recorded.add(v.id);$('watchMinutes').value='';renderCounts();
  message(completed?'Viewing recorded. Today’s video task is complete.':'Viewing recorded in your Study Tracker.');
  sync();
 }catch(e){message('Unable to save the viewing on this device. Try again or add it manually in your Study Tracker.',true)}
 finally{$('markWatched').disabled=false}
}
function syncStatus(t){$('videoSync').textContent=t}
async function request(path,method='GET',body=null,token=null,extra={}){
 const r=await fetch(API+path,{method,headers:{apikey:KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...extra},...(body!==null?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error('HTTP '+r.status);const text=await r.text();return text?JSON.parse(text):null;
}
async function accessToken(){
 let s=auth();if(uid==='guest'||s?.user?.id!==uid||!s.access_token)return null;
 if(s.expires_at&&Date.now()/1000>s.expires_at-90){
  const d=await request('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:s.refresh_token});
  if(d.user?.id!==uid)throw Error('Account changed');
  s={...d,expires_at:Math.floor(Date.now()/1000)+d.expires_in};localStorage.setItem(AUTH,JSON.stringify(s));
 }return s.access_token;
}
async function sync(){
 if(uid==='guest'){syncStatus('Local only · sign in to sync');return}
 if(syncing){syncAgain=true;return}
 syncing=true;syncStatus('Syncing…');
 try{
  await locked(async()=>{
   if(auth()?.user?.id!==uid)throw Error('Account changed');
   const token=await accessToken();if(!token)throw Error('Please sign in again');
   const res=await request('/rest/v1/game_saves?select=save_data&user_id=eq.'+encodeURIComponent(uid)+'&game_id=eq.'+GAME+'&limit=1','GET',null,token);
   const remote=Array.isArray(res?.[0]?.save_data?.events)?res[0].save_data.events:[];
   const list=merge(readEvents(),remote);localStorage.setItem(storeKey,JSON.stringify(list));renderCounts();
   const ids=new Set(remote.map(e=>e.id));
   if(list.some(e=>!ids.has(e.id)))await request('/rest/v1/game_saves?on_conflict=user_id,game_id','POST',{user_id:uid,game_id:GAME,save_data:{events:list,version:1}},token,{Prefer:'resolution=merge-duplicates,return=minimal'});
  });
  syncStatus('Cloud synced');
 }catch(e){syncStatus('Local progress · sync unavailable')}
 finally{syncing=false;if(syncAgain){syncAgain=false;sync()}}
}
$('markWatched').onclick=mark;$('syncVideo').onclick=sync;selectVideo(0);sync();
window.addEventListener('storage',e=>{if(e.key===storeKey)renderCounts();if(e.key===AUTH&&(auth()?.user?.id||'guest')!==uid)location.reload()});
window.addEventListener('online',sync);
})();
