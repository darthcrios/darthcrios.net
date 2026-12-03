/* 01 — Configuration. Set API to your deployed Worker URL. */
const STREAM = 'https://radio.darthcrios.net/stream';
const STATUS = 'https://radio.darthcrios.net/status-json.xsl';
const API = ''; // Example: https://radio-api.darthcrios.net (no trailing slash)
const $ = id => document.getElementById(id);
const audio = $('radioAudio'), secret = $('secretAudio'), button = $('playPauseBtn');
let wanted=false, retry=0, timer, watchdog, generation=0, history=[];
for(let i=0;i<48;i++){const bar=document.createElement('i');bar.style.setProperty('--h',`${10+Math.abs(Math.sin(i*1.7))*48}px`);bar.style.setProperty('--delay',`${-i*.07}s`);$('wave').append(bar);}
/* 02 — Playback state follows actual media events. */
function state(message,active=false){$('statusText').textContent=message;$('link').textContent=active?'LIVE':wanted?'CONNECTING':'STANDBY';button.textContent=wanted?'DISCONNECT':'CONNECT TO TRANSMISSION';document.body.classList.toggle('playing',active);}
function stop(){wanted=false;generation++;clearTimeout(timer);clearTimeout(watchdog);audio.pause();audio.removeAttribute('src');audio.load();state('Disconnected');}
function reconnect(){if(!wanted||timer)return;clearTimeout(watchdog);const delay=Math.min(30000,1000*2**Math.min(retry++,5));state(`Signal lost. Retrying in ${delay/1000}s…`);timer=setTimeout(()=>{timer=null;if(wanted)connect();},delay);}
async function connect(){const attempt=++generation;clearTimeout(watchdog);state('Acquiring signal…');audio.src=STREAM;watchdog=setTimeout(reconnect,15000);try{await audio.play();}catch(e){if(!wanted||attempt!==generation)return;if(e.name==='NotAllowedError'){stop();state('Tap connect to resume playback.');}else reconnect();}}
button.addEventListener('click',()=>{if(wanted){stop();timer=null;}else{secret.pause();wanted=true;retry=0;connect();}});
audio.addEventListener('playing',()=>{if(!wanted)return;clearTimeout(timer);timer=null;clearTimeout(watchdog);retry=0;state('Live transmission',true);});
for(const event of ['error','ended'])audio.addEventListener(event,reconnect);
for(const event of ['waiting','stalled'])audio.addEventListener(event,()=>{if(wanted){state('Buffering…');clearTimeout(watchdog);watchdog=setTimeout(reconnect,15000);}});
secret.addEventListener('play',()=>{if(wanted){stop();timer=null;}});
/* 03 — Metadata and session history. No fabricated statistics. */
function normalize(data){const raw=data.icestats?.source;const sources=Array.isArray(raw)?raw:raw?[raw]:[];const s=sources.find(x=>{try{return new URL(x.listenurl).pathname==='/stream';}catch{return false;}})||(sources.length===1?sources[0]:null);return {online:!!s,title:s?.title||'',artist:s?.artist||'',listeners:s?.listeners??null};}
function renderHistory(){const list=$('history');list.replaceChildren();for(const item of history){const li=document.createElement('li'),name=document.createElement('span'),time=document.createElement('time');name.textContent=[item.artist,item.title].filter(Boolean).join(' — ');time.textContent=new Date(item.at).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});li.append(name,time);list.append(li);}if(!history.length){const li=document.createElement('li');li.textContent='No transmissions recorded yet.';list.append(li);}}
async function poll(){try{const r=await fetch(API?`${API}/status`:STATUS,{cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('status');const raw=await r.json(),s=API?raw:normalize(raw);$('server').textContent=s.online?'ONLINE':'OFFLINE';$('listeners').textContent=s.online&&s.listeners!=null?s.listeners:'—';$('nowPlaying').textContent=s.online?(s.title||'Live broadcast'):'No active broadcast';$('artist').textContent=s.online?s.artist||'':'';if(s.online&&s.title&&(history[0]?.title!==s.title||history[0]?.artist!==s.artist)){history.unshift({title:s.title,artist:s.artist,at:Date.now()});history=history.slice(0,10);renderHistory();}}catch{$('server').textContent='UNKNOWN';$('listeners').textContent='—';$('nowPlaying').textContent='Metadata unavailable';$('artist').textContent='';}finally{setTimeout(poll,15000);}}
/* 04 — Protected track. Never store an access code in frontend source. */
$('unlockForm').addEventListener('submit',async e=>{e.preventDefault();if(!API){$('secretStatus').textContent='Classified service not configured.';return;}const b=$('unlockBtn');b.disabled=true;try{const r=await fetch(`${API}/unlock`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:$('secretCode').value}),signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error(r.status===403?'Access denied.':'Service unavailable.');const data=await r.json();secret.src=data.url;secret.hidden=false;$('secretStatus').textContent='Access granted. Press play.';}catch(e){$('secretStatus').textContent=e.message;}finally{$('secretCode').value='';b.disabled=false;}});
/* 05 — PWA registration */
if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js').catch(console.warn);poll();
