/* Crawler Command Center 2.0 — additive RPG layer */
(function(){
  const defaults={xpEvents:[],log:[],bosses:[],trophies:[],unlocks:{},recaps:{}};
  db.rpg=Object.assign({},defaults,db.rpg||{});
  for(const k of Object.keys(defaults)) if(!db.rpg[k]) db.rpg[k]=defaults[k];
  const $id=id=>document.getElementById(id);
  const esc2=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rarityXP={common:10,uncommon:20,rare:40,epic:75,legendary:125,unique:200};
  const bossTierXP={'Neighborhood Boss':100,'Borough Boss':300,'City Boss':1000};
  const defs=[
    ['firstquest','The Bare Minimum','Complete your first daily quest.','common',()=>Object.values(db.daily).reduce((n,d)=>n+(d.todo||[]).filter(t=>t.done).length,0)>=1],
    ['habits10','A Pattern Emerges','Complete ten habits.','uncommon',()=>db.habits.reduce((n,h)=>n+(h.done||[]).length,0)>=10],
    ['firstbook','Lore Goblin','Finish your first book.','common',()=>db.books.some(b=>b.status==='Finished')],
    ['firstboss','Boss Problems','Defeat your first boss.','uncommon',()=>db.rpg.bosses.some(b=>b.defeatedAt)],
    ['level5','Not Completely Doomed','Reach level five.','rare',()=>level().level>=5],
    ['level10','The System Has Concerns','Reach level ten.','epic',()=>level().level>=10],
    ['boss5','Local Menace','Defeat five bosses.','legendary',()=>db.rpg.bosses.filter(b=>b.defeatedAt).length>=5],
    ['secret666','The Number Is Probably Fine','Accumulate 666 lifetime XP.','unique',()=>level().xp>=666,true]
  ];
  function level(){const xp=db.rpg.xpEvents.reduce((n,e)=>n+(+e.amount||0),0);return{xp,level:Math.floor(xp/250)+1,progress:xp%250}}
  function systemVoice(msg,type){
    const text=String(msg||'');
    const pools={
      achievement:[
        'ACHIEVEMENT UNLOCKED. The System would congratulate you, but it does not want to encourage this behavior.',
        'A shiny new badge. Try not to let it go to your head. The System has seen what happens.',
        'MILESTONE CONFIRMED. Somewhere, a tiny bureaucrat just stamped your paperwork.',
        'Well, look who is collecting accomplishments instead of collecting excuses.',
        'The achievement gallery has a new resident. Please keep your screaming to a tasteful level.',
        'RECOGNITION AWARDED. This is not affection. Do not make it weird.'
      ],
      bossWin:[
        'BOSS DOWN. Please enjoy your trophy. The System will be keeping the security footage.',
        "THREAT ELIMINATED. That went better than the System's insurance department expected.",
        'You survived a boss fight. Statistically inconvenient for your enemies.',
        'VICTORY REGISTERED. Try not to start believing your own hype.',
        'The boss has been handled. Cleanup on aisle YOU DID THAT.',
        'A formidable enemy defeated. The System is updating your file from “questionable” to “annoyingly capable.”'
      ],
      bossNew:[
        'NEW THREAT DETECTED. Stretch first. The System hates paperwork caused by preventable injuries.',
        'A boss has entered the chat. Your odds are now a matter of public entertainment.',
        'HOSTILE ENTITY REGISTERED. Confidence is good. A plan would be better.',
        'The next problem has a name and apparently a health bar. Lovely.',
        'Boss encounter unlocked. The System recommends preparation over dramatic speeches.',
        'Something large and inconvenient is now your problem. Congratulations.'
      ],
      questDone:[
        'OBJECTIVE COMPLETE. Look at that: a task, completed. The System is trying not to cry.',
        'Quest cleared. You may now enjoy the rare sensation of having actually finished something.',
        'TASK VERIFIED. The bar was low, yet you have cleared it with style.',
        'One less thing lurking on your to-do list. The System approves of this development.',
        'The objective has been completed. The System is contractually obligated to acknowledge your competence.',
        'Quest cleared. Please report to the nearest exit before another responsibility spawns.',
        'A task has left the queue. The System is calling this a rare administrative victory.',
        'Completion confirmed. Your reward is satisfaction and the terrifying possibility of free time.',
        'You have defeated the dreaded Task. Its loot drop was one less thing to worry about.',
        'The checklist has suffered a devastating defeat. Analysts are calling it unprecedented.',
        'That objective is finished. The System has updated your status to “occasionally reliable.”',
        'One less loose end. Somewhere, your future self just unclenched.',
        'QUEST COMPLETE. A tiny parade has been denied a permit, but the applause is real.',
        'You followed through. The System is trying to act normal about this development.',
        'The task is done. No dramatic speech necessary. The evidence speaks for itself.',
        'Another objective bites the dust. Your to-do list is learning fear.',
        'Success recorded. The System has reluctantly moved you out of the “needs supervision” column.',
        'You made the thing happen instead of merely thinking about making the thing happen. Remarkable.',
        'Objective eliminated. Please enjoy this brief window before reality assigns a sequel.',
        'QUEST COMPLETE. Please accept this imaginary fanfare and get on with your day.'
      ],
      questNew:[
        'NEW OBJECTIVE RECEIVED. Add it to the pile. What could possibly go wrong?',
        'Another quest. Your calendar just made a small, frightened noise.',
        'TASK REGISTERED. The System hopes you have learned from previous questionable decisions.',
        'A fresh objective appears. Try completing this one before adopting twelve more.',
        'New quest detected. The System has prepared absolutely no emotional support.',
        'Your mission list grows. Your free time sends its regards.'
      ],
      xp:[
        'EXPERIENCE ACQUIRED. Look at you, developing a measurable skill set.',
        'XP CREDITED. The numbers go up. Your enemies are presumably furious.',
        'Progress detected. The System has updated your official file from “potentially useful.”',
        'A little more experience for the pile. Keep this up and you may become difficult to manage.',
        'NUMERICAL IMPROVEMENT CONFIRMED. Try not to become insufferable.',
        'You earned that XP. The System checked the receipts.'
      ],
      general:[
        'ACTIVITY LOGGED. The System saw that. It sees most things. Unfortunately.',
        'Noted. The System has filed this under “things the crawler actually did.”',
        'Your actions have been recorded. No, you cannot expense the emotional damage.',
        'A development! The System will alert absolutely nobody important.',
        'Logged for posterity. And by posterity, we mean the next time you need proof.',
        'The System has witnessed your productivity. It is choosing to remain cautiously optimistic.'
      ]
    };
    let key='general';
    if(text.startsWith('Achievement unlocked:'))key='achievement';
    else if(type==='BOSS')key=text.startsWith('BOSS DOWN:')?'bossWin':'bossNew';
    else if(type==='QUEST')key=text.startsWith('Quest cleared:')?'questDone':'questNew';
    else if(type==='XP')key='xp';
    const choices=pools[key];
    const recent=(db.rpg.log||[]).slice(0,6).map(e=>e.broadcast).filter(Boolean);
    const fresh=choices.filter(line=>!recent.includes(line));
    const options=fresh.length?fresh:choices.filter(line=>line!==recent[0]);
    return options[Math.floor(Math.random()*options.length)]||choices[0];
  }
  function log(msg,type){db.rpg.log.unshift({id:crypto.randomUUID(),date:new Date().toISOString(),msg,type,broadcast:systemVoice(msg,type)});db.rpg.log=db.rpg.log.slice(0,300)}
  function award(id,amount,msg){if(db.rpg.xpEvents.some(e=>e.id===id))return;db.rpg.xpEvents.push({id,amount:Math.max(0,+amount||0),date:new Date().toISOString(),msg});log(msg+' · +'+amount+' XP','XP')}
  function check(){defs.forEach(a=>{if(!db.rpg.unlocks[a[0]]&&a[4]()){db.rpg.unlocks[a[0]]=new Date().toISOString();award('achievement:'+a[0],rarityXP[a[3]],'Achievement unlocked: '+a[1])}})}
  const oldBookStatus=window.setBookStatus,oldMarkCooked=window.markCooked;
  window.setBookStatus=function(i,v){const b=db.books[i];oldBookStatus(i,v);if(b&&v==='Finished'){b.finishedDate=b.finishedDate||today();award('book-finished:'+String(b.name).toLowerCase(),50,'Book finished: '+b.name);check();save();render()}};
  window.markCooked=function(i){const r=db.recipes[i];oldMarkCooked(i);if(r){award('recipe-first-cook:'+String(r.name).toLowerCase(),10,'First cook logged: '+r.name);check();save();render()}};
  const oldTaskDone=window.taskDone,oldToggleTask=window.toggleTask,oldHabitToggle=window.habitToggle;
  window.taskDone=function(id,v){const t=dRec().todo.find(x=>x.id===id);if(t){t.done=v;if(v)award('quest:'+id,10,'Daily quest completed: '+t.text)}save();check();render()};
  window.toggleTask=function(id,v){const t=db.daily[today()]?.todo?.find(x=>x.id===id);if(t){t.done=v;if(v)award('quest:'+id,10,'Daily quest completed: '+t.text)}save();check();render()};
  window.habitToggle=function(i,s){const h=db.habits[i];if(!h)return;h.done??=[];const had=h.done.includes(s);h.done=had?h.done.filter(x=>x!==s):[...h.done,s];if(!had){award('habit:'+i+':'+s,5,'Habit completed: '+h.name);if(db.habits.length&&db.habits.every(x=>(x.done||[]).includes(s)))award('allhabits:'+s,20,'All habits completed for the day')}save();check();render()};
  const style=document.createElement('style');style.textContent=`:root{--bg:#070a12;--p:#10182a;--line:#284b66;--gold:#eaff00;--muted:#91a9bb;--ink:#e8f7ff;--cyan:#00eaff;--green:#b7ff00;--red:#ff3d9a}body{background:radial-gradient(ellipse at top,#111b32 0%,var(--bg) 58%);color:var(--ink);font-family:system-ui,sans-serif}h1,h2,h3,.eyebrow{letter-spacing:.08em;text-transform:uppercase}.panel,.module,.card{border-color:#254b65;box-shadow:0 0 0 1px #00eaff12,0 0 16px #00eaff0c;background:linear-gradient(145deg,#111a2b,#0b101d)}.btn,.module{border-color:#00eaff66}.btn.gold{color:#f5ff00;border-color:#eaff0088;box-shadow:0 0 12px #eaff0020}.module i{color:#00eaff;text-shadow:0 0 10px #00eaff}.modulegrid{grid-template-columns:repeat(2,minmax(0,1fr))}.rpgbar{height:9px;background:#090d1b;border:1px solid var(--line);margin:8px 0}.rpgbar span{display:block;height:100%;background:linear-gradient(90deg,#ff2aa6,#00eaff,#f5ff00);box-shadow:0 0 10px #00eaff66}/* Daily performance indicators stay inside the original System AI transmission */
.system-ai-performance{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 11px}
.system-ai-score{display:flex;flex-direction:column;gap:4px;min-width:0;padding:10px 11px;border-radius:8px}
.system-ai-score.good{background:linear-gradient(145deg,#0d382d,#0b211f);border:1px solid #00f5a0;box-shadow:inset 0 0 18px #00f5a018,0 0 9px #00f5a018}
.system-ai-score.alert{background:linear-gradient(145deg,#421b2b,#241323);border:1px solid #ff477e;box-shadow:inset 0 0 18px #ff477e18,0 0 9px #ff477e18}
.system-ai-score b{font:700 9px Orbitron,system-ui,sans-serif;letter-spacing:.08em}
.system-ai-score.good b{color:#63ffc1}.system-ai-score.alert b{color:#ff8da8}
.system-ai-score strong{font:800 27px Orbitron,system-ui,sans-serif;line-height:1.15}
.system-ai-score.good strong{color:#8dffcb;text-shadow:0 0 12px #00f5a055}.system-ai-score.alert strong{color:#ff9ab0;text-shadow:0 0 12px #ff477e55}
.system-ai-score span{font:600 10px Rajdhani,system-ui,sans-serif;color:#f2f5fb;line-height:1.35}
.system-ai-score small{font:700 8px Orbitron,system-ui,sans-serif;letter-spacing:.04em;color:#b9c9d3;margin-top:3px}
@media(max-width:560px){.system-ai-performance{gap:6px}.system-ai-score{padding:8px}.system-ai-score b{font-size:8px}.system-ai-score strong{font-size:23px}.system-ai-score span{font-size:9px}.system-ai-score small{font-size:7px}}
/* System Core: distinct holographic broadcast console */
.system-announcer{position:relative;isolation:isolate;overflow:hidden;display:grid;grid-template-columns:112px minmax(0,1fr);gap:18px;align-items:stretch;padding:0!important;margin:0 0 20px!important;border:1px solid #385a83!important;border-radius:3px!important;background:linear-gradient(115deg,#080d1d 0%,#10172d 58%,#160d29 100%)!important;box-shadow:0 12px 32px #0009,inset 0 0 35px #00eaff0c!important}
.system-announcer:before{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(115deg,transparent 0 36%,#00eaff0b 36.2%,transparent 36.8%),repeating-linear-gradient(0deg,transparent 0 21px,#00eaff09 22px,transparent 23px)}
.system-announcer:after{content:"SYSTEM NETWORK // NODE 01";position:absolute;right:12px;bottom:7px;color:#6e83a1;font:8px Orbitron,sans-serif;letter-spacing:.18em;opacity:.65;pointer-events:none}
.system-core-visual{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;min-height:174px;overflow:hidden;background:radial-gradient(circle at 50% 43%,#00eaff2b 0%,#ff2aa61a 38%,transparent 70%),linear-gradient(180deg,#111d38,#0a1020);border-right:1px solid #00eaff66}
.system-core-visual:before,.system-core-visual:after{content:"";position:absolute;width:82px;height:82px;border:1px solid #00eaff88;border-radius:50%;box-shadow:0 0 18px #00eaff33,inset 0 0 18px #00eaff22}
.system-core-visual:before{width:96px;height:96px;border-style:dashed;animation:coreOrbit 18s linear infinite}
.system-core-visual:after{width:70px;height:70px;border-color:#ff2aa6aa;border-left-color:transparent;border-right-color:transparent;animation:coreOrbit 9s linear infinite reverse}
.system-core-glyph{position:relative;z-index:1;display:grid;place-items:center;width:58px;height:58px;color:#f5ff00;font:36px Orbitron,sans-serif;text-shadow:0 0 10px #f5ff00,0 0 25px #00eaff;background:radial-gradient(circle,#00eaff22,#090d1c 72%);border:1px solid #f5ff00aa;clip-path:polygon(50% 0,91% 22%,91% 78%,50% 100%,9% 78%,9% 22%)}
.system-core-label{position:relative;z-index:1;color:#00eaff;font:700 8px Orbitron,sans-serif;letter-spacing:.2em;text-align:center}
.system-core-state{position:relative;z-index:1;color:#ff6ac5;font:700 8px Orbitron,sans-serif;letter-spacing:.16em}
.system-announcer-content{min-width:0;padding:17px 17px 24px 0}
.system-announcer-head{display:flex;align-items:center;gap:9px;margin:0 0 13px;padding:0 0 10px;border-bottom:1px solid #385a83;color:#ff62bf;font:800 11px Orbitron,sans-serif;letter-spacing:.17em}
.system-announcer-head b{font:800 12px Orbitron,sans-serif}
.system-announcer-head small{margin-left:auto;color:#00efff;font:700 8px Orbitron,sans-serif;letter-spacing:.14em;text-align:right}
.system-pulse{width:7px;height:7px;flex:0 0 7px;border-radius:50%;background:#ff2aa6;box-shadow:0 0 0 4px #ff2aa622,0 0 14px #ff2aa6;animation:systemBeacon 1.7s ease-in-out infinite}
.system-announcer-message{position:relative;margin:0 0 12px;padding:16px 18px 17px 20px;border:1px solid #00eaff88!important;border-left:5px solid #f5ff00!important;border-radius:8px;background:linear-gradient(110deg,#123b58 0%,#18264a 55%,#35143d 100%)!important;color:#ffffff!important;font:800 21px/1.5 Rajdhani,sans-serif!important;letter-spacing:.025em;text-shadow:0 0 10px #00eaff88,0 2px 3px #000!important;box-shadow:inset 0 0 24px #00eaff20,0 0 14px #00eaff22}
.system-announcer>.rpgmuted{display:block;margin:0 0 11px;color:#d8eaff!important;font:600 12px/1.5 Rajdhani,sans-serif!important}
.system-feed{display:grid;gap:7px;margin-top:11px;padding-top:11px;border-top:1px solid #00eaff77}
.system-feed-row{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:start;padding:10px 12px;background:linear-gradient(100deg,#142b48,#211b3b)!important;border:1px solid #3c7295!important;border-left:4px solid #00eaff!important;border-radius:5px;color:#ffffff!important;font:700 15px/1.45 Rajdhani,sans-serif!important;text-shadow:0 1px 3px #000}
.system-feed-row:nth-child(even){border-left-color:#ff58c7!important;background:linear-gradient(100deg,#30203f,#1b2544)!important}
.system-feed-row small{white-space:nowrap;color:#78f6ff!important;font:800 10px Orbitron,sans-serif!important;text-shadow:0 0 8px #00eaff88}
@keyframes coreOrbit{to{transform:rotate(360deg)}}@keyframes systemBeacon{0%,100%{box-shadow:0 0 0 3px #ff2aa622,0 0 10px 2px #ff2aa6}50%{box-shadow:0 0 0 7px #ff2aa611,0 0 20px 6px #ff2aa6}}
@media(max-width:560px){.system-announcer-message{font-size:18px!important;padding:13px!important}.system-feed-row{font-size:13px!important;grid-template-columns:1fr!important}.system-feed-row small{font-size:9px!important}.system-announcer{grid-template-columns:82px minmax(0,1fr);gap:12px}.system-core-visual{min-height:100%;gap:9px}.system-core-visual:before{width:70px;height:70px}.system-core-visual:after{width:54px;height:54px}.system-core-glyph{width:43px;height:43px;font-size:27px}.system-announcer-content{padding:13px 10px 24px 0}.system-announcer-head{font-size:9px;letter-spacing:.1em}.system-announcer-head b{font-size:10px}.system-announcer-head small{font-size:7px;letter-spacing:.08em}.system-announcer-message{font-size:16px;padding:10px 10px 11px 12px}.system-feed-row{font-size:10px;gap:6px}.system-announcer:after{font-size:7px;right:7px}}
@media(prefers-reduced-motion:reduce){.system-pulse,.system-core-visual:before,.system-core-visual:after{animation:none}}.rpgitem{border:1px solid var(--line);padding:12px;margin:8px 0;background:#101326}.rpgmuted{color:var(--muted);font:11px system-ui}input,select,textarea{accent-color:#00eaff}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid #eaff00;outline-offset:2px}`;document.head.append(style);
  const newPages=[['dungeon','⚔','Boss Battles'],['achievements','✧','Achievements & Trophies'],['systemLog','⌁','System Log'],['recaps','▣','Season Recap']];
  const nav=document.querySelector('.modulegrid');
  const oldHome=window.home;
  window.home=function(){const l=level();const original=oldHome();const cards='<section class="panel s12"><h3>CRAWLER PROGRESSION</h3><div class="row between"><b>LEVEL '+l.level+'</b><b>'+l.xp.toLocaleString()+' LIFETIME XP</b></div><div class="rpgbar"><span style="width:'+(l.progress/250*100)+'%"></span></div><small class="rpgmuted">'+l.progress+' / 250 XP to next level · Lifetime XP never resets</small></section>';return cards+original+'<div class="modulegrid">'+newPages.map(p=>'<button class="module" data-id="'+p[0]+'" style="'+(db.art[p[0]]?'background-image:url(\''+db.art[p[0]]+'\')':'')+'" onclick="go(\''+p[0]+'\')">'+tileIcon(p[0],p[1])+'<b>'+p[2]+'</b><small>OPEN MODULE</small></button>').join('')+'</div>'};
  const oldRender=window.render;
  window.render=function(){if(newPages.some(p=>p[0]===page)){document.getElementById('view').innerHTML='<div class="row" style="margin:8px 0 14px"><button class="btn" onclick="go(\'home\')">← DASHBOARD</button></div>'+({dungeon,achievements,systemLog,recaps}[page])();bind();return}oldRender();if(page!=='home'){$id('view').insertAdjacentHTML('afterbegin','<div class="row" style="margin:8px 0 14px"><button class="btn" onclick="go(\'home\')">← DASHBOARD</button></div>')}};
  window.go=function(p){page=p;document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.p===p));const item=pages.find(x=>x[0]===p)||newPages.find(x=>x[0]===p);$id('title').textContent=p==='home'?'CRAWLER, YOUR RUN CONTINUES':item?.[2]||p.toUpperCase();render()};
  function progress(){const l=level();return '<section class="panel s12"><h3>LEVEL '+l.level+' · '+l.xp+' LIFETIME XP</h3><div class="rpgbar"><span style="width:'+l.progress/250*100+'%"></span></div><small class="rpgmuted">'+l.progress+' / 250 XP to next level</small></section>'}
  function dungeon(){const tiers=['Neighborhood Boss','Borough Boss','City Boss'];return '<div class="grid">'+panel('REGISTER A BOSS','<form id="rpgBossForm"><label>Boss name</label><input name="name" required><label>Classification</label><select name="tier">'+tiers.map(x=>'<option>'+x+'</option>').join('')+'</select><label>Difficulty (1–10)</label><input name="difficulty" type="number" min="1" max="10" value="5"><label>Objectives — one per line</label><textarea name="objectives"></textarea><button class="btn gold">Register boss</button></form>','s6')+panel('BOSS ENCOUNTERS',db.rpg.bosses.map(b=>bossCard(b)).join('')||'<p class="rpgmuted">No bosses registered yet.</p>','s6')+'</div>'}
  function unlocked(b){return true}
  function bossCard(b){const total=(b.objectives||[]).length,done=(b.objectives||[]).filter(x=>x.done).length,pct=total?done/total*100:0;return '<div class="rpgitem"><div class="row between"><b>'+esc2(b.name)+'</b><span class="tag">'+esc2(b.tier)+'</span></div><p class="rpgmuted">Difficulty '+b.difficulty+'/10 · Fixed reward '+(bossTierXP[b.tier]??0)+' XP · '+(b.defeatedAt?'DEFEATED':unlocked(b)?'UNLOCKED':'LOCKED')+'</p><div class="rpgbar"><span style="width:'+pct+'%"></span></div><small>'+done+'/'+total+' objectives</small>'+(unlocked(b)&&!b.defeatedAt?(b.objectives||[]).map((o,i)=>'<label><input style="width:auto" type="checkbox" '+(o.done?'checked':'')+' onchange="rpgObjective(\''+b.id+'\','+i+',this.checked)"> '+esc2(o.text)+'</label>').join(''):'')+(!b.defeatedAt&&unlocked(b)&&done===total?'<button class="btn gold" onclick="rpgDefeat(\''+b.id+'\')">Confirm boss defeat</button>':'')+'</div>'}
  window.rpgObjective=function(id,i,v){const b=db.rpg.bosses.find(x=>x.id===id),o=b?.objectives?.[i];if(!o)return;o.done=v;if(v)award('boss-objective:'+id+':'+i,10,'Boss objective completed: '+o.text);save();check();render()};
  window.rpgDefeat=function(id){const b=db.rpg.bosses.find(x=>x.id===id);if(!b||b.defeatedAt||!unlocked(b)||(b.objectives||[]).some(o=>!o.done))return;b.defeatedAt=today();const reward=bossTierXP[b.tier]??0;award('boss:'+id,reward,'Boss defeated: '+b.name);db.rpg.trophies.push({id:crypto.randomUUID(),bossId:id,name:b.name,tier:b.tier,date:today(),reward});log('BOSS DOWN: '+b.name+'. The System is pretending this was expected.','BOSS');save();check();render()};
  function trophies(){return progress()+panel('TROPHY ROOM',db.rpg.trophies.map(t=>'<div class="rpgitem"><b style="color:var(--gold)">♜ '+esc2(t.name)+'</b><p class="rpgmuted">'+esc2(t.tier)+' · Defeated '+t.date+' · '+t.reward+' XP</p></div>').join('')||'<p class="rpgmuted">No trophies yet.</p>','s12')}
  function achievements(){return progress()+panel('ACHIEVEMENT GALLERY',defs.map(a=>{const yes=!!db.rpg.unlocks[a[0]];return '<div class="rpgitem" style="opacity:'+(yes?1:.55)+'"><b>'+ (yes||!a[5]?a[1]:'???')+'</b><p class="rpgmuted">'+(yes||!a[5]?a[2]:'Secret achievement')+'</p><span class="tag">'+a[3].toUpperCase()+'</span> · '+(yes?'UNLOCKED':'LOCKED')+'</div>'}).join(''),'s6')+panel('TROPHY COLLECTION · BOSSES DEFEATED',db.rpg.trophies.map(t=>'<div class="rpgitem"><b style="color:var(--gold)">♜ '+esc2(t.name)+'</b><p class="rpgmuted">'+esc2(t.tier)+' · Defeated '+t.date+' · '+t.reward+' XP</p></div>').join('')||'<p class="rpgmuted">No trophies earned yet. Defeat a boss to add one here.</p>','s6')}
  function systemLog(){return panel('SYSTEM LOG',db.rpg.log.map(x=>'<div class="rpgitem"><small class="rpgmuted">'+esc2(x.type)+' · '+new Date(x.date).toLocaleString()+'</small><p>'+esc2(x.msg)+'</p></div>').join('')||'No system notifications yet.','s12')}
  function recapMonthStats(m){
    const inMonth=d=>String(d||'').slice(0,7)===m;
    const ev=db.rpg.xpEvents.filter(e=>inMonth(e.date));
    const days=Object.entries(db.daily||{}).filter(([d])=>inMonth(d));
    const quests=Math.max(days.reduce((n,[,d])=>n+(d.todo||[]).filter(t=>t.done).length,0),ev.filter(e=>String(e.msg||'').startsWith('Daily quest completed:')).length);
    const habitCompletions=Math.max((db.habits||[]).reduce((n,h)=>n+(h.done||[]).filter(inMonth).length,0),ev.filter(e=>String(e.id||'').startsWith('habit:')).length);
    const bossRows=(db.rpg.trophies||[]).filter(t=>inMonth(t.date));
    const defeated=(db.rpg.bosses||[]).filter(b=>inMonth(b.defeatedAt));
    const bossNames=[...new Set([...bossRows.map(t=>t.name),...defeated.map(b=>b.name)].filter(Boolean))];
    const unlockRows=Object.entries(db.rpg.unlocks||{}).filter(([,d])=>inMonth(d));
    const achievementNames=unlockRows.map(([id])=>defs.find(a=>a[0]===id)?.[1]||id);
    const wellness=(db.wellness||[]).filter(x=>inMonth(x.date));
    const readingPages=(db.books||[]).reduce((n,b)=>n+(b.readingLog||[]).filter(x=>inMonth(x.date)).reduce((a,x)=>a+(+x.count||0),0),0);
    const finishedBooks=[...new Set([...(db.books||[]).filter(b=>b.finishedDate&&inMonth(b.finishedDate)).map(b=>b.name),...ev.filter(e=>String(e.msg||'').startsWith('Book finished:')).map(e=>String(e.msg).slice('Book finished:'.length).trim())].filter(Boolean))];
    return {xp:ev.reduce((n,e)=>n+(+e.amount||0),0),quests,habitCompletions,bosses:Math.max(bossRows.length,defeated.length),bossNames,achievements:achievementNames,wellnessEntries:wellness.length,dailyLogs:days.length,readingPages,finishedBooks,highlights:ev.filter(e=>!String(e.msg||'').startsWith('Daily quest completed:')&&!String(e.id||'').startsWith('habit:')).slice(-5).map(e=>e.msg).filter(Boolean),achievementsCount:achievementNames.length};
  }
  function recapMonthKeys(){
    const keys=new Set();
    const add=d=>{const k=String(d||'').slice(0,7);if(/^\d{4}-\d{2}$/.test(k))keys.add(k)};
    Object.keys(db.daily||{}).forEach(add);(db.rpg.xpEvents||[]).forEach(e=>add(e.date));(db.rpg.trophies||[]).forEach(t=>add(t.date));
    (db.rpg.bosses||[]).forEach(b=>add(b.defeatedAt));Object.values(db.rpg.unlocks||{}).forEach(add);
    (db.wellness||[]).forEach(x=>add(x.date));(db.habits||[]).forEach(h=>(h.done||[]).forEach(add));
    (db.books||[]).forEach(b=>(b.readingLog||[]).forEach(x=>add(x.date)));return [...keys].sort();
  }
  function recapSnapshot(m){return db.rpg.recaps[m]||null}
  function previousRecapMonth(m){const d=new Date(m+'-01T12:00:00');d.setMonth(d.getMonth()-1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')}
  function recapDelta(now,before,key){const a=+(now?.[key]||0),b=+(before?.[key]||0),diff=a-b;return (diff>0?'+':'')+diff}
  function recaps(){
    const m=pageMonth||today().slice(0,7),saved=recapSnapshot(m),stats=saved||recapMonthStats(m),prevKey=previousRecapMonth(m),prev=recapSnapshot(prevKey)||recapMonthStats(prevKey),archived=!!saved;stats.achievementsCount=stats.achievementsCount??(stats.achievements||[]).length;
    const metric=(label,key)=>'<div class="stat"><span>'+label+'</span><b>'+((stats[key]??0).toLocaleString())+'</b></div>';
    const compare=(label,key)=>'<div class="stat"><span>'+label+'</span><b>'+recapDelta(stats,prev,key)+'</b></div>';
    const highlights=(stats.highlights||[]).filter(x=>!String(x||'').startsWith('Daily quest completed:')&&!/^Habit completed:/i.test(String(x||''))).map(esc2).join('<br>')||'No highlights recorded for this month.';
    const bossNames=(stats.bossNames||[]).map(esc2).join(', ')||'No boss victories recorded.';
    const achievements=(stats.achievements||[]).map(esc2).join(', ')||'No achievements unlocked.';
    const finished=(stats.finishedBooks||[]).map(esc2).join(', ')||'No books marked finished this month.';
    const manual=saved?'':('<label>Personal highlight / season notes</label><textarea id="rpgHighlight" rows="4" placeholder="What mattered this month? What are you proud of? What do you want to remember?"></textarea>');
    const archiveButton=archived?'<p class="rpgmuted">This report is archived and locked. Its snapshot will not change when you edit your daily records.</p>':'<button class="btn gold" onclick="archiveRpgMonth(\''+m+'\')">Lock this month’s snapshot</button>';
    return '<div class="grid">'+panel('SEASON REPORT · '+m,'<div class="row between"><label>Report month</label><span class="tag">'+(archived?'ARCHIVED · LOCKED':'LIVE PREVIEW')+'</span></div><input type="month" value="'+m+'" onchange="setRpgMonth(this.value)">'+metric('TOTAL XP EARNED','xp')+metric('DAILY QUESTS COMPLETED','quests')+metric('HABIT COMPLETIONS','habitCompletions')+metric('BOSSES DEFEATED','bosses')+metric('ACHIEVEMENTS UNLOCKED','achievementsCount')+metric('DAILY RECORDS SAVED','dailyLogs')+metric('READING PAGES LOGGED','readingPages')+metric('WELLNESS CHECK-INS','wellnessEntries')+'<h4>SEASON HIGHLIGHTS</h4><p>'+highlights+'</p><h4>BOSS VICTORIES</h4><p>'+bossNames+'</p><h4>ACHIEVEMENTS</h4><p>'+achievements+'</p><h4>BOOKS FINISHED</h4><p>'+finished+'</p>'+manual+archiveButton,'s6')+panel('MONTH-OVER-MONTH CHANGE · '+prevKey,'<p class="rpgmuted">Compared with the previous calendar month. Positive and negative values show the change in totals.</p>'+compare('XP','xp')+compare('QUESTS','quests')+compare('HABIT COMPLETIONS','habitCompletions')+compare('BOSSES','bosses')+compare('ACHIEVEMENTS','achievementsCount')+compare('READING PAGES','readingPages'),'s6')+panel('ARCHIVED SEASONS',Object.entries(db.rpg.recaps).sort((a,b)=>b[0].localeCompare(a[0])).map(([k,v])=>'<div class="rpgitem"><b>'+esc2(k)+'</b> · '+(v.xp||0)+' XP · '+(v.quests||0)+' quests · '+(v.habitCompletions||0)+' habit completions · '+(v.bosses||0)+' bosses · '+((v.achievements||[]).length)+' achievements'+(v.dailyLogs!==undefined?' · '+v.dailyLogs+' daily logs':'')+'<p class="rpgmuted">'+(v.archivedAt?'Locked '+new Date(v.archivedAt).toLocaleDateString():'Legacy snapshot')+'</p><button class="btn" type="button" data-month="'+esc2(k)+'" onclick="setRpgMonth(this.dataset.month)">OPEN REPORT</button></div>').join('')||'<p class="rpgmuted">No season snapshots yet.</p>','s12')+'</div>';
  }
  let pageMonth=today().slice(0,7);window.setRpgMonth=function(m){if(!/^\d{4}-\d{2}$/.test(m))return;pageMonth=m;render()};
  window.archiveRpgMonth=function(m){
    if(!/^\d{4}-\d{2}$/.test(m)||db.rpg.recaps[m])return;
    const s=recapMonthStats(m),highlight=($id('rpgHighlight')?.value||'').trim();
    const achievementsCount=s.achievements.length;
    db.rpg.recaps[m]={version:2,month:m,...s,achievementsCount,highlights:[highlight,...s.highlights].filter(Boolean),archivedAt:new Date().toISOString()};
    save();render();
  };
  function autoArchiveClosedSeasons(){
    const current=today().slice(0,7);let changed=false;
    recapMonthKeys().filter(m=>m<current&&!db.rpg.recaps[m]).forEach(m=>{const s=recapMonthStats(m);db.rpg.recaps[m]={version:2,month:m,...s,achievementsCount:s.achievements.length,highlights:s.highlights.slice(),archivedAt:new Date().toISOString(),automatic:true};changed=true});
    if(changed)save();
  }
  autoArchiveClosedSeasons();
  const oldBind=window.bind;
  window.bind=function(){oldBind();const f=$id('rpgBossForm');if(f)f.onsubmit=e=>{e.preventDefault();const q=e.target,o=Object.fromEntries(new FormData(q));db.rpg.bosses.push({id:crypto.randomUUID(),name:o.name.trim(),tier:o.tier,difficulty:Math.max(1,Math.min(10,+o.difficulty||5)),objectives:o.objectives.split('\n').map(x=>x.trim()).filter(Boolean).map(text=>({text,done:false}))});log('New threat registered: '+o.name+'. Please remain calm.','BOSS');save();render()}};
  pages.push(...newPages);
  const navEl=$id('nav');if(navEl)navEl.style.display='none';
  const originalPetDetail=window.petDetail;
  window.petDetail=function(i){const p=db.dogs[i];if(!p)return;const view=$id('view');view.innerHTML='<div class="row" style="margin:8px 0"><button class="btn" onclick="go(\'dogs\')">← BACK TO PETS</button></div><div class="grid">'+panel('EDIT PET PROFILE','<form id="petEdit"><label>Name</label><input name="name" value="'+esc2(p.name)+'"><label>Breed</label><input name="breed" value="'+esc2(p.breed||'')+'"><label>Birthday / age</label><input name="age" value="'+esc2(p.age||'')+'"><label>Weight</label><input name="weight" value="'+esc2(p.weight||'')+'"><label>Medications</label><input name="medications" value="'+esc2(p.medications||'')+'"><label>Allergies</label><input name="allergies" value="'+esc2(p.allergies||'')+'"><label>Notes</label><textarea name="notes">'+esc2(p.notes||'')+'</textarea><button class="btn gold">Save profile</button></form>','s6')+panel('SYMPTOM HISTORY', (p.symptoms||[]).map((x,j)=>'<div class="rpgitem"><form id="petSym'+j+'"><label>Symptom</label><input name="symptom" value="'+esc2(x.symptom)+'"><label>Date</label><input name="date" type="date" value="'+esc2(x.date)+'"><label>Severity</label><input name="severity" value="'+esc2(x.severity)+'"><label>Type</label><input name="kind" value="'+esc2(x.kind)+'"><label>Duration</label><input name="duration" value="'+esc2(x.duration)+'"><label>Notes</label><textarea name="notes">'+esc2(x.notes)+'</textarea><button class="btn gold" type="button" onclick="savePetSymptom('+i+','+j+')">Save entry</button><button class="btn danger" type="button" onclick="deletePetSymptom('+i+','+j+')">Delete entry</button></form></div>').join('')||'No symptom history yet.','s6')+'</div><div class="panel s12"><h3>LOG A SYMPTOM</h3><form id="newPetSym"><label>Symptom</label><input name="symptom" required><label>Date</label><input name="date" type="date" value="'+today()+'"><label>Severity</label><select name="severity"><option>Mild</option><option>Moderate</option><option>Severe</option><option>Emergency</option></select><label>Type</label><select name="kind"><option>New symptom</option><option>Recurring issue</option><option>Resolved</option><option>Other observation</option></select><label>Duration</label><input name="duration"><label>Notes</label><textarea name="notes"></textarea><button class="btn gold">Save symptom</button></form></div>';
    $id('petEdit').onsubmit=e=>{e.preventDefault();Object.assign(p,Object.fromEntries(new FormData(e.target)));save();petDetail(i)};
    $id('newPetSym').onsubmit=e=>{e.preventDefault();p.symptoms??=[];p.symptoms.push(Object.fromEntries(new FormData(e.target)));save();petDetail(i)};
  };
  window.savePetSymptom=function(i,j){const f=$id('petSym'+j);Object.assign(db.dogs[i].symptoms[j],Object.fromEntries(new FormData(f)));save();petDetail(i)};
  window.deletePetSymptom=function(i,j){if(confirm('Delete this symptom entry?')){db.dogs[i].symptoms.splice(j,1);save();petDetail(i)}};
  const oldStatsPage=window.stats;window.stats=function(){const base=oldStatsPage();const l=level(),bars='<div class="grid">'+[['LIFETIME XP',Math.min(100,l.xp%250/250*100),l.xp+' XP · '+(250-l.progress)+' to next level'],['LEVEL PROGRESS',l.progress/250*100,'LEVEL '+l.level+' · '+l.progress+'/250 XP'],['HABIT COMPLETION',db.habits.length?Math.min(100,db.habits.reduce((n,h)=>n+(h.done||[]).filter(d=>d.startsWith(today().slice(0,7))).length,0)/(db.habits.length*30)*100):0,'This month · estimated against 30 days']].map(x=>panel(x[0],'<div class="rpgbar"><span style="width:'+x[1]+'%"></span></div><small class="rpgmuted">'+x[2]+'</small>','s4')).join('')+'</div>';return bars+base};
  const dailyHTML=window.daily;
  window.daily=function(){let out=dailyHTML();out=out.replace(/<button class="btn" onclick="setD\('sleep',[0-9]+\)">([0-9]+)h<\/button>/g,(m,n)=>'<button class="btn '+(String(window.dailySelectedSleep)===n?'primary':'')+'" onclick="setD(\'sleep\','+n+')">'+n+'h</button>');out=out.replace(/<label>Other drinks<\/label><input[^>]*name="otherDrinks"[^>]*>/,'');out=out.replace(/<label>Gold gained<\/label><input[^>]*name="moneyIn"[^>]*>/,m=>'<label>Gold gained ($)<\/label>'+m.replace('type="text"','type="number" step="0.01" min="0"'));out=out.replace(/<label>Gold spent<\/label><input[^>]*name="moneyOut"[^>]*>/,m=>'<label>Gold spent ($)<\/label>'+m.replace('type="text"','type="number" step="0.01" min="0"'));return out};
  Object.defineProperty(window,'dailySelectedSleep',{get:()=>String((db.daily[$id('dailyDate')?.value||today()]||{}).sleep||'')});
  check();
  /* The original app's renderer closes over global function bindings. Keep those bindings in sync with the RPG overrides. */
  home=window.home;render=window.render;bind=window.bind;petDetail=window.petDetail;stats=window.stats;daily=window.daily;
  render();

  /* Play-test usability fixes: structured quests, compact editing, stable daily date. */
  db.rpg.quests??=[];
  /* All quests are daily: normalize older Weekly/One-time entries without deleting their history. */
  db.rpg.quests.forEach(q=>{q.type='Daily';q.donePeriods??=[];});
  const dayKey=()=>today();
  function weekKey(date=dayKey()){
    const d=new Date(date+'T12:00:00');const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);
    return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  }
  /* Daily quests are one-time items, not recurring reminders. */
  db.rpg.quests.forEach(q=>{q.completed=!!(q.completed||q.completedAt||(q.donePeriods||[]).length);q.createdAt??=today()});
  function questActive(q){return !q.completed}
  function questMarkup(q){
    const done=!questActive(q);
    return '<div class="rpgitem quest-row"><div class="row between"><b>'+esc2(q.name)+'</b><span class="tag">'+esc2(q.type)+'</span></div><div class="row between"><small class="rpgmuted">'+(done?'COMPLETED':'ACTIVE QUEST')+'</small><div class="row"><button class="btn '+(done?'':'gold')+'" '+(done?'disabled':'onclick="rpgQuestComplete(\''+q.id+'\')"')+'>'+(done?'✓ Complete':'Complete quest')+'</button><button class="btn danger" type="button" onclick="rpgQuestDelete(\''+q.id+'\')">Delete</button></div></div></div>';
  }
  window.rpgQuestDelete=function(id){
    const q=db.rpg.quests.find(x=>x.id===id);if(!q)return;
    if(!confirm('Delete quest "'+q.name+'"? This cannot be undone.'))return;
    db.rpg.quests=db.rpg.quests.filter(x=>x.id!==id);save();render();
  };
  window.rpgQuestComplete=function(id){
    const q=db.rpg.quests.find(x=>x.id===id);if(!q||!questActive(q))return;
    q.completed=true;q.completedAt=today();
    award('structured-quest:'+id,10,'Quest completed: '+q.name);
    log('Quest cleared: '+q.name+'. The System is legally required to act impressed.','QUEST');
    save();check();render();
  };
  function questPanel(){
    const active=db.rpg.quests.filter(questActive);
    const done=db.rpg.quests.filter(q=>!questActive(q));
    const activeList=active.length?active.map(questMarkup).join(''):'<p class="rpgmuted">No active quests. Suspiciously peaceful.</p>';
    const completedList=done.length?'<details class="rpgitem"><summary>Completed quests ('+done.length+')</summary>'+done.map(questMarkup).join('')+'</details>':'';
    const addForm='<form id="structuredQuestForm" class="rpgitem"><h3>ADD ANOTHER QUEST</h3><label>Quest name</label><input name="name" required maxlength="100" placeholder="What needs doing?"><input type="hidden" name="type" value="Daily"><small class="rpgmuted">One-time daily to-do. Once completed, it stays completed.</small><button class="btn gold" type="submit">＋ Add quest</button><small class="rpgmuted">Add as many as you need. The form stays here after each one.</small></form>';
    return panel('QUEST BOARD',activeList+completedList+addForm,'s12');
  }
  // MISSED-LOGGING SASS ENGINE: react to gaps in daily records, once per day.
  const missedDayMessages={
    1:["A whole day without logging. The System assumes you were either busy or briefly feral.","Yesterday's record is conspicuously empty. Did you forget the planner exists?","One day of silence. Your productivity has entered witness protection.","The System has reviewed yesterday and found... absolutely fuck-all documentation.","Yesterday's objectives appear to have been handled by a ghost. A lazy ghost.","Your Daily Page was emptier than a crawler's moral compass. Let's not make this a tradition."],
    2:["Two days without a log. We are now calling this a disappearing act. No applause.","Your planner has been abandoned long enough to develop dust. Digital dust. Still embarrassing.","Two consecutive days of mystery. The System is considering filing a missing-person report for your routine.","Apparently, logging is a seasonal activity. The System would like to discuss this questionable climate.","Two days off the record. You are making chaos look like a scheduled appointment."],
    3:["Three days. At this point, the planner is a decorative object with delusions of usefulness.","The System has detected a three-day void. Impressive. Not in a good way.","Your routine has gone off-grid. The System is not sending a search party. It has paperwork.","Three days of radio silence. Your goals are currently being held hostage by procrastination."],
    4:["Four days missing. The System has stopped asking nicely. It never liked asking nicely.","Your logs have been missing long enough to qualify as a subplot.","Four days of untracked chaos. Bold strategy. Terrible documentation.","The System would roast your consistency, but there is apparently no consistency to roast."],
    5:["Five days. The planner is beginning to wonder whether it was adopted or abandoned.","A five-day logging drought. Somewhere, a habit tracker is crying in binary.","Your routine has become a cryptid. Sightings are rare and unreliable."],
    6:["Six days. We have officially entered the 'what planner?' phase of the dungeon.","The System has detected a week-adjacent void. Your excuses remain unverified.","Six days missing from the records. The System recommends an intervention. The intervention is: open the damn planner."],
    7:["A full week of silence. Your planner has filed for emotional damages.","Seven days unlogged. The System is now charging your routine rent for living in its head.","One entire week. You could have logged 'survived' and yet here we are.","The System has upgraded your status to: MYSTERIOUSLY OFFLINE. Please rejoin civilization."]
  };
  const missedReturnMessages=["Oh, look. The crawler has returned to the documentation mines. Try to keep this streak alive for more than one scene.","Welcome back. The System was not worried. It was annoyed by the lack of data.","Logging resumed. The System will pretend this was part of a strategic pause.","A new entry! Alert the historians. The gap has been closed, at least partially.","You're back in the records. The System has lowered its expectations and is pleasantly surprised.","Well, look who's making entries again. Let's see if this lasts."];
  function hasDailyRecord(key){const x=db.daily?.[key];return !!(x&&Object.keys(x).length>0)}
  function missedGap(){let n=0,d=new Date();d.setDate(d.getDate()-1);for(let j=0;j<7;j++){const k=dateKey(d);if(hasDailyRecord(k))break;n++;d.setDate(d.getDate()-1)}return n}
  function maybeBroadcastMissedLogging(){
    db.rpg.lastMissedBroadcastDate??='';db.rpg.lastReturnBroadcastDate??='';
    const gap=missedGap(),currentLogged=hasDailyRecord(today());
    if(!currentLogged&&gap>0&&db.rpg.lastMissedBroadcastDate!==today()){
      const tier=Math.min(7,Math.max(1,gap)),pool=missedDayMessages[tier]||missedDayMessages[1];
      const message=pool[Math.floor(Math.random()*pool.length)];
      log('MISSED LOGGING · '+gap+' day'+(gap===1?'':'s')+' without a daily record. '+message,'MISSED LOG');
      db.rpg.lastMissedBroadcastDate=today();save();
    }else if(currentLogged&&db.rpg.lastMissedBroadcastDate&&db.rpg.lastReturnBroadcastDate!==today()){
      const message=missedReturnMessages[Math.floor(Math.random()*missedReturnMessages.length)];
      log('CRAWLER RETURNED · Daily logging resumed. '+message,'RETURN');
      db.rpg.lastReturnBroadcastDate=today();save();
    }
  }
  function systemAnnouncerPanel(){
    const events=db.rpg.log.slice(0,3);
    const latest=events[0];
    const fallback='THE SYSTEM IS WATCHING. Complete a quest, build a streak, defeat a boss, or unlock an achievement. It will have something to say about it.';
    const latestText=latest?(latest.broadcast||systemVoice(latest.msg,latest.type)) : fallback;
    const feed=events.slice(1).map(e=>'<div class="system-feed-row"><span>'+esc2(e.broadcast||systemVoice(e.msg,e.type))+'</span><small>'+new Date(e.date).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})+'</small></div>').join('');
    /* Count both legacy Daily Page tasks and the newer structured Quest Board.
       The Quest Board stores its records in db.rpg.quests, not db.daily[today()].todo. */
    const day=db.daily[today()]||{},todos=day.todo||[];
    const boardQuests=db.rpg.quests||[];
    const doneDaily=todos.filter(t=>t.done).length,pendingDaily=todos.length-doneDaily;
    const doneBoard=boardQuests.filter(q=>q.completed||q.completedAt||(q.donePeriods||[]).length).length;
    const pendingBoard=Math.max(0,boardQuests.length-doneBoard);
    const doneQuests=doneDaily+doneBoard,pendingQuests=pendingDaily+pendingBoard,totalQuests=todos.length+boardQuests.length;
    const doneHabits=(db.habits||[]).filter(h=>(h.done||[]).includes(today())).length;
    const pendingHabits=Math.max(0,(db.habits||[]).length-doneHabits);
    const xpToday=(db.rpg.xpEvents||[]).filter(e=>{const dt=new Date(e.date);return !Number.isNaN(dt.getTime())&&dateKey(dt)===today()}).reduce((n,e)=>n+(+e.amount||0),0);
    const hasTargets=totalQuests+(db.habits||[]).length>0;
    const performance='<div class="system-ai-performance"><div class="system-ai-score good"><b>✦ ACCOMPLISHMENTS</b><strong>'+(doneQuests+doneHabits)+'</strong><span>'+doneQuests+'/'+totalQuests+' quests · '+doneHabits+'/'+(db.habits||[]).length+' habits</span><small>XP EARNED TODAY: '+xpToday+'</small></div><div class="system-ai-score alert"><b>⚠ OUTSTANDING OBJECTIVES</b><strong>'+(pendingQuests+pendingHabits)+'</strong><span>'+pendingQuests+' quests · '+pendingHabits+' habits remaining</span><small>'+(hasTargets?(pendingQuests+pendingHabits?'THE SYSTEM IS TAKING NOTES':'ALL OBJECTIVES CLEARED'):'NO TARGETS SET')+'</small></div></div>';
    return '<section class="panel s12 system-announcer"><aside class="system-core-visual"><div class="system-core-glyph">◈</div><div class="system-core-label">SYSTEM AI</div><div class="system-core-state">● ONLINE</div></aside><div class="system-announcer-content"><div class="system-announcer-head"><span class="system-pulse"></span><b>INCOMING TRANSMISSION</b><small>PRIORITY // LIVE</small></div><p class="system-announcer-message">'+esc2(latestText)+'</p>'+performance+(latest?'<small class="rpgmuted">'+esc2(latest.msg)+' · '+new Date(latest.date).toLocaleString()+'</small>':'')+(feed?'<div class="system-feed">'+feed+'</div>':'')+'</div></section>';
  }
  function dashboardDailyPanel(){
    const quests=db.rpg.quests||[];
    const active=quests.filter(questActive);
    const completed=quests.length-active.length;
    const structured=active.map(questMarkup).join('');
    const progress=quests.length?'<small class="rpgmuted">'+active.length+' active · '+completed+' completed</small>':'';
    const body=structured;
    return panel('ACTIVE QUESTS',progress+(body||'<p class="rpgmuted">No active quests. Suspiciously peaceful. Add one on the Daily Page quest board.</p>'),'s12');
  }
  const previousHome=window.home;
    // HABIT SASS ENGINE: nudge when daily habits have been left unchecked for several days.
  const missedHabitMessages={
    2:["Two days of untouched habit boxes. The System calls this a routine in witness protection.","Your habits have been unattended for two days. Bold choice. Poor follow-through.","Two days missing. The habit tracker is starting to think you were just browsing."],
    3:["Three days. Those habits are not going to complete themselves, despite your apparent expectations.","The System has detected a three-day habit drought. Your consistency has left the chat.","Three days of unchecked boxes. At this point the checkboxes are decorative."],
    4:["Four days without a habit check-in. The System has stopped believing this is a scheduling issue.","Your habits have been missing long enough to qualify as a side quest you keep avoiding."],
    5:["Five days. The routine has become folklore. Nobody's seen it, but people remember it existed."],
    6:["Six days. Your habit tracker would file a missing-person report, if it had hands."],
    7:["A full week without habit check-ins. The System is updating your status to 'theoretical routine'."]
  };
  function missedHabitGap(){
    const daily=(db.habits||[]).filter(h=>(h.freq||'Daily')==='Daily');
    if(!daily.length)return 0;
    let gap=0,d=new Date();d.setDate(d.getDate()-1);
    for(let j=0;j<7;j++){
      const key=dateKey(d);
      if(daily.some(h=>(h.done||[]).includes(key)))break;
      gap++;d.setDate(d.getDate()-1);
    }
    return gap;
  }
  function maybeBroadcastMissedHabits(){
    db.rpg.lastHabitNudgeDate??='';db.rpg.lastHabitReturnDate??='';
    const gap=missedHabitGap(),doneToday=(db.habits||[]).some(h=>(h.freq||'Daily')==='Daily'&&(h.done||[]).includes(today()));
    if(gap>=2&&db.rpg.lastHabitNudgeDate!==today()){
      const tier=Math.min(7,gap),pool=missedHabitMessages[tier]||missedHabitMessages[7];
      const message=pool[Math.floor(Math.random()*pool.length)];
      log('HABIT CHECK-IN · '+gap+' days without a daily habit completion. '+message,'MISSED HABITS');
      db.rpg.lastHabitNudgeDate=today();save();
    }else if(doneToday&&db.rpg.lastHabitNudgeDate&&db.rpg.lastHabitReturnDate!==today()){
      const message=missedReturnMessages[Math.floor(Math.random()*missedReturnMessages.length)];
      log('HABITS RESUMED · A daily habit was checked off. '+message,'HABIT RETURN');
      db.rpg.lastHabitReturnDate=today();save();
    }
  }
    window.home=function(){maybeBroadcastMissedHabits();return systemAnnouncerPanel()+dashboardDailyPanel()+previousHome()};
  const previousDaily=window.daily;
  window.daily=function(){
    let out=previousDaily();
    out=out.replace(/<label>Hours of sleep<\/label><input[^>]*name="sleep"[^>]*>/,'');
    const qHead=out.indexOf('<h3>QUEST LOG</h3>');
    if(qHead>=0){const qStart=out.lastIndexOf('<section',qHead),qEnd=out.indexOf('</section>',qHead)+10;if(qStart>=0&&qEnd>qStart)out=out.slice(0,qStart)+questPanel()+out.slice(qEnd);}
    return out;
  };
  /* Keep selected date stable and save to that exact date; never advance the page. */
  window.dRec=function(){
    const date=$id('dailyDate')?.value||window.ccSelectedDailyDate||today();
    window.ccSelectedDailyDate=date;db.daily[date]??={};return db.daily[date];
  };
  window.saveDaily=function(){
    const date=$id('dailyDate')?.value||window.ccSelectedDailyDate||today();
    window.ccSelectedDailyDate=date;db.daily[date]??={};const d=db.daily[date];
    document.querySelectorAll('#view input[name],#view textarea[name]').forEach(x=>{if(x.name!=='date'&&!x.closest('#structuredQuestForm'))d[x.name]=x.value});
    d.schedule=[...document.querySelectorAll('#scheduleRows .row')].map(r=>({time:r.children[0].value,activity:r.children[1].value}));
    save();alert('Daily record saved for '+date+'.');
  };
  const oldBindQuests=window.bind;
  window.bind=function(){
    oldBindQuests();
    const f=$id('structuredQuestForm');
    if(f)f.onsubmit=e=>{
      e.preventDefault();const name=new FormData(f).get('name')?.toString().trim(),type=new FormData(f).get('type');
      if(!name)return;
      db.rpg.quests.push({id:crypto.randomUUID(),name,type,createdAt:today(),completed:false,donePeriods:[]});
      log('New '+type.toLowerCase()+' quest registered: '+name+'. Try not to make it weird.','QUEST');
      save();render();
    };
  };
  /* A reliable book form and a compact finished-book card. */
  window.addBook=function(){
    const p=document.createElement('section');p.className='panel s12';
    p.innerHTML='<h3>ADD TO LIBRARY</h3><form id="bookForm">'+
      field('Book title','name')+field('Author','author')+field('Series / volume','series')+
      field('Current page','pages','0','number')+field('Total pages','total','','number')+
      '<label>Genre(s) — separate with commas</label><input name="genres" placeholder="Fantasy, LitRPG, Horror">'+
      '<label>Shelf</label><select name="status">'+['Want to Read','Currently Reading','Finished','DNF'].map(x=>'<option>'+x+'</option>').join('')+'</select>'+
      field('Rating (1–5)','rating','')+'<label>Cover art</label><input type="file" name="photo" accept="image/*">'+area('Review / notes','review')+
      '<button class="btn gold" type="submit">Add book</button><button class="btn" type="button" onclick="render()">Cancel</button></form>';
    $id('view').prepend(p);
    $id('bookForm').onsubmit=e=>{
      e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;
      const fd=new FormData(f),o={};['name','author','series','pages','total','status','rating','review'].forEach(k=>o[k]=String(fd.get(k)||''));
      o.genres=String(fd.get('genres')||'').split(',').map(x=>x.trim()).filter(Boolean);
      o.pages=Number(o.pages)||0;o.total=Number(o.total)||0;o.finishedDate=o.status==='Finished'?today():'';
      const file=f.elements.photo.files?.[0];const done=()=>{db.books.push(o);save();check();render()};
      if(file){const reader=new FileReader();reader.onload=()=>{o.photo=reader.result;done()};reader.onerror=()=>alert('The cover image could not be read. Try again without it.');reader.readAsDataURL(file)}else done();
    };
  };
  const oldReadingPage=window.reading;
  window.reading=function(){
    let out=oldReadingPage();
    out=out.replace(/<label>Current page \/ total<\/label>[\s\S]*?<small>[^<]*<\/small>/g,(block)=>block);
    /* Hide page-tracking controls only on finished books; keep shelf/status and history. */
    const temp=document.createElement('div');temp.innerHTML=out;
    temp.querySelectorAll('.bookcard').forEach((card,i)=>{
      const b=db.books[i];if(!b||b.status!=='Finished')return;
      card.querySelectorAll('label,input, .chart, small').forEach(el=>{
        if(el.closest('select'))return;
        if(el.matches('label')&&el.textContent.includes('Reading status'))return;
        if(el.matches('input')||el.matches('.chart')||el.matches('small')||el.textContent.includes('Current page'))el.remove();
      });
    });
    return temp.innerHTML;
  };
  /* Symptom history and profile are read-only until the user presses Edit. */
  window.petDetail=function(i){
    const p=db.dogs[i];if(!p)return;const view=$id('view');
    const profile='<div class="rpgitem"><div class="row between"><b>'+esc2(p.name)+' · PROFILE</b><button class="btn" type="button" onclick="togglePetEditor()">Edit profile</button></div><p>'+esc2(p.breed||'Breed not set')+' · '+esc2(p.age||'Age not set')+'</p><p>Weight: '+esc2(p.weight||'—')+'</p><p>Medications: '+esc2(p.medications||'—')+'</p><p>Allergies: '+esc2(p.allergies||'—')+'</p><p>'+esc2(p.notes||'No notes recorded.')+'</p><form id="petEdit" hidden><label>Name</label><input name="name" value="'+esc2(p.name)+'"><label>Breed</label><input name="breed" value="'+esc2(p.breed||'')+'"><label>Birthday / age</label><input name="age" value="'+esc2(p.age||'')+'"><label>Weight</label><input name="weight" value="'+esc2(p.weight||'')+'"><label>Medications</label><input name="medications" value="'+esc2(p.medications||'')+'"><label>Allergies</label><input name="allergies" value="'+esc2(p.allergies||'')+'"><label>Notes</label><textarea name="notes">'+esc2(p.notes||'')+'</textarea><button class="btn gold">Save profile</button><button class="btn" type="button" onclick="togglePetEditor()">Cancel</button></form></div>';
    const history=(p.symptoms||[]).map((x,j)=>'<div class="rpgitem"><div class="row between"><b>'+esc2(x.symptom)+'</b><span class="tag">'+esc2(x.date||'No date')+' · '+esc2(x.severity||'')+'</span></div><p>'+esc2(x.kind||'')+' · '+esc2(x.duration||'')+'</p><p>'+esc2(x.notes||'')+'</p><button class="btn" type="button" onclick="editPetSymptom('+i+','+j+')">Edit entry</button><form id="petSym'+j+'" hidden><label>Symptom</label><input name="symptom" value="'+esc2(x.symptom)+'"><label>Date</label><input name="date" type="date" value="'+esc2(x.date||'')+'"><label>Severity</label><select name="severity">'+['Mild','Moderate','Severe','Emergency'].map(v=>'<option '+(x.severity===v?'selected':'')+'>'+v+'</option>').join('')+'</select><label>Type</label><input name="kind" value="'+esc2(x.kind||'')+'"><label>Duration</label><input name="duration" value="'+esc2(x.duration||'')+'"><label>Notes</label><textarea name="notes">'+esc2(x.notes||'')+'</textarea><button class="btn gold" type="button" onclick="savePetSymptom('+i+','+j+')">Save entry</button><button class="btn danger" type="button" onclick="deletePetSymptom('+i+','+j+')">Delete entry</button></form></div>').join('')||'<p class="rpgmuted">No symptom history yet.</p>';
    view.innerHTML='<div class="row" style="margin:8px 0"><button class="btn" onclick="go(\'dogs\')">← BACK TO PETS</button></div><div class="grid">'+panel('PET PROFILE',profile,'s12')+panel('SYMPTOM HISTORY',history,'s12')+panel('LOG A SYMPTOM','<form id="newPetSym"><label>Symptom / issue</label><input name="symptom" required><label>Date</label><input name="date" type="date" value="'+today()+'"><label>Severity</label><select name="severity"><option>Mild</option><option>Moderate</option><option>Severe</option><option>Emergency</option></select><label>Type</label><select name="kind"><option>New symptom</option><option>Recurring issue</option><option>Resolved</option><option>Other observation</option></select><label>Duration / frequency</label><input name="duration"><label>Notes / possible triggers</label><textarea name="notes"></textarea><button class="btn gold">Save symptom</button></form>','s12')+'</div>';
    $id('petEdit').onsubmit=e=>{e.preventDefault();Object.assign(p,Object.fromEntries(new FormData(e.currentTarget)));save();petDetail(i)};
    $id('newPetSym').onsubmit=e=>{e.preventDefault();p.symptoms??=[];p.symptoms.push(Object.fromEntries(new FormData(e.currentTarget)));save();petDetail(i)};
  };
  window.togglePetEditor=function(){const f=$id('petEdit');if(f)f.hidden=!f.hidden};
  window.editPetSymptom=function(i,j){const f=$id('petSym'+j);if(f)f.hidden=!f.hidden};
  window.savePetSymptom=function(i,j){const f=$id('petSym'+j);if(!f)return;Object.assign(db.dogs[i].symptoms[j],Object.fromEntries(new FormData(f)));save();petDetail(i)};
  window.deletePetSymptom=function(i,j){if(confirm('Delete this symptom entry?')){db.dogs[i].symptoms.splice(j,1);save();petDetail(i)}};
  /* Distinct neon dungeon tiles and wrap-safe labels. */
  style.textContent += `
    .modulegrid button{min-width:0;min-height:112px;height:auto;padding:14px 10px;white-space:normal;overflow:visible}
    .modulegrid button b{display:block;white-space:normal;overflow-wrap:anywhere;line-height:1.25;text-align:center}
    .modulegrid button[onclick*="dungeon"]{background:linear-gradient(145deg,#3a164d,#15172e 75%);border-color:#ff3da6}
    .modulegrid button[onclick*="trophies"]{background:linear-gradient(145deg,#46320b,#171b2b 75%);border-color:#eaff00}
    .modulegrid button[onclick*="achievements"]{background:linear-gradient(145deg,#0c3b49,#111a2b 75%);border-color:#00eaff}
    .modulegrid button[onclick*="systemLog"]{background:linear-gradient(145deg,#48202c,#111a2b 75%);border-color:#ff6b8a}
    .modulegrid button[onclick*="recaps"]{background:linear-gradient(145deg,#153d2b,#111a2b 75%);border-color:#b7ff00}
    .quest-row{margin:8px 0}.rpgitem summary{cursor:pointer;padding:4px}
    #petEdit[hidden],form[hidden]{display:none!important}
  `;
  /* Rebind the original script's lexical renderer functions after the final RPG overrides. */
  home=window.home;daily=window.daily;bind=window.bind;render=window.render;

  /* Gold labels were duplicated by the first patch; replace the label once, in place. */
  const dailyBeforeFix=window.daily;
  window.daily=function(){
    let out=dailyBeforeFix();
    out=out.replace(/<label>Gold gained<\/label>/g,'<label>Gold gained ($)</label>').replace(/<label>Gold spent<\/label>/g,'<label>Gold spent ($)</label>');
    out=out.replace(/<label>Gold gained \(\$\)<\/label><label>Gold gained \(\$\)<\/label>/g,'<label>Gold gained ($)</label>');
    out=out.replace(/<label>Gold spent \(\$\)<\/label><label>Gold spent \(\$\)<\/label>/g,'<label>Gold spent ($)</label>');
    return out;
  };
  /* Keep the lexical function bindings used by the original single-file renderer aligned. */
  home=window.home;daily=window.daily;reading=window.reading;addBook=window.addBook;dRec=window.dRec;saveDaily=window.saveDaily;bind=window.bind;petDetail=window.petDetail;

  /* STATUS EFFECT REGISTRY — private, on-device symptom and wellness journal. */
  db.wellness=Array.isArray(db.wellness)?db.wellness:[];
  if(!pages.some(p=>p[0]==='wellness'))pages.push(['wellness','✚','Crawler Vitality Assessment']);
  function wellnessFields(x={}){
    return '<label>Date</label><input type="date" name="date" required value="'+esc2(x.date||today())+'">'+
      '<label>Symptom / status effect (optional)</label><input name="symptom" maxlength="100" value="'+esc2(x.symptom||'')+'" placeholder="Headache, nausea, fatigue...">'+
      '<label>Severity</label><select name="severity">'+['None','Mild','Moderate','Severe'].map(v=>'<option '+((x.severity||'None')===v?'selected':'')+'>'+v+'</option>').join('')+'</select>'+
      '<label>Mood</label><select name="mood">'+['Not recorded','Great','Good','Okay','Low','Anxious','Irritable','Overwhelmed'].map(v=>'<option '+((x.mood||'Not recorded')===v?'selected':'')+'>'+v+'</option>').join('')+'</select>'+
      '<label>Energy (1–5)</label><select name="energy">'+['Not recorded','1','2','3','4','5'].map(v=>'<option '+((String(x.energy||'Not recorded'))===v?'selected':'')+'>'+v+'</option>').join('')+'</select>'+
      '<label>Sleep (hours)</label><input name="sleep" type="number" min="0" max="24" step="0.5" value="'+esc2(x.sleep??'')+'" placeholder="e.g. 7.5">'+
      '<label>Duration / frequency</label><input name="duration" maxlength="100" value="'+esc2(x.duration||'')+'" placeholder="A few hours, on and off...">'+
      '<label>Possible triggers / context</label><input name="triggers" maxlength="250" value="'+esc2(x.triggers||'')+'" placeholder="Food, stress, activity, environment...">'+
      '<label>Notes</label><textarea name="notes" maxlength="2000" placeholder="Anything else worth tracking">'+esc2(x.notes||'')+'</textarea>';
  }
  window.wellness=function(){
    const entries=db.wellness.slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    const history=entries.length?entries.map(x=>{
      const i=db.wellness.indexOf(x);
      return '<details class="rpgitem wellness-entry"><summary><b>'+esc2(x.date||'No date')+'</b> · '+esc2(x.symptom||'Wellness check-in')+' <span class="tag">'+esc2(x.severity||'None')+'</span></summary>'+
        '<p class="rpgmuted">Mood: '+esc2(x.mood||'Not recorded')+' · Energy: '+esc2(x.energy||'Not recorded')+' · Sleep: '+esc2(x.sleep||'—')+' hrs</p>'+
        (x.duration?'<p>Duration: '+esc2(x.duration)+'</p>':'')+(x.triggers?'<p>Possible triggers: '+esc2(x.triggers)+'</p>':'')+(x.notes?'<p>'+esc2(x.notes)+'</p>':'')+
        '<form class="wellness-edit" onsubmit="saveWellness(event,'+i+')">'+wellnessFields(x)+'<div class="row"><button class="btn gold" type="submit">Save changes</button><button class="btn danger" type="button" onclick="deleteWellness('+i+')">Delete entry</button></div></form></details>';
    }).join(''):'<p class="rpgmuted">No records yet. Your status log is blissfully empty. For now.</p>';
    return '<div class="grid">'+panel('THE STATUS EFFECT REGISTRY','<p class="rpgmuted">Track symptoms, patterns and everyday wellness check-ins. No XP penalties, no judgment — just useful intel for future-you.</p><form id="wellnessForm" onsubmit="addWellness(event)">'+wellnessFields()+'<button class="btn gold" type="submit">＋ Log status report</button></form>','s6')+
      panel('FIELD NOTES · '+entries.length+' RECORDS',history,'s6')+
      panel('A NOTE FROM THE SYSTEM','<p class="rpgmuted">This is a personal tracking journal, not a diagnosis engine. Patterns can be useful to discuss with a qualified healthcare professional. Your entries are saved in this browser on this device.</p>','s12')+'</div>';
  };
  window.addWellness=function(e){
    e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;
    const x=Object.fromEntries(new FormData(f));x.id=crypto.randomUUID();x.energy=x.energy==='Not recorded'?'':x.energy;x.mood=x.mood==='Not recorded'?'':x.mood;
    db.wellness.push(x);save();render();
  };
  window.saveWellness=function(e,i){
    e.preventDefault();const f=e.currentTarget;if(!f.reportValidity()||!db.wellness[i])return;
    const x=Object.fromEntries(new FormData(f));x.id=db.wellness[i].id; x.energy=x.energy==='Not recorded'?'':x.energy;x.mood=x.mood==='Not recorded'?'':x.mood;
    db.wellness[i]=x;save();render();
  };
  window.deleteWellness=function(i){
    if(!db.wellness[i]||!confirm('Delete this wellness record?'))return;
    db.wellness.splice(i,1);save();render();
  };

  /* Add the new wellness destination to the existing dashboard tile grid. */
  const homeBeforeWellness=window.home;
  window.home=function(){
    const out=homeBeforeWellness();
    const tile='<button class="module wellness-tile" data-id="wellness" onclick="go(\'wellness\')"><i>✚</i><b>CRAWLER VITALITY ASSESSMENT</b></button>';
    return out.replace(/(<div class="modulegrid">[\s\S]*?)(<\/div>)$/, '$1'+tile+'$2');
  };
  home=window.home;
  style.textContent += '.wellness-tile{color:#00eaff!important;border-color:#ff2aa6!important;background:linear-gradient(155deg,#3b1640,#10152d 72%)!important;box-shadow:inset 0 0 28px #ff2aa622,0 0 12px #00eaff33!important}.wellness-tile{aspect-ratio:1/1!important;min-height:148px!important;padding:10px 5px!important;align-content:center!important;gap:0!important}.wellness-tile i{width:54px!important;height:54px!important;font-size:27px!important;margin:2px 0 7px!important;flex:none!important}.wellness-tile b{display:block!important;width:100%!important;font-size:8px!important;line-height:1.2!important;letter-spacing:0!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:normal!important;max-width:100%!important;padding:0 4px!important;text-align:center!important;flex:none!important}.wellness-entry{margin:8px 0;padding:10px;background:#090d1b;border:1px solid #284b66}.wellness-entry summary{cursor:pointer;line-height:1.7}.wellness-edit{border-top:1px solid #284b66;margin-top:10px;padding-top:8px}';
  
  /* Money fields show a dollar prefix and accept cents, while storing numeric strings. */
  function dollarInputs(html,name,expectedLabel){
    const re=new RegExp('(<label>[^<]*<\\/label>)(<input name="'+name+'"[^>]*>)','g');
    return html.replace(re,(all,label,input)=>{
      const plain=label.replace(/<[^>]*>/g,'').trim();
      if(expectedLabel && plain!==expectedLabel && plain!==expectedLabel+' ($)')return all;
      if(!plain.endsWith('($)'))label=label.replace('</label>',' ($)</label>');
      input=input.replace(/type="[^"]*"/,'type="number"').replace(/\sstep="[^"]*"/g,'').replace(/\smin="[^"]*"/g,'');
      input=input.replace('<input ','<input step="0.01" min="0" inputmode="decimal" ');
      return label+'<div class="money-field"><span>$</span>'+input+'</div>';
    });
  }
  const moneyStyle=document.createElement('style');
  moneyStyle.textContent='.money-field{display:flex;align-items:center;width:100%;background:#090d1b;border:1px solid #00dff077}.money-field>span{padding:0 0 0 10px;color:#f5ff00;font:700 13px system-ui}.money-field input{border:0!important;padding-left:6px!important;background:transparent!important;min-width:0}.money-field:focus-within{border-color:#ff2aa6;box-shadow:0 0 8px #ff2aa655}';
  document.head.appendChild(moneyStyle);
  const budgetBeforeMoney=window.budget;
  window.budget=function(){return dollarInputs(budgetBeforeMoney(),'amount','Amount')};
  const dailyBeforeMoney=window.daily;
  window.daily=function(){let out=dailyBeforeMoney();out=dollarInputs(out,'moneyIn','Gold gained ($)');out=dollarInputs(out,'moneyOut','Gold spent ($)');return out};
  daily=window.daily;

  /* Final dashboard/nav guard: keep legacy tab navigation hidden and render current daily quests. */
  const navGuard=$id('nav');
  if(navGuard){navGuard.style.setProperty('display','none','important');navGuard.setAttribute('aria-hidden','true');}
  /* The earlier home wrapper already adds THE SYSTEM and ACTIVE QUESTS. Do not add them twice. */
  home=window.home;
  /* Re-apply the nav rule after all page wrappers have been installed. */
  if(navGuard)navGuard.style.setProperty('display','none','important');
  /* Re-render after all late page overrides are installed so the first dashboard load includes today's quests. */
  render();


  /* CRAWLER'S SCRATCH PAD — quick categorized reminders, persisted with the planner backup. */
  db.rpg.scratchPad=Array.isArray(db.rpg.scratchPad)?db.rpg.scratchPad:[];
  db.rpg.scratchNotes=Array.isArray(db.rpg.scratchNotes)?db.rpg.scratchNotes:[];
  if(!pages.some(p=>p[0]==='scratchpad'))pages.push(['scratchpad','✎',"Crawler's Scratch Pad"]);
  const scratchLists=['Shopping','Packing','Errands','Work','Ideas','Other'];
  let activeScratchNote=null;
  window.scratchpad=function(){
    const items=db.rpg.scratchPad;
    const pending=items.filter(x=>!x.done).length;
    const grouped=scratchLists.map(name=>{
      const rows=items.map((x,i)=>({...x,_i:i})).filter(x=>x.list===name);
      if(!rows.length)return '';
      return '<div class="scratch-group"><h4>'+esc2(name)+'</h4>'+rows.map(x=>'<div class="scratch-row"><label><input type="checkbox" '+(x.done?'checked':'')+' onchange="toggleScratch('+x._i+',this.checked)"><span class="'+(x.done?'scratch-done':'')+'">'+esc2(x.text)+'</span></label><button class="btn danger scratch-delete" type="button" onclick="deleteScratch('+x._i+')" aria-label="Delete item">×</button></div>').join('')+'</div>';
    }).join('');
    return '<div class="row" style="margin:8px 0 14px"><button class="btn" onclick="go(\'home\')">← BACK TO DASHBOARD</button></div>'+
      '<div class="grid"><section class="panel s12 scratch-panel"><h3>ADD TO A LIST</h3><form id="scratchForm" onsubmit="addScratch(event)"><label>WHAT DO YOU NEED TO REMEMBER?</label><input name="text" maxlength="240" required placeholder="An item, reminder or something to bring"><label>LIST</label><select name="list">'+scratchLists.map(x=>'<option>'+x+'</option>').join('')+'</select><button class="btn gold" type="submit">ADD ITEM</button></form></section>'+
      '<section class="panel s12 scratch-panel"><h3>PERSONAL ORGANIZER</h3><p class="rpgmuted">A practical place for shopping, packing, errands, work reminders and ideas. No pretend game inventory.</p><div class="big">'+pending+'</div><p class="rpgmuted">Items still to do</p></section>'+
      '<section class="panel s12 scratch-panel"><h3>YOUR LISTS</h3>'+(grouped||'<p class="rpgmuted">No list items yet.</p>')+'</section>'+
      '<section class="panel s12 scratch-panel"><h3>CRAWLER NOTES</h3><p class="rpgmuted">Long-form notes, plans, ideas, and anything worth keeping. These are saved separately from your quick lists.</p><form id="scratchNoteForm" onsubmit="saveScratchNote(event)"><label>NOTE TITLE</label><input name="title" maxlength="140" required value="'+esc2(db.rpg.scratchNotes.find(x=>x.id===activeScratchNote)?.title||'')+'" placeholder="Give your note a title"><label>NOTE</label><textarea name="body" rows="14" style="min-height:280px;resize:vertical;white-space:pre-wrap" placeholder="Write as much as you need…">'+esc2(db.rpg.scratchNotes.find(x=>x.id===activeScratchNote)?.body||'')+'</textarea><div class="row"><button class="btn gold" type="submit">'+(activeScratchNote?'SAVE CHANGES':'SAVE NOTE')+'</button>'+(activeScratchNote?'<button class="btn" type="button" onclick="newScratchNote()">NEW NOTE</button>':'')+'</div></form><div class="scratch-notes-list"><h4>SAVED NOTES · '+db.rpg.scratchNotes.length+'</h4>'+(db.rpg.scratchNotes.slice().sort((a,b)=>(b.updatedAt||b.createdAt||'').localeCompare(a.updatedAt||a.createdAt||'')).map(n=>'<article class="scratch-note"><div><b>'+esc2(n.title||'Untitled note')+'</b><small class="rpgmuted">Updated '+new Date(n.updatedAt||n.createdAt||Date.now()).toLocaleDateString()+'</small><p>'+esc2((n.body||'').slice(0,260))+(String(n.body||'').length>260?'…':'')+'</p></div><div class="row"><button class="btn" type="button" onclick="editScratchNote(\''+n.id+'\')">OPEN</button><button class="btn danger" type="button" onclick="deleteScratchNote(\''+n.id+'\')">DELETE</button></div></article>').join('')||'<p class="rpgmuted">No notes saved yet.</p>')+'</div></section></div>';
  };
  window.saveScratchNote=function(e){e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;const data={title:f.elements.namedItem('title').value.trim(),body:f.elements.namedItem('body').value,updatedAt:new Date().toISOString()};if(activeScratchNote){const n=db.rpg.scratchNotes.find(x=>x.id===activeScratchNote);if(n)Object.assign(n,data);else db.rpg.scratchNotes.unshift({id:crypto.randomUUID(),createdAt:data.updatedAt,...data});}else db.rpg.scratchNotes.unshift({id:crypto.randomUUID(),createdAt:data.updatedAt,...data});activeScratchNote=null;save();render()};
  window.editScratchNote=function(id){if(!db.rpg.scratchNotes.some(x=>x.id===id))return;activeScratchNote=id;render()};
  window.newScratchNote=function(){activeScratchNote=null;render()};
  window.deleteScratchNote=function(id){if(!confirm('Delete this note permanently?'))return;db.rpg.scratchNotes=db.rpg.scratchNotes.filter(x=>x.id!==id);if(activeScratchNote===id)activeScratchNote=null;save();render()};
  window.addScratch=function(e){e.preventDefault();const f=e.currentTarget;if(!f.reportValidity())return;const o=Object.fromEntries(new FormData(f));db.rpg.scratchPad.push({id:crypto.randomUUID(),text:o.text.trim(),list:o.list,done:false,createdAt:new Date().toISOString()});save();render()};
  window.toggleScratch=function(i,v){const x=db.rpg.scratchPad[i];if(!x)return;x.done=!!v;save();render()};
  window.deleteScratch=function(i){if(!db.rpg.scratchPad[i])return;if(!confirm('Delete this list item?'))return;db.rpg.scratchPad.splice(i,1);save();render()};
  const homeBeforeScratch=window.home;
  window.home=function(){let out=homeBeforeScratch();const tile='<button class="module scratch-tile" data-id="scratchpad" onclick="go(\'scratchpad\')"><i>✎</i><b>CRAWLER\'S SCRATCH PAD</b><small>OPEN MODULE</small></button>';const start=out.lastIndexOf('<div class="modulegrid">');const end=start<0?-1:out.indexOf('</div>',start);return start>=0&&end>=0?out.slice(0,end)+tile+out.slice(end):out+tile};
  const renderBeforeScratch=window.render;
  window.render=function(){if(page==='scratchpad'){$id('view').innerHTML=window.scratchpad();return}renderBeforeScratch()};
  home=window.home;render=window.render;
  const scratchNoteStyle=document.createElement('style');
  scratchNoteStyle.textContent='.scratch-notes-list{margin-top:18px}.scratch-note{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:12px 0;border-top:1px solid #34304b}.scratch-note>div:first-child{min-width:0;flex:1}.scratch-note small{display:block;margin-top:4px}.scratch-note p{white-space:pre-wrap;overflow-wrap:anywhere;font:11px/1.5 system-ui;color:#d7d4e6;margin:8px 0 0}.scratch-note .row{flex-shrink:0}@media(max-width:560px){.scratch-note{flex-direction:column}.scratch-note .row{width:100%}}';
  document.head.appendChild(scratchNoteStyle);
  /* Preserve the original tile artwork size; only let long labels wrap cleanly. */
  style.textContent += '.modulegrid .module{box-sizing:border-box;min-width:0;overflow:hidden}.modulegrid .module b{display:block;width:100%;max-width:100%;min-width:0;white-space:normal;overflow-wrap:anywhere;line-height:1.2;text-align:center;letter-spacing:.025em;font-size:clamp(9px,2.6vw,12px);padding:0 3px;box-sizing:border-box}';

  /* Give the lower RPG tiles the same distinct neon palette treatment as the core tiles. */
  style.textContent += `
    .module[data-id="dungeon"]{color:#ff2aa6!important;border-color:#ff2aa6!important;background:linear-gradient(155deg,#501044,#10152d 72%)!important;box-shadow:inset 0 0 28px #ff2aa622,0 0 12px #ff2aa644!important}
    .module[data-id="trophies"]{color:#f5ff00!important;border-color:#f5ff00!important;background:linear-gradient(155deg,#424000,#10152d 72%)!important;box-shadow:inset 0 0 28px #f5ff0022,0 0 12px #f5ff0044!important}
    .module[data-id="achievements"]{color:#00eaff!important;border-color:#00eaff!important;background:linear-gradient(155deg,#073d62,#10152d 72%)!important;box-shadow:inset 0 0 28px #00eaff22,0 0 12px #00eaff44!important}
    .module[data-id="systemLog"]{color:#ff647c!important;border-color:#ff647c!important;background:linear-gradient(155deg,#45132d,#10152d 72%)!important;box-shadow:inset 0 0 28px #ff647c22,0 0 12px #ff647c44!important}
    .module[data-id="recaps"]{color:#00f5a8!important;border-color:#00f5a8!important;background:linear-gradient(155deg,#064b37,#10152d 72%)!important;box-shadow:inset 0 0 28px #00f5a822,0 0 12px #00f5a844!important}
    .module[data-id="wellness"]{color:#b66bff!important;border-color:#b66bff!important;background:linear-gradient(155deg,#32105c,#10152d 72%)!important;box-shadow:inset 0 0 28px #b66bff22,0 0 12px #b66bff44!important}
    .module[data-id="scratchpad"]{color:#ff9d00!important;border-color:#ff9d00!important;background:linear-gradient(155deg,#4a2608,#10152d 72%)!important;box-shadow:inset 0 0 28px #ff9d0022,0 0 12px #ff9d0044!important}
    .module[data-id="dungeon"] b,.module[data-id="trophies"] b,.module[data-id="achievements"] b,.module[data-id="systemLog"] b,.module[data-id="recaps"] b,.module[data-id="wellness"] b,.module[data-id="scratchpad"] b{color:currentColor!important;text-shadow:0 0 8px currentColor,0 2px 5px #000!important}
  `;
  style.textContent += '.scratch-panel{padding:16px!important;margin-bottom:8px}.scratch-panel h3{margin-top:0}.scratch-panel input,.scratch-panel select{width:100%;box-sizing:border-box}.scratch-panel .big{font-size:42px;margin:8px 0}.scratch-group{margin:12px 0;padding:10px;border:1px solid #00dff044;background:#070b17}.scratch-group h4{margin:0 0 8px;color:#00eaff;font:700 12px Orbitron,sans-serif;letter-spacing:.12em}.scratch-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 2px;border-bottom:1px solid #29445b}.scratch-row:last-child{border-bottom:0}.scratch-row label{display:flex;align-items:center;gap:10px;min-width:0;flex:1;color:#e8f7ff}.scratch-row input[type=checkbox]{width:20px;min-width:20px;height:20px;accent-color:#00eaff}.scratch-done{text-decoration:line-through;opacity:.55}.scratch-delete{padding:4px 10px;min-width:34px}.scratch-tile{color:#00eaff!important;border-color:#f5ff00!important;background:linear-gradient(155deg,#34300a,#10152d 72%)!important;box-shadow:inset 0 0 28px #f5ff0018,0 0 12px #00eaff33!important}';

})();

  /* GLOBAL DASHBOARD RETURN — one persistent bottom control on every module. */
  const globalBackStyle=document.createElement('style');
  globalBackStyle.textContent=`
    .wrap{padding-bottom:96px}
    #dccGlobalDashboardBack{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:1000;min-width:190px;padding:12px 20px;border:1px solid #00eaff;background:linear-gradient(120deg,#25143b,#102d3c);color:#eaffff;font:700 11px system-ui;letter-spacing:.12em;box-shadow:0 0 18px #00dfff55,inset 0 0 14px #ff2aa622;border-radius:24px;cursor:pointer}
    #dccGlobalDashboardBack:active{transform:translateX(-50%) scale(.98)}
    @media(min-width:700px){#dccGlobalDashboardBack{left:auto;right:24px;transform:none}#dccGlobalDashboardBack:active{transform:scale(.98)}}
  `;
  document.head.appendChild(globalBackStyle);
  const globalDashboardBack=document.createElement('button');
  globalDashboardBack.id='dccGlobalDashboardBack';
  globalDashboardBack.type='button';
  globalDashboardBack.textContent='⌂  BACK TO DASHBOARD';
  globalDashboardBack.onclick=()=>{go('home');window.scrollTo({top:0,behavior:'smooth'})};
  document.body.appendChild(globalDashboardBack);
  const renderBeforeGlobalDashboardBack=window.render;
  window.render=function(){
    renderBeforeGlobalDashboardBack();
    const view=document.getElementById('view');
    if(view&&page==='home'){
      const requiredTiles=[
        ['dungeon','⚔','Boss Battles'],
        ['achievements','✧','Achievements & Trophies'],
        ['systemLog','⌁','System Log'],
        ['recaps','▣','Season Recap'],
        ['wellness','✚','Crawler Vitality Assessment'],
        ['scratchpad','✎',"Crawler's Scratch Pad"]
      ];
      let grids=view.querySelectorAll('.modulegrid');
      let grid=grids.length?grids[grids.length-1]:null;
      if(!grid){grid=document.createElement('div');grid.className='modulegrid';view.appendChild(grid)}
      requiredTiles.forEach(([id,ic,label])=>{
        if(view.querySelector('.module[data-id="'+id+'"]'))return;
        const tile=document.createElement('button');
        tile.type='button';tile.className='module'+(id==='wellness'?' wellness-tile':'');
        tile.dataset.id=id;tile.onclick=()=>go(id);
        const art=document.createElement('i');art.textContent=ic;
        const title=document.createElement('b');title.textContent=label;
        tile.append(art,title);grid.appendChild(tile);
      });
    }
    /* Remove every page-level dashboard return control; keep the single floating global control. */
    if(view)view.querySelectorAll('button').forEach(button=>{
      const label=button.textContent.replace(/[^a-z]/gi,' ').replace(/\s+/g,' ').trim().toUpperCase();
      const handler=String(button.getAttribute('onclick')||button.onclick||'');
      if(label.includes('DASHBOARD')||/go\(['"]home['"]\)/i.test(handler)){
        const row=button.parentElement;
        button.remove();
        if(row&&row.classList.contains('row')&&!row.querySelector('button,input,select,textarea,a'))row.remove();
      }
    });
    globalDashboardBack.style.display=page==='home'?'none':'block';
  };
  render=window.render;
  const finalTileStyle=document.createElement('style');
  finalTileStyle.textContent=`
    #view .modulegrid .module.wellness-tile{aspect-ratio:1/1!important;min-height:148px!important;padding:9px 5px!important;align-content:center!important;gap:0!important}
    #view .modulegrid .module.wellness-tile i{width:116px!important;height:116px!important;font-size:49px!important;margin:7px 0 13px!important;flex:none!important}
    #view .modulegrid .module.wellness-tile b{display:block!important;width:100%!important;max-width:100%!important;min-width:0!important;font-size:9px!important;line-height:1.2!important;letter-spacing:0!important;white-space:normal!important;overflow-wrap:anywhere!important;word-break:normal!important;text-align:center!important;padding:0 4px!important;box-sizing:border-box!important}
  `;
  document.head.appendChild(finalTileStyle);

  /* HOME DASHBOARD NEON FRAMES — apply after every dashboard renderer/wrapper has finished. */
  const homeNeonStyle=document.createElement('style');
  homeNeonStyle.textContent=`
    #view.home-dashboard .home-neon-panel{
      border:2px solid var(--home-neon)!important;
      border-radius:12px!important;
      background:linear-gradient(145deg,#11172df7,#080b19f7)!important;
      box-shadow:inset 0 0 22px color-mix(in srgb,var(--home-neon) 13%,transparent),0 0 9px color-mix(in srgb,var(--home-neon) 62%,transparent),0 0 20px color-mix(in srgb,var(--home-neon) 24%,transparent)!important;
    }
    #view.home-dashboard .home-neon-panel:before,
    #view.home-dashboard .home-neon-panel:after{
      border-color:var(--home-neon)!important;
      filter:drop-shadow(0 0 5px var(--home-neon))!important;
    }
    #view.home-dashboard .home-neon-panel h3{
      color:var(--home-neon)!important;
      text-shadow:0 0 10px var(--home-neon)!important;
    }
    @media(hover:hover){#view.home-dashboard .home-neon-panel:hover{box-shadow:inset 0 0 25px color-mix(in srgb,var(--home-neon) 18%,transparent),0 0 13px var(--home-neon),0 0 25px color-mix(in srgb,var(--home-neon) 32%,transparent)!important}}
  `;
  document.head.appendChild(homeNeonStyle);
  const renderWithHomeNeon=window.render;
  window.render=function(){
    renderWithHomeNeon();
    const view=document.getElementById('view');
    if(!view)return;
    view.classList.toggle('home-dashboard',page==='home');
    if(page==='home'){
      const accents=['#00eaff','#ff2aa6','#f5ff00','#ff9d00','#b66bff','#00f5a8','#398dff'];
      view.querySelectorAll('.panel').forEach((panel,index)=>{
        panel.classList.add('home-neon-panel');
        panel.style.setProperty('--home-neon',accents[index%accents.length]);
      });
    }else{
      view.querySelectorAll('.home-neon-panel').forEach(panel=>panel.classList.remove('home-neon-panel'));
    }
  };
  render=window.render;
  render();

