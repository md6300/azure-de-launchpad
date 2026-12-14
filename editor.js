const original=phases.map(p=>p.days.map(d=>d.slice()));
const titles=['Title','Morning exercise','Evening exercise','Acceptance criteria','Deliverable','Interview question','Detailed study notes or instructions'];
let week=0,editing=null,chapter=-1,days=[];
const offset=m=>phases.slice(0,m).reduce((a,p)=>a+p.days.length,0);
const count=m=>phases[m].days.length;
function checkPlan(plan){
 if(!Array.isArray(plan)||plan.length!==16||plan.some(w=>!Array.isArray(w)||w.some(d=>!Array.isArray(d)||d.length<6||d.length>7||d.some(v=>typeof v!=='string')||!d[0].trim())))throw Error('Invalid curriculum');
}
function rebuild(){
 let plan=state.plan||original;checkPlan(plan);
 days=[];
 phases.forEach((p,m)=>{p.days=plan[m].map((d,n)=>{let safe=d.map(esc);days.push({m,n,id:days.length,d:safe});return safe})});
 if(!days[state.day])state.day=0;
}
function jump(m){if(count(m))goto('daily',offset(m));else editWeek(m)}
function editWeek(m){week=m;editing=null;goto('editor')}
function editTask(i){week=days[i]?.m??week;editing=i;goto('editor')}
function options(m){return phases.map((p,i)=>'<option value="'+i+'" '+(i===m?'selected':'')+'>Week '+(i+1)+' · '+p.title+'</option>').join('')}
function editor(){
 let plan=state.plan||original;
 if(editing!==null){
 let d=editing<0?[]:plan[week][days[editing].n];
 return `<form class="card draft" onsubmit="commitTask(event)"><h2>${editing<0?'Add a study day':'Edit study day'}</h2><p>Each day contains two independently tracked sessions. Use the detailed notes field for examples, code or reading.</p><div class="grid"><label class="field">Week<select id="dest" onchange="positions()">${options(week)}</select></label><label class="field">Position<select id="pos">${places(week)}</select></label></div>${titles.map((t,i)=>`<label class="field">${t}${i===0?' *':''}<textarea id="field${i}" rows="${i===6?6:2}" ${i===0?'required':''}>${esc(d[i]||'')}</textarea></label>`).join('')}<button class="primary">Save task</button> <button type="button" class="outline" onclick="editWeek(week)">Cancel</button></form>`
 }
 return `<div class="card"><div class="row wrap"><h2>Plan your study days</h2><button class="primary" onclick="editTask(-1)">+ Add task</button></div><p>Use Edit to change either session, move to another week or choose an exact position. Changes stay in this browser and travel with your backup. Chapter text and quizzes stay tied to their original topics.</p><label class="field">Choose a week<select onchange="editWeek(+this.value)">${options(week)}</select></label>${days.filter(x=>x.m===week).map(x=>`<div class="listitem"><div class="label">DAY ${x.id+1} · ${+!!state.done[x.id+'a'] + +!!state.done[x.id+'p']}/2 sessions</div><h3>${x.d[0]}</h3><div class="row wrap tools"><button class="primary" onclick="editTask(${x.id})">Edit / move</button><button class="outline" ${x.n?'':'disabled'} onclick="shiftTask(${x.id},-1)">Move up</button><button class="outline" ${x.n+1<count(week)?'':'disabled'} onclick="shiftTask(${x.id},1)">Move down</button><button class="subtle" onclick="goto('daily',${x.id})">Study</button><button class="outline danger" onclick="removeTask(${x.id})">Delete</button></div></div>`).join('')||'<p>This week is empty. Add a study day to begin.</p>'}</div><div class="card section"><h3>Recently deleted</h3>${(state.bin||[]).map((b,i)=>`<div class="row listitem"><span>${esc(b.d[0])} · Week ${b.m+1}</span><button class="outline" onclick="restoreTask(${i})">Restore</button></div>`).join('')||'No deleted tasks.'}</div>`
}
function places(m){let same=editing>=0&&m===week,n=count(m)+(same?0:1);return Array.from({length:n},(_,i)=>`<option value="${i}" ${i===(same?days[editing].n:n-1)?'selected':''}>${i+1}</option>`).join('')}
function positions(){$('pos').innerHTML=places(+$('dest').value)}
function commitTask(e){e.preventDefault();let d=titles.map((_,i)=>$('field'+i).value.trim());if(!d[0])return $('field0').focus();change(editing,+$('dest').value,+$('pos').value,d)}
function shiftTask(i,n){change(i,week,days[i].n+n)}
function removeTask(i){if(confirm('Move this study day and its progress to Recently deleted?'))change(i,-1)}
function restoreTask(i){let b=state.bin[i];change(-1,b.m,b.n,b.d,i)}
function change(i,m,n,d,restore){
 let plan=state.plan||original,bin=[...(state.bin||[])];
 let rows=days.map(x=>({...x,d:plan[x.m][x.n],a:state.done[x.id+'a'],p:state.done[x.id+'p'],notes:state.notes[x.id],next:state.next[x.id],artifacts:state.artifacts[x.id]}));
 let current=rows[state.day],groups=phases.map((_,j)=>rows.filter(x=>x.m===j));
 let item=i<0?(restore===undefined?{}:bin.splice(restore,1)[0]):groups[rows[i].m].splice(rows[i].n,1)[0];
 if(m<0){bin.unshift(item);week=item.m}else{if(d)item.d=d;groups[m].splice(n,0,item);week=m}
 let next={...state,bin,plan:groups.map(g=>g.map(x=>x.d)),done:{},notes:{},next:{},artifacts:{},day:Math.max(0,groups.flat().indexOf(current))};
 groups.flat().forEach((x,j)=>{for(let s of ['a','p'])if(x[s])next.done[j+s]=true;for(let k of ['notes','next','artifacts'])if(x[k])next[k][j]=x[k]});
 try{localStorage.setItem(key,JSON.stringify(next))}catch{return alert('Storage full. Export a backup before continuing.')}
 state=next;rebuild();editWeek(week)
}
