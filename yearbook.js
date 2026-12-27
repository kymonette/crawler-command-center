/* Crawler Command Center — annual review and safe rollover */
(function(){
  'use strict';
  const KEY='dccYearEnd';
  const currentYear=()=>new Date().getFullYear();
  const dateOf=v=>String(v||'').slice(0,10);
  const inYear=(v,y)=>dateOf(v).startsWith(String(y));
  const escY=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const entriesFor=y=>Object.entries(db.daily||{}).filter(([k])=>inYear(k,y)).map(([date,data])=>({date,data:data||{}}));
  function summary(y){
    const days=entriesFor(y), habits=Array.isArray(db.habits)?db.habits:[], books=Array.isArray(db.books)?db.books:[], rpg=db.rpg||{}, clubEntries=Object.entries(db.desperadoClub?.entries||{}).filter(([date,entry])=>inYear(date,y)&&entry&&Array.isArray(entry.types));
    const tasks=days.reduce((n,x)=>n+(Array.isArray(x.data.todo)?x.data.todo.filter(t=>t&&t.done).length:0),0);
    const habitCompletions=habits.reduce((n,h)=>n+(Array.isArray(h.done)?h.done.filter(d=>inYear(d,y)).length:0),0);
    const xpEvents=(rpg.xpEvents||[]).filter(e=>inYear(e.date,y));
    const bosses=(rpg.bosses||[]).filter(b=>inYear(b.defeatedAt||b.date,y));
    const income=(db.income||[]).filter(x=>inYear(x.date,y)).reduce((n,x)=>n+(+x.amount||0),0);
    const expenses=(db.expenses||[]).filter(x=>inYear(x.date,y)).reduce((n,x)=>n+(+x.amount||0),0);
    const workDays=Object.entries(db.workDays||{}).filter(([k])=>inYear(k,y)).length;
    const finished=books.filter(b=>b.status==='Finished'&&inYear(b.finishedDate||b.date,y)).length;
    const trophies=(rpg.trophies||[]).filter(t=>inYear(t.unlockedAt||t.date,y)).length;
    const clubCount=type=>clubEntries.filter(([,entry])=>entry.types.includes(type)).length;
    return {year:y,dailyRecords:days.length,questsCompleted:tasks,habitCompletions,booksFinished:finished,xpEarned:xpEvents.reduce((n,e)=>n+(+e.amount||0),0),bossesDefeated:bosses.length,trophiesUnlocked:trophies,workDays,income,expenses,net:income-expenses,desperadoActiveDays:clubEntries.filter(([,entry])=>entry.types.length).length,desperadoSexDays:clubCount('sex'),desperadoAffectionDays:clubCount('affection'),desperadoConnectionDays:clubCount('connection'),createdAt:new Date().toISOString()};
  }
  function archive(y){
    db.yearlyReports??={};
    if(!db.yearlyReports[y]){db.yearlyReports[y]=summary(y);db.yearlyReports[y].archived=true;db.yearlyReports[y].createdAt=new Date().toISOString();}
    db.yearlyMeta??={};db.yearlyMeta.activeYear=currentYear();db.yearlyMeta.lastRollover=currentYear()+'-01-01';
    save();
    return db.yearlyReports[y];
  }
  function rollover(){
    const now=currentYear(),meta=db.yearlyMeta||(db.yearlyMeta={});
    db.yearlyReports??={};
    if(!meta.activeYear){const previous=summary(now-1);const hasPrior=Object.entries(previous).some(([k,v])=>k!=='year'&&k!=='createdAt'&&typeof v==='number'&&v!==0);if(new Date().getMonth()===0&&hasPrior)archive(now-1);meta.activeYear=now;save();}
    if(now>+meta.activeYear){
      for(let y=+meta.activeYear;y<now;y++)archive(y);
      meta.activeYear=now;meta.lastRollover=now+'-01-01';save();
    }
  }
  function report(y){
    rollover();
    const saved=db.yearlyReports?.[y],data=saved||summary(y),isCurrent=y===currentYear();
    const cards=[
      ['XP EARNED',data.xpEarned,'⚡'],['QUESTS COMPLETED',data.questsCompleted,'☑'],['HABIT CHECK-INS',data.habitCompletions,'✦'],['BOOKS FINISHED',data.booksFinished,'▤'],['BOSSES DEFEATED',data.bossesDefeated,'☠'],['TROPHIES UNLOCKED',data.trophiesUnlocked,'🏆'],['DAYS TRACKED',data.dailyRecords,'▦'],['WORKDAYS LOGGED',data.workDays,'⚒']
    ];
    return '<div class="eyebrow">THE SYSTEM PRESENTS · ANNUAL PERFORMANCE REVIEW</div><section class="panel s12" style="border-color:#ff2aa6;background:radial-gradient(ellipse at 10% 0%,#ff2aa622,transparent 55%),linear-gradient(145deg,#11152c,#080b19)"><div class="row between"><div><h2>CRAWLER YEARBOOK</h2><p class="muted">'+y+' · '+(saved?'ARCHIVED RECORD':'LIVE PREVIEW')+'</p></div><div class="row"><button class="btn" onclick="window.dccYearMove(-1)">‹</button><b class="big">'+y+'</b><button class="btn" onclick="window.dccYearMove(1)">›</button></div></div><p>The System has reviewed your records. Results are calculated from dated entries and preserved as a historical snapshot when the year closes.</p><div class="grid">'+cards.map(c=>'<section class="panel s3"><div class="muted">'+c[0]+'</div><div class="big">'+Number(c[1]||0).toLocaleString()+'</div><div class="muted">'+c[2]+'</div></section>').join('')+'</div><div class="grid" style="margin-top:12px"><section class="panel s6"><h3>LOOT & LEDGER</h3><div class="stat"><span>Income recorded</span><b>$'+(+data.income||0).toFixed(2)+'</b></div><div class="stat"><span>Expenses recorded</span><b>$'+(+data.expenses||0).toFixed(2)+'</b></div><div class="stat"><span>Net recorded</span><b>$'+(+data.net||0).toFixed(2)+'</b></div></section><section class="panel s6"><h3>THE DESPERADO CLUB · PRIVATE HEALTH & CONNECTION</h3><p>Year in Pixels totals from your private tracker. Only category counts appear here; individual dates and private notes stay inside the club.</p><div class="stat"><span>Sexual health days logged</span><b>'+(+data.desperadoSexDays||0).toLocaleString()+'</b></div><div class="stat"><span>Affection days</span><b>'+(+data.desperadoAffectionDays||0).toLocaleString()+'</b></div><div class="stat"><span>Meaningful connection days</span><b>'+(+data.desperadoConnectionDays||0).toLocaleString()+'</b></div><button class="btn gold" onclick="window.go(&quot;desperadoClub&quot;)">Open Desperado Club</button></section></div><p class="muted">This report is '+(saved?'a frozen historical snapshot.':'a live preview; it will be finalized on the first visit after January 1.')+'</p>'+(isCurrent&&!saved&&new Date().getMonth()===11&&new Date().getDate()===31?'<button class="btn gold" onclick="window.dccArchiveYear('+y+')">Finalize year-end snapshot</button>':'')+'</section><section class="panel s12"><h3>ARCHIVED YEARS</h3>'+(Object.keys(db.yearlyReports||{}).sort().reverse().map(k=>'<button class="btn" onclick="window.dccYearSelect('+Number(k)+')">'+k+' · Archived</button>').join(' ')||'<p class="muted">No annual snapshots yet. The previous year is archived automatically after January 1.</p>')+'</section><p class="muted">Historical daily, habit, book, work, and financial records are never deleted or cleared during rollover.</p>';
  }
  let selected=currentYear();
  window.dccYearSelect=y=>{selected=+y;window.render()};
  window.dccYearMove=n=>{selected=Math.min(currentYear(),Math.max(2000,selected+n));window.render()};
  window.dccArchiveYear=y=>{archive(+y);selected=+y;window.render()};
  const oldRender=window.render;
  window.render=function(){if(page==='yearbook'){document.getElementById('view').innerHTML=report(selected);document.getElementById('view').className='';return;}oldRender();if(page==='home'){const view=document.getElementById('view');if(view&&!view.querySelector('[data-id="yearbook"]')){const grid=view.querySelector('.modulegrid');if(grid){const tile=document.createElement('button');tile.className='module';tile.dataset.id='yearbook';tile.innerHTML='<i>▣</i><b>CRAWLER YEARBOOK</b><small>ANNUAL REVIEW</small>';tile.onclick=()=>window.go('yearbook');grid.appendChild(tile);}}}};
  const oldGo=window.go;
  window.go=function(target){if(target==='yearbook'){page='yearbook';selected=(new Date().getMonth()===0&&db.yearlyReports?.[currentYear()-1])?currentYear()-1:currentYear();document.getElementById('title').textContent='CRAWLER YEARBOOK';window.render();return;}return oldGo(target);};
  rollover();
  if(page==='home')window.render();
})();