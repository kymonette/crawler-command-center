/* THE DESPERADO CLUB — private Year in Pixels module for Crawler Command Center */
(function(){
  'use strict';
  const club = db.desperadoClub = Object.assign({entries:{},migratedHeartHabit:false},db.desperadoClub||{});
  club.entries = club.entries && typeof club.entries === 'object' ? club.entries : {};
  const categories = [
    {id:'sex',label:'Sex',color:'#ff2aa6',icon:'♥'},
    {id:'affection',label:'Affection',color:'#b66bff',icon:'✦'},
    {id:'connection',label:'Meaningful connection',color:'#00eaff',icon:'◇'}
  ];
  const escClub = value => String(value == null ? '' : value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const keyFor = date => date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  const localDate = key => new Date(key+'T12:00:00');
  const todayKey = () => today();
  const persist = () => save();
  let selectedYear = new Date().getFullYear();
  let selectedDate = todayKey();

  /* Re-check the legacy heart habit on every load until its dates are safely copied.
     This is idempotent: adding the same Sex date twice does not create duplicates. */
  const normalizeLegacyDate = value => {
    if(value && typeof value === 'object') value=value.date||value.day||value.completedAt||value.timestamp||'';
    if(typeof value !== 'string') return '';
    const raw=value.trim();
    if(/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
    const parsed=new Date(raw);
    return !Number.isNaN(parsed.getTime()) ? keyFor(parsed) : '';
  };
  const legacyHeartHabits = Array.isArray(db.habits) ? db.habits.filter(h => {
    const name=String(h&&h.name||'').trim().toLowerCase();
    return name.includes('♥') || name.includes('❤') || /\bsex\b/.test(name) ||
      name==='heart' || name.includes('intimacy');
  }) : [];
  if(legacyHeartHabits.length){
    const remaining=[];
    let migratedCount=0;
    db.habits.forEach(h=>{
      if(!legacyHeartHabits.includes(h)){remaining.push(h);return;}
      const rawHistory=[h.done,h.completed,h.history,h.dates,h.completions];
      const history=rawHistory.flatMap(value=>{
        if(Array.isArray(value)) return value;
        if(value && typeof value==='object') return Object.keys(value).filter(k=>value[k]).concat(Object.values(value).filter(v=>typeof v==='string'));
        return [];
      });
      const validDates=Array.from(new Set(history.map(normalizeLegacyDate).filter(Boolean)));
      if(!validDates.length){remaining.push(h);return;}
      validDates.forEach(date=>{
        const old=club.entries[date]||{types:[],notes:''};
        old.types=Array.from(new Set([...(Array.isArray(old.types)?old.types:[]),'sex']));
        club.entries[date]=old;
        migratedCount++;
      });
      /* Remove the old habit only after at least one date was transferred. */
    });
    if(migratedCount){
      db.habits=remaining;
      club.migratedHeartHabit=true;
      persist();
    }
  }

  const typeColor = types => {
    const colors=categories.filter(c=>types.includes(c.id)).map(c=>c.color);
    return colors.length===0?'':colors.length===1?colors[0]:'linear-gradient(135deg,'+colors.join(',')+')';
  };
  const monthHtml = (year,month) => {
    const first=new Date(year,month,1),offset=first.getDay(),days=new Date(year,month+1,0).getDate();
    let logged=0,html='<section class="dc-month"><div class="dc-month-head"><b>'+first.toLocaleDateString([],{month:'long'})+'</b><span>';
    for(let d=1;d<=days;d++){const e=club.entries[keyFor(new Date(year,month,d))];if(e&&(e.types||[]).length)logged++;}
    html+=logged+' logged</span></div><div class="dc-weekdays"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div><div class="dc-pixels">';
    for(let i=0;i<offset;i++)html+='<i class="dc-empty"></i>';
    for(let d=1;d<=days;d++){
      const key=keyFor(new Date(year,month,d)),entry=club.entries[key],types=entry&&entry.types||[],future=key>todayKey();
      html+='<button type="button" class="dc-pixel'+(key===selectedDate?' selected':'')+(future?' future':'')+'"'+(types.length?' style="--pixel-color:'+typeColor(types)+'"':'')+' title="'+key+(types.length?' · '+categories.filter(c=>types.includes(c.id)).map(c=>c.label).join(', '):'')+'" '+(future?'disabled':'')+' onclick="window.dcSelectDate(\''+key+'\')">'+d+'</button>';
    }
    return html+'</div></section>';
  };
  const pageHtml = () => {
    const yearEntries=Object.keys(club.entries).filter(k=>k.startsWith(String(selectedYear))&&(club.entries[k].types||[]).length);
    const totals=categories.map(c=>({category:c,count:yearEntries.filter(k=>(club.entries[k].types||[]).includes(c.id)).length}));
    const selected=club.entries[selectedDate]||{types:[],notes:''};
    const future=selectedDate>todayKey();
    const dateLabel=localDate(selectedDate).toLocaleDateString([],{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    const checks=categories.map(c=>'<label class="dc-choice" style="--choice-color:'+c.color+'"><input type="checkbox" name="types" value="'+c.id+'" '+((selected.types||[]).includes(c.id)?'checked':'')+'><span>'+c.icon+'</span>'+c.label+'</label>').join('');
    const stats='<div class="dc-stats"><div class="dc-stat"><strong>'+yearEntries.length+'</strong><span>ACTIVE DAYS</span></div>'+totals.map(x=>'<div class="dc-stat"><strong>'+x.count+'</strong><span>'+x.category.label.toUpperCase()+'</span></div>').join('')+'</div>';
    let months='';for(let m=0;m<12;m++)months+=monthHtml(selectedYear,m);
    return '<div class="dc-shell"><header class="dc-hero"><div class="eyebrow">OFF-BOOKS · PRIVATE RECORD</div><h2>THE DESPERADO CLUB</h2><p>A private record. No streaks, no goals, no judgment. The System has been instructed to mind its business.</p></header>'+
      '<section class="dc-panel"><div class="dc-yearbar"><button class="btn" onclick="window.dcChangeYear(-1)">‹</button><strong>'+selectedYear+'</strong><button class="btn" onclick="window.dcChangeYear(1)">›</button></div><p class="dc-hint">YEAR IN PIXELS · Tap a date to view or edit its record</p><div class="dc-legend">'+categories.map(c=>'<span><i style="background:'+c.color+'"></i>'+c.label+'</span>').join('')+'<span><i class="dc-unmarked"></i>Unmarked</span></div><div class="dc-month-grid">'+months+'</div>'+stats+'</section>'+
      '<section class="dc-panel dc-editor"><div class="dc-editor-title"><div><div class="eyebrow">SELECTED DATE</div><h3>'+escClub(dateLabel)+'</h3></div><span class="dc-date-tag">'+(selected.types||[]).length+' categories</span></div>'+
      (future?'<p class="dc-hint">Future dates cannot be logged yet.</p>':'<form id="dcEntryForm" onsubmit="window.dcSaveEntry(event)"><div class="dc-choices">'+checks+'</div><label for="dcNotes">Private notes (optional)</label><textarea id="dcNotes" name="notes" maxlength="2000" placeholder="Add a note for this date…">'+escClub(selected.notes||'')+'</textarea><div class="row"><button class="btn gold" type="submit">SAVE ENTRY</button>'+(club.entries[selectedDate]?'<button class="btn danger" type="button" onclick="window.dcDeleteEntry()">DELETE ENTRY</button>':'')+'</div></form>')+
      '</section><p class="dc-footnote">Entries stay in this planner’s local data and are included in its regular JSON backup. Nothing is displayed on the dashboard.</p></div>';
  };

  window.dcSelectDate=function(key){if(key>todayKey())return;selectedDate=key;selectedYear=localDate(key).getFullYear();window.render();};
  window.dcChangeYear=function(delta){selectedYear+=delta;const currentYear=localDate(todayKey()).getFullYear();selectedDate=selectedYear>currentYear?String(selectedYear)+'-01-01':selectedYear<currentYear?String(selectedYear)+'-12-31':todayKey();window.render();};
  window.dcSaveEntry=function(event){
    event.preventDefault();
    const form=event.currentTarget;
    const types=Array.from(form.querySelectorAll('input[name="types"]:checked')).map(x=>x.value);
    const notes=form.elements.notes.value.trim();
    if(!types.length&&!notes)delete club.entries[selectedDate];
    else club.entries[selectedDate]={types,notes,updatedAt:new Date().toISOString()};
    persist();window.render();
  };
  window.dcDeleteEntry=function(){
    if(!club.entries[selectedDate]||!confirm('Delete this Desperado Club entry?'))return;
    delete club.entries[selectedDate];persist();window.render();
  };

  const style=document.createElement('style');
  style.textContent = `
    .dc-shell{display:grid;gap:14px;margin-top:8px}
    .dc-hero{padding:18px;border:1px solid #ff2aa6;border-radius:14px;background:radial-gradient(ellipse at 15% 0%,#ff2aa633,transparent 55%),linear-gradient(135deg,#26102d,#10152b 68%,#071a2a);box-shadow:inset 0 0 30px #ff2aa61c,0 0 16px #ff2aa633}
    .dc-hero h2{color:#ff78ce!important;text-shadow:0 0 12px #ff2aa6aa!important;margin:5px 0}
    .dc-hero p,.dc-hint,.dc-footnote{color:#b9c5d9;font:600 12px/1.5 system-ui,sans-serif;margin:5px 0}
    .dc-panel{padding:14px;border:1px solid #b66bff88;border-radius:12px;background:linear-gradient(145deg,#11152df5,#090d1cf5);box-shadow:inset 0 0 24px #b66bff0d,0 0 12px #b66bff16}
    .dc-yearbar{display:flex;align-items:center;justify-content:center;gap:20px}
    .dc-yearbar strong{font:800 22px Orbitron,system-ui,sans-serif;color:#f5ff00;text-shadow:0 0 10px #f5ff0077}
    .dc-hint{letter-spacing:.1em;text-transform:uppercase;font-size:9px;margin:12px 0}
    .dc-legend{display:flex;flex-wrap:wrap;gap:10px;margin:10px 0 15px;font:600 10px system-ui;color:#d8d9ed}
    .dc-legend span{display:flex;align-items:center;gap:5px}
    .dc-legend i{width:10px;height:10px;border-radius:3px;background:#ff2aa6}
    .dc-legend .dc-unmarked{background:#20243b;border:1px solid #4a4b68}
    .dc-month-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
    .dc-month{min-width:0;padding:9px;border:1px solid #3a3156;border-radius:9px;background:#080c19}
    .dc-month-head{display:flex;justify-content:space-between;gap:5px;align-items:baseline;margin-bottom:7px}
    .dc-month-head b{font:700 10px Orbitron,system-ui,sans-serif;color:#f4c6e7}
    .dc-month-head span{font:9px system-ui;color:#8e9ab2;white-space:nowrap}
    .dc-weekdays,.dc-pixels{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
    .dc-weekdays{margin-bottom:3px;text-align:center;color:#8491aa;font:8px system-ui}
    .dc-pixel{min-width:0;aspect-ratio:1;padding:0;border:1px solid #343650;border-radius:3px;background:#14182a;color:#77829a;font:9px system-ui;cursor:pointer}
    .dc-pixel[style]{background:var(--pixel-color);border-color:#ffffff66;color:#090816;font-weight:800;box-shadow:0 0 6px color-mix(in srgb,var(--pixel-color) 55%,transparent)}
    .dc-pixel.selected{outline:2px solid #f5ff00;outline-offset:1px;z-index:1}
    .dc-pixel.future{opacity:.18;cursor:default}
    .dc-empty{aspect-ratio:1}
    .dc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-top:14px}
    .dc-stat{display:flex;flex-direction:column;gap:4px;padding:10px 6px;text-align:center;border:1px solid #3a3156;border-radius:8px;background:#0a1020}
    .dc-stat strong{font:800 20px Orbitron,system-ui,sans-serif;color:#ff75ca}
    .dc-stat span{font:700 8px system-ui;color:#9eacc2;letter-spacing:.06em}
    .dc-editor-title{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px}
    .dc-editor-title h3{margin:4px 0;color:#f3c5e5}
    .dc-date-tag{font:700 9px system-ui;color:#ff8bd8;border:1px solid #ff2aa677;padding:5px 8px;border-radius:20px}
    .dc-choices{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0 14px}
    .dc-choice{display:flex;align-items:center;gap:6px;padding:10px 8px;border:1px solid var(--choice-color);border-radius:8px;background:#080c19;color:#e9eaff;font:700 10px system-ui;cursor:pointer}
    .dc-choice input{width:16px;min-width:16px;height:16px;margin:0;accent-color:var(--choice-color)}
    .dc-choice span{font-size:16px;color:var(--choice-color)}
    .dc-editor textarea{min-height:88px;margin-bottom:12px}
    .dc-footnote{font-size:10px;text-align:center}
    .module[data-id="desperadoClub"]{color:#ff55bd!important;border-color:#ff2aa6!important;background:radial-gradient(ellipse at 50% 10%,#ff2aa644,transparent 55%),linear-gradient(155deg,#501044,#10152d 72%)!important;box-shadow:inset 0 0 30px #ff2aa633,0 0 14px #ff2aa666!important}
    .module[data-id="desperadoClub"] i{color:#ff75ca!important;border-color:#ff75ca!important;text-shadow:0 0 15px #ff2aa6,0 0 30px #ff2aa6!important;box-shadow:inset 0 0 22px #ff2aa644,0 0 14px #ff2aa666!important}
    .module[data-id="desperadoClub"] b{color:#ff9bd9!important;text-shadow:0 0 10px #ff2aa6aa,0 2px 5px #000!important}
    @media(max-width:800px){.dc-month-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @media(max-width:520px){.dc-month-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.dc-month{padding:6px}.dc-pixels,.dc-weekdays{gap:2px}.dc-pixel{font-size:8px}.dc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}.dc-choices{grid-template-columns:1fr}}
    @media(prefers-reduced-motion:no-preference){.module[data-id="desperadoClub"]{animation:dcNeonPulse 4s ease-in-out infinite alternate}@keyframes dcNeonPulse{from{filter:saturate(1);box-shadow:inset 0 0 25px #ff2aa622,0 0 10px #ff2aa644}to{filter:saturate(1.35);box-shadow:inset 0 0 35px #ff2aa644,0 0 20px #ff2aa688}}}
  `;
  document.head.appendChild(style);

  const previousGo=window.go;
  window.go=function(target){
    if(target==='desperadoClub'){
      page='desperadoClub';
      document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.p===target));
      document.getElementById('title').textContent='THE DESPERADO CLUB';
      window.render();return;
    }
    return previousGo(target);
  };
  const previousRender=window.render;
  window.render=function(){
    if(page==='desperadoClub'){
      document.getElementById('view').className='';
      document.getElementById('view').innerHTML=pageHtml();
      const dashboardBack=document.getElementById('dccGlobalDashboardBack');
      if(dashboardBack)dashboardBack.style.display='block';
      return;
    }
    previousRender();
    if(page==='home'){
      const view=document.getElementById('view');
      if(!view.querySelector('.module[data-id="desperadoClub"]')){
        const grids=view.querySelectorAll('.modulegrid');
        let grid=grids.length?grids[grids.length-1]:null;
        if(!grid){grid=document.createElement('div');grid.className='modulegrid';view.appendChild(grid);}
        const tile=document.createElement('button');
        tile.type='button';tile.className='module';tile.dataset.id='desperadoClub';tile.onclick=()=>window.go('desperadoClub');
        tile.innerHTML='<i>♥</i><b>THE DESPERADO CLUB</b><small>OPEN MODULE</small>';
        if(db.art&&db.art.desperadoClub){tile.classList.add('has-art');tile.style.setProperty('background-image','linear-gradient(rgba(8,8,20,.34),rgba(8,8,20,.72)),url("'+db.art.desperadoClub+'")','important');tile.style.backgroundSize='cover';tile.style.backgroundPosition='center';}
        grid.appendChild(tile);
      }
    }
  };
  window.render();
})();