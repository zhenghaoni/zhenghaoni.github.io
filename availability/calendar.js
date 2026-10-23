import {buildDays,clock,segments,dateKey} from './time.mjs';
const API='https://apple-availability-grealish.whitespice513.chatgpt.site';
const LOCAL=location.hostname==='127.0.0.1'&&location.port==='8794';
const $=id=>document.getElementById(id);
let token=sessionStorage.getItem('availability-session')||'',snapshot=null,week=0,currentUser=null,selectedDay=null,requestVersion=0;
const timeZone=()=> $('timeZone').value==='local'?Intl.DateTimeFormat().resolvedOptions().timeZone:(snapshot?.timeZone||'America/Toronto');
async function api(path,options={}){
 const headers={'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...options.headers};
 const response=await fetch((LOCAL?'':API)+'/api/'+path,{...options,headers,cache:'no-store'});
 const result=await response.json();
 if(!response.ok){if(response.status===401&&path!=='login')signedOut();throw Error(result.error||'Service temporarily unavailable');}return result;
}
function signedOut(){requestVersion++;token='';snapshot=null;currentUser=null;sessionStorage.removeItem('availability-session');$('calendarPanel').hidden=true;$('loginPanel').hidden=false;$('logout').hidden=true;$('days').replaceChildren();$('detail').hidden=true;$('users').replaceChildren();$('adminPanel').hidden=true;}
async function signedIn(user){currentUser=user;$('loginPanel').hidden=true;$('calendarPanel').hidden=false;$('logout').hidden=false;$('adminPanel').hidden=user.role!=='admin';await load();if(user.role==='admin')await loadUsers();}
$('loginForm').addEventListener('submit',async e=>{e.preventDefault();const button=e.currentTarget.querySelector('button');button.disabled=true;$('loginError').textContent='';try{const r=await api('login',{method:'POST',body:JSON.stringify({username:$('username').value,password:$('password').value})});token=r.token;sessionStorage.setItem('availability-session',token);$('password').value='';await signedIn(r.user);}catch(e){$('loginError').textContent=e.message;}finally{button.disabled=false;}});
$('logout').onclick=async()=>{try{await api('logout',{method:'POST',body:'{}'});}finally{signedOut();}};
async function load(){const version=++requestVersion;try{const d=await api('availability');if(version!==requestVersion||!currentUser)return;snapshot=d;render();}catch(e){if(version!==requestVersion||!currentUser)return;$('notice').hidden=false;$('notice').textContent='Unable to refresh: '+e.message;$('days').replaceChildren();$('detail').hidden=true;$('syncStatus').textContent='Connection unavailable';}}
function render(){
 const s=snapshot,tz=timeZone();if(!s)return;
 const stale=s.status!=='ready'||Date.now()-s.generatedAt>300000;
 $('notice').hidden=!stale;$('days').replaceChildren();$('detail').hidden=true;
 if(stale){$('notice').textContent=s.reason||'Availability is unavailable. Please contact me to confirm a time.';$('syncStatus').textContent=s.generatedAt?'Last synced '+new Date(s.generatedAt).toLocaleString('en-US'):'Waiting for Mac sync';$('range').textContent='No availability data';return;}
 $('syncStatus').textContent=(LOCAL?'Local preview · ':'')+'Updated '+clock(s.generatedAt,tz)+' · '+tz+' · Private details hidden';
 $('timeZone').options[0].textContent='Calendar · '+s.timeZone;
 renderMini(s,tz); const all=buildDays(s.windowStart,s.windowEnd,tz);const max=Math.floor((all.length-1)/7);week=Math.min(week,max);const days=all.slice(week*7,week*7+7);
 $('previous').disabled=week===0;$('next').disabled=week===max;
 $('range').textContent=days.length?new Intl.DateTimeFormat('en-US',{timeZone:tz,month:'short',day:'numeric'}).format(days[0].start)+' — '+new Intl.DateTimeFormat('en-US',{timeZone:tz,month:'short',day:'numeric'}).format(days.at(-1).start):'';
 for(const day of days){
  const card=document.createElement('article');card.className='day';const head=document.createElement('button');head.className='day-heading';
  const weekday=document.createElement('span');weekday.className='weekday';weekday.textContent=new Intl.DateTimeFormat('en-US',{timeZone:tz,weekday:'short'}).format(day.start);
  const n=document.createElement('span');n.className='date';n.textContent=new Intl.DateTimeFormat('en',{timeZone:tz,day:'numeric'}).format(day.start);
  head.append(weekday,n);if(day.key===dateKey(Date.now(),tz)){const tag=document.createElement('span');tag.className='today';tag.textContent='Today';head.append(tag);}
  head.onclick=()=>showDetail(day,card);card.append(head);
  const timeline=document.createElement('div');timeline.className='timeline';const duration=day.end-day.start;
  for(let t=day.start;t<day.end;t+=3600000){const label=clock(t,tz);const tick=document.createElement('div');tick.className='tick';tick.style.top=(t-day.start)/duration*100+'%';const txt=document.createElement('span');txt.textContent=label.slice(0,2);tick.append(txt);timeline.append(tick);}
  const tick=document.createElement('div');tick.className='tick';tick.style.top='100%';const label=document.createElement('span');label.textContent=clock(day.end,tz)==='00:00'?'24':clock(day.end,tz).slice(0,2);tick.append(label);timeline.append(tick);
  for(const span of segments(day,s.busy).filter(x=>x.busy)){const block=document.createElement('button');block.className='busy-block';block.style.top=(span.start-day.start)/duration*100+'%';block.style.height=(span.end-span.start)/duration*100+'%';block.title='Busy '+clock(span.start,tz)+'–'+clock(span.end,tz);block.setAttribute('aria-label',block.title);if(span.end-span.start>=45*60000){block.textContent='Busy';}block.onclick=()=>showDetail(day,card);timeline.append(block);}
  if(Date.now()>day.start){const past=document.createElement('div');past.className='past-block';past.style.height=Math.min(1,(Date.now()-day.start)/duration)*100+'%';timeline.append(past);if(Date.now()<day.end){const line=document.createElement('div');line.className='now-line';line.style.top=(Date.now()-day.start)/duration*100+'%';timeline.append(line);}}
  card.append(timeline);const foot=document.createElement('div');foot.className='day-foot';foot.textContent=Math.round(duration/3600000)!==24?'DST: '+(duration/3600000).toFixed(0)+' hours':'All day';card.append(foot);$('days').append(card);
 }
 if(selectedDay){const day=days.find(d=>d.key===selectedDay);if(day)showDetail(day,$('days').children[days.indexOf(day)]);}
}
function renderMini(s,tz){
 const start=new Date(s.windowStart);const parts=new Intl.DateTimeFormat('en-US',{timeZone:tz,year:'numeric',month:'numeric'}).formatToParts(start);const year=Number(parts.find(x=>x.type==='year').value),month=Number(parts.find(x=>x.type==='month').value)-1;
 $('miniMonth').textContent=new Intl.DateTimeFormat('en-US',{timeZone:tz,month:'long',year:'numeric'}).format(start);const target=$('miniCalendar');target.replaceChildren();
 for(const letter of ['S','M','T','W','T','F','S']){const el=document.createElement('span');el.className='dow';el.textContent=letter;target.append(el);}
 const first=new Date(Date.UTC(year,month,1)).getUTCDay(),count=new Date(Date.UTC(year,month+1,0)).getUTCDate();for(let i=0;i<first;i++)target.append(document.createElement('span'));
 const days=buildDays(s.windowStart,s.windowEnd,tz);for(let n=1;n<=count;n++){const key=year+'-'+String(month+1).padStart(2,'0')+'-'+String(n).padStart(2,'0');const b=document.createElement('button');b.textContent=n;b.setAttribute('aria-label','Show '+key);const index=days.findIndex(d=>d.key===key);b.disabled=index<0;if(index>=0)b.className='in-range';if(key===dateKey(Date.now(),tz))b.classList.add('today');b.onclick=()=>{week=Math.floor(index/7);selectedDay=key;render();};target.append(b);}
}
function showDetail(day,card){selectedDay=day.key;document.querySelectorAll('.day').forEach(x=>x.classList.remove('selected'));card.classList.add('selected');const target=$('detail');target.replaceChildren();target.hidden=false;const heading=document.createElement('h3');heading.textContent=day.key+' · '+timeZone();target.append(heading);const list=document.createElement('div');list.className='detail-list';const tz=timeZone();for(const s of segments(day,snapshot.busy)){const row=document.createElement('div');row.className='detail-item'+(s.busy?' busy-item':'');const time=document.createElement('span');const fmt=t=>new Intl.DateTimeFormat('en-GB',{timeZone:tz,hour:'2-digit',minute:'2-digit',timeZoneName:'short',hourCycle:'h23'}).format(t);time.textContent=fmt(s.start)+' – '+(s.end===day.end&&clock(s.end,tz)==='00:00'?'24:00':fmt(s.end));const state=document.createElement('span');state.textContent=s.busy?'Busy':'Free';row.append(time,state);list.append(row);}target.append(list);}
$('today').onclick=()=>{week=0;selectedDay=null;render();};
$('previous').onclick=()=>{week--;selectedDay=null;render();};$('next').onclick=()=>{week++;selectedDay=null;render();};$('timeZone').onchange=()=>{week=0;selectedDay=null;render();};$('refresh').onclick=load;
async function loadUsers(){try{const r=await api('users');$('users').replaceChildren();for(const u of r.users){const row=document.createElement('div');row.className='user-row';const name=document.createElement('span');name.textContent=u.username+' · '+(u.role==='admin'?'Admin':u.active?'Guest':'Disabled');row.append(name);if(u.role!=='admin'&&u.active){const b=document.createElement('button');b.className='outline';b.textContent='Disable';b.onclick=async()=>{if(!confirm('Disable '+u.username+'? This guest will lose calendar access.'))return;try{await api('users/'+encodeURIComponent(u.id),{method:'DELETE'});await loadUsers();}catch(e){$('adminMessage').textContent=e.message;}};row.append(b);}$('users').append(row);}}catch(e){$('adminMessage').textContent=e.message;}}
$('generatePassword').onclick=()=>{const bytes=crypto.getRandomValues(new Uint8Array(18));const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';const password=Array.from(bytes,b=>alphabet[b%alphabet.length]).join('');$('createUser').elements.password.value=password;$('adminMessage').textContent='Generated password: '+password+' (share it with your guest)';};
$('createUser').onsubmit=async e=>{e.preventDefault();const form=e.currentTarget;try{await api('users',{method:'POST',body:JSON.stringify({username:form.elements.username.value,password:form.elements.password.value})});$('adminMessage').textContent='Guest created. Share the username and password directly; no email was sent.';form.reset();await loadUsers();}catch(e){$('adminMessage').textContent=e.message;}};
setInterval(()=>{if(currentUser)load();},60000);setInterval(()=>{if(currentUser&&snapshot&&Date.now()-snapshot.generatedAt>300000)render();},10000);
if(LOCAL){token='local';signedIn({username:'local-preview',role:'viewer'});}else if(token){api('me').then(r=>signedIn(r.user)).catch(()=>signedOut());}
