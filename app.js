
// --- Utilities ---
const $ = (id)=>document.getElementById(id);
const iso = (d)=> new Date(d.getTime() - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const todayIso = ()=> iso(new Date());
const load = (k,v)=> { try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(v)); } catch { return v; } };
const save = (k,v)=> localStorage.setItem(k, JSON.stringify(v));

// --- State ---
let data = load('lavender_data', {});
let monthCursor = new Date();
let selectedDate = todayIso();

// --- Tabs ---
const tabs = {
  Calendar: {btn: $('tabCalendar'), view: $('viewCalendar')},
  Log: {btn: $('tabLog'), view: $('viewLog')},
  Analytics: {btn: $('tabAnalytics'), view: $('viewAnalytics')},
  Share: {btn: $('tabShare'), view: $('viewShare')},
};
Object.entries(tabs).forEach(([name, {btn}])=> {
  btn.addEventListener('click', ()=> setTab(name));
});
function setTab(name){
  Object.entries(tabs).forEach(([n, {btn, view}])=>{
    btn.classList.toggle('active', n===name);
    view.style.display = (n===name?'block':'none');
  });
  if(name==='Calendar') renderCalendar();
  if(name==='Log') renderLog();
  if(name==='Analytics') renderAnalytics();
  if(name==='Share') renderShareCard();
}
setTab('Calendar');

// --- Calendar ---
$('prevMonth').onclick = ()=> { monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth()-1, 1); renderCalendar(); };
$('nextMonth').onclick = ()=> { monthCursor = new Date(monthCursor.getFullYear(), monthCursor.getMonth()+1, 1); renderCalendar(); };

function buildMonth(base=new Date()){
  const start = new Date(base.getFullYear(), base.getMonth(), 1);
  const first = new Date(start); first.setDate(1 - first.getDay());
  const days = [];
  for(let i=0;i<42;i++){ const d = new Date(first); d.setDate(first.getDate()+i); days.push(d); }
  return days;
}
function renderCalendar(){
  $('monthTitle').textContent = `${monthCursor.toLocaleString('default',{month:'long'})} ${monthCursor.getFullYear()}`;
  const grid = $('calendarGrid'); grid.innerHTML = '';
  const days = buildMonth(monthCursor);
  for(const d of days){
    const key = iso(d); const v = data[key];
    const div = document.createElement('button');
    div.className = 'day';
    if(d.getMonth() !== monthCursor.getMonth()) div.style.opacity = 0.5;
    div.innerHTML = `<div class="small" style="display:flex;justify-content:space-between;"><span style="font-weight:700">${d.getDate()}</span>${v&&v.title?'<span class="badge">plan</span>':''}</div>`+
                    `<div class="small" style="margin-top:4px; line-height:1.1">${v&&v.title?v.title:'<span style="opacity:.4">(no plan)</span>'}</div>`;
    div.onclick = ()=> { selectedDate = key; setTab('Log'); };
    grid.appendChild(div);
  }
}

// --- Log / Blocks ---
function ensureDay(key){
  if(!data[key]) data[key] = { date:key, title:'', blocks:[] };
  return data[key];
}
$('addBlock').onclick = ()=>{
  const day = ensureDay(selectedDate);
  day.blocks.push({ name:`Main Exercise ${day.blocks.length+1}`, items:[] });
  save('lavender_data', data);
  renderLog();
};

function addItem(dayIndex){
  const day = ensureDay(selectedDate);
  day.blocks[dayIndex].items.push({ title:'Exercise', sets:3, reps:10, weight:'', notes:'', videoBlobUrl:null });
  save('lavender_data', data);
  renderLog();
}

function handleVideoInput(blockIndex, itemIndex, file){
  if(!file) return;
  const url = URL.createObjectURL(file);
  const day = ensureDay(selectedDate);
  day.blocks[blockIndex].items[itemIndex].videoBlobUrl = url;
  save('lavender_data', data);
  renderLog();
}

function renderLog(){
  $('selectedDate').textContent = selectedDate;
  const day = ensureDay(selectedDate);
  $('workoutTitle').value = day.title;
  $('workoutTitle').oninput = (e)=> { day.title = e.target.value; save('lavender_data', data); };

  const box = $('blocks');
  box.innerHTML = '';
  day.blocks.forEach((b,bi)=>{
    const wrap = document.createElement('div');
    wrap.className = 'card';
    wrap.innerHTML = `
      <div style="display:flex; gap:8px; align-items:center;">
        <input class="input" value="${b.name}" />
        <button class="btn" data-add="${bi}">+ Add Exercise</button>
      </div>
      <div id="items-${bi}"></div>
    `;
    box.appendChild(wrap);
    wrap.querySelector('input').oninput = (e)=> { b.name = e.target.value; save('lavender_data', data); };
    wrap.querySelector('[data-add]').onclick = ()=> addItem(bi);

    const itemsBox = wrap.querySelector(`#items-${bi}`);
    b.items.forEach((it,ii)=>{
      const item = document.createElement('div');
      item.className = 'card';
      item.innerHTML = `
        <div class="row">
          <div class="col-12"><input class="input" value="${it.title}" /></div>
          <div class="col-6"><input class="input" type="number" value="${it.sets}" placeholder="sets"/></div>
          <div class="col-6"><input class="input" type="number" value="${it.reps}" placeholder="reps"/></div>
          <div class="col-12"><input class="input" value="${it.weight}" placeholder="lb/kg"/></div>
          <div class="col-12"><textarea class="input" rows="2" placeholder="Notes / description">${it.notes||''}</textarea></div>
          <div class="col-12 small">Attach or record a video:</div>
          <div class="col-12"><input type="file" accept="video/*" capture="camera"></div>
          <div class="col-12">${it.videoBlobUrl?`<video class="video" controls src="${it.videoBlobUrl}"></video>`:''}</div>
        </div>
      `;
      const [nameI, setsI, repsI, weightI, notesI, fileI] = item.querySelectorAll('input, textarea, input[type=file]');
      nameI.oninput = (e)=> { it.title = e.target.value; save('lavender_data', data); };
      setsI.oninput = (e)=> { it.sets = Number(e.target.value||0); save('lavender_data', data); renderAnalytics(); };
      repsI.oninput = (e)=> { it.reps = Number(e.target.value||0); save('lavender_data', data); };
      weightI.oninput = (e)=> { it.weight = e.target.value; save('lavender_data', data); };
      notesI.oninput = (e)=> { it.notes = e.target.value; save('lavender_data', data); };
      fileI.onchange = (e)=> handleVideoInput(bi, ii, e.target.files[0]);
      itemsBox.appendChild(item);
    });
  });
}

// --- Analytics ---
function renderAnalytics(){
  const entries = Object.values(data);
  // streak
  let streak = 0;
  for(let i=0;i<30;i++){
    const d = iso(new Date(Date.now()-i*86400000));
    const v = data[d];
    const has = v && (v.title?.trim() || (v.blocks||[]).some(b=>b.items?.length));
    if(has) streak++; else break;
  }
  $('streak').textContent = `${streak}d`;
  const totalSets = entries.reduce((acc, d)=> acc + (d.blocks||[]).reduce((a,b)=> a + (b.items||[]).reduce((x,it)=> x + (it.sets||0),0),0),0);
  $('totalSets').textContent = totalSets;
}

// --- Share card canvas ---
function renderShareCard(){
  const day = ensureDay(selectedDate);
  const c = $('share-canvas'); const ctx = c.getContext('2d');
  // bg
  const grad = ctx.createLinearGradient(0,0,0,c.height);
  grad.addColorStop(0, '#fff0f7'); grad.addColorStop(1, '#f3ecff');
  ctx.fillStyle = grad; ctx.fillRect(0,0,c.width,c.height);
  // border
  ctx.strokeStyle = '#cbb5ff'; ctx.lineWidth = 8; ctx.strokeRect(6,6,c.width-12,c.height-12);
  // header
  ctx.fillStyle = '#2a2342'; ctx.font = 'bold 28px sans-serif';
  ctx.fillText('Workout with Jan', 28, 60);
  ctx.fillStyle = '#5d4d86'; ctx.font = '14px sans-serif';
  ctx.fillText(day.date, 28, 84);
  // title
  ctx.fillStyle = '#2a2342'; ctx.font = 'bold 24px sans-serif';
  ctx.fillText(day.title || 'Untitled workout', 28, 130);
  // list
  ctx.fillStyle = '#5d4d86'; ctx.font = '16px sans-serif';
  let y = 170;
  day.blocks.forEach(b=>{
    ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = '#5d4d86'; ctx.fillText(b.name, 28, y); y+=22;
    ctx.font = '14px sans-serif'; ctx.fillStyle = '#2a2342';
    (b.items||[]).slice(0,4).forEach(it=>{ ctx.fillText(`• ${it.title} — ${it.sets}×${it.reps}${it.weight?` @ ${it.weight}`:''}`, 36, y); y+=22; });
    if((b.items||[]).length>4){ ctx.fillText('• …and more', 36, y); y+=22; }
    y+=6;
  });
  // footer
  ctx.fillStyle = '#6b5a94'; ctx.font = '12px sans-serif';
  ctx.fillText('Made with ♥ in Lavender Tracker', 28, c.height-28);
}

$('downloadCard').onclick = ()=> {
  const link = document.createElement('a');
  link.download = `${selectedDate}-workout.png`;
  link.href = $('share-canvas').toDataURL('image/png');
  link.click();
};

// Initial render
renderCalendar();
renderAnalytics();

