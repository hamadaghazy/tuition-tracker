
// Simple IndexedDB helper
const DB_NAME = 'tuition-db'; const DB_VERSION = 1;
let db;
function openDB(){
  return new Promise((res,rej)=>{
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = e=>{
      const d = e.target.result;
      d.createObjectStore('children',{keyPath:'id'});
      d.createObjectStore('enrollments',{keyPath:'id'});
      d.createObjectStore('sessions',{keyPath:'id'});
      d.createObjectStore('payments',{keyPath:'id'});
      d.createObjectStore('receipts',{keyPath:'id'});
      d.createObjectStore('kv',{keyPath:'key'});
    };
    req.onsuccess = e=>{ db = e.target.result; res(db); };
    req.onerror = ()=>rej(req.error);
  });
}
function tx(store, mode='readonly'){ return db.transaction(store, mode).objectStore(store) }
function put(store, val){ return new Promise((res,rej)=>{ const r = tx(store,'readwrite').put(val); r.onsuccess=()=>res(val); r.onerror=()=>rej(r.error); }); }
function getAll(store){ return new Promise((res,rej)=>{ const r = tx(store).getAll(); r.onsuccess=()=>res(r.result||[]); r.onerror=()=>rej(r.error); }); }
function get(store, key){ return new Promise((res,rej)=>{ const r = tx(store).get(key); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); }
function del(store, key){ return new Promise((res,rej)=>{ const r = tx(store,'readwrite').delete(key); r.onsuccess=()=>res(); r.onerror=()=>rej(r.error); }); }

// Data model
const uid = ()=>crypto.randomUUID();
async function seedIfNeeded(){
  const flag = await get('kv','seeded');
  if(flag) return;
  const children = [
    {id:uid(), name:'ساره', grade:'الصف الثاني الثانوي'},
    {id:uid(), name:'سيف', grade:'الصف الأول الثانوي'},
    {id:uid(), name:'سليم', grade:'الصف الثاني الابتدائي'}
  ];
  for(const c of children) await put('children', c);
  const find = n=>children.find(x=>x.name===n).id;

  const enrollments = [
    // 1
    {childID:find('سيف'), subject:'جزء عم', teacherName:'مس أم روفيدا', teacherPhone:'01063839020', sessionsPerMonth:8, pricePerMonthEGP:150},
    {childID:find('ساره'), subject:'جزء عم', teacherName:'مس أم روفيدا', teacherPhone:'01063839020', sessionsPerMonth:8, pricePerMonthEGP:150},
    // 2
    {childID:find('سيف'), subject:'دراسات', teacherName:'مس دعاء', teacherPhone:'01033513755', sessionsPerMonth:8, pricePerMonthEGP:560},
    {childID:find('ساره'), subject:'دراسات', teacherName:'مس دعاء', teacherPhone:'01033513755', sessionsPerMonth:12, pricePerMonthEGP:840},
    // 3
    {childID:find('ساره'), subject:'رياضيات', teacherName:'مستر ياسر الدريني', teacherPhone:'01147521864', sessionsPerMonth:8, pricePerMonthEGP:450},
    {childID:find('سيف'), subject:'رياضيات', teacherName:'مستر ياسر الدريني', teacherPhone:'01147521864', sessionsPerMonth:8, pricePerMonthEGP:600},
    // 4
    {childID:find('سيف'), subject:'فرنساوي', teacherName:'مسيو أحمد عبدالفتاح', teacherPhone:'01026289444', sessionsPerMonth:8, pricePerMonthEGP:300},
    // 5
    {childID:find('سيف'), subject:'علوم', teacherName:'مستر رضا عوض', teacherPhone:'01093559477', sessionsPerMonth:8, pricePerMonthEGP:310, useVodafoneCash:true},
    // 6
    {childID:find('ساره'), subject:'إنجليزي', teacherName:'مستر محمد مرتضى', teacherPhone:'01068973551', sessionsPerMonth:8, pricePerMonthEGP:300},
    {childID:find('سيف'), subject:'إنجليزي', teacherName:'مستر محمد مرتضى', teacherPhone:'01068973551', sessionsPerMonth:8, pricePerMonthEGP:300},
    // 7
    {childID:find('ساره'), subject:'عربي', teacherName:'مستر محمد عبدالعزيز', teacherPhone:'01224609059', sessionsPerMonth:4, pricePerMonthEGP:500},
    {childID:find('سيف'), subject:'عربي', teacherName:'مستر محمد عبدالعزيز', teacherPhone:'01224609059', sessionsPerMonth:4, pricePerMonthEGP:500},
    // 8
    {childID:find('سيف'), subject:'فلسفة', teacherName:'مس سمر', teacherPhone:'01023828030', sessionsPerMonth:8, pricePerMonthEGP:300},
    // 9
    {childID:find('ساره'), subject:'فلسفة', teacherName:'مس دعاء', teacherPhone:'01066584849', sessionsPerMonth:16, pricePerMonthEGP:480},
    // 10
    {childID:find('ساره'), subject:'فرنساوي', teacherName:'مس ولاء عبدالحميد', teacherPhone:'01019187740', sessionsPerMonth:8, pricePerMonthEGP:400},
    // 11
    {childID:find('سليم'), subject:'عربي', teacherName:'مس ولاء حمدي', teacherPhone:'01017731546', sessionsPerMonth:16, pricePerMonthEGP:960}
  ].map(e=>({id:uid(), attendedThisMonth:0, pricePerSessionEGP: +(e.pricePerMonthEGP / e.sessionsPerMonth).toFixed(2), paymentDueDay:1, receipts:[], payments:[], sessions:[], ...e}));
  for(const e of enrollments) await put('enrollments', e);
  await put('kv', {key:'seeded', value:true});
}

function fmt(n){return new Intl.NumberFormat('ar-EG').format(n)}
function el(html){const t=document.createElement('template'); t.innerHTML=html.trim(); return t.content.firstChild}

// Tabs
const tabs = document.querySelectorAll('.tabbar button');
tabs.forEach(b=>b.onclick=()=>{
  document.querySelectorAll('.tab').forEach(s=>s.hidden=true);
  document.getElementById(b.dataset.tab).hidden=false;
});

// Notifications
const btnNotify = document.getElementById('btnNotify');
btnNotify.onclick = async ()=>{
  if(!('Notification' in window)) return alert('غير مدعوم');
  const perm = await Notification.requestPermission();
  if(perm==='granted'){ new Notification('تم التفعيل'); }
};

// Dashboard render
async function renderDashboard(){
  const sec = document.getElementById('dashboard'); sec.innerHTML='';
  const [children, enrollments] = await Promise.all([getAll('children'), getAll('enrollments')]);
  // KPIs
  const monthlyPlan = enrollments.reduce((a,e)=>a+e.pricePerMonthEGP,0);
  const sessionsPlanned = enrollments.reduce((a,e)=>a+e.sessionsPerMonth,0);
  const sessionsDone = enrollments.reduce((a,e)=>a+e.attendedThisMonth,0);
  sec.append(el(`<div class="kpi">
    <div class="box"><div class="small">المخطط الشهري</div><div style="font-weight:700">${fmt(monthlyPlan)} ج.م</div></div>
    <div class="box"><div class="small">الحصص</div><div style="font-weight:700">${sessionsDone}/${sessionsPlanned}</div></div>
  </div>`));
  // per child
  for(const c of children){
    const es = enrollments.filter(e=>e.childID===c.id);
    const list = el(`<div class="card"><div class="row"><strong>${c.name} • ${c.grade}</strong></div></div>`);
    for(const e of es){
      const pct = Math.min(100, Math.round((e.attendedThisMonth/e.sessionsPerMonth)*100));
      const row = el(`<div class="card">
        <div class="row"><div>${e.subject} <span class="small">المعلم: ${e.teacherName}</span></div><div><a class="small" href="tel:${e.teacherPhone||''}">اتصال</a></div></div>
        <div class="row small"><div>شهريًا: ${fmt(e.pricePerMonthEGP)} ج.م</div><div>الحصة: ${fmt(e.pricePerSessionEGP)} ج.م</div></div>
        <div class="progress"><div style="width:${pct}%"></div></div>
        <div class="row">
          <button class="ghost dec">إنقاص</button>
          <button class="primary inc">أضِف حصة</button>
          <button class="ghost pay">دفع</button>
        </div>
        <div class="small">الحضور: <b>${e.attendedThisMonth}</b> / ${e.sessionsPerMonth}</div>
        <div class="thumbs row" style="gap:6px;flex-wrap:wrap"></div>
        <div class="row">
          <label class="ghost">إضافة إيصال<input type="file" accept="image/*" capture="environment" class="file" style="display:none"></label>
        </div>
      </div>`);
      // handlers
      row.querySelector('.inc').onclick = async ()=>{
        e.attendedThisMonth = Math.min(e.sessionsPerMonth, e.attendedThisMonth+1);
        await put('enrollments', e);
        if(e.attendedThisMonth===e.sessionsPerMonth && Notification.permission==='granted'){
          new Notification('اكتمل عدد الحصص', {body:`${e.subject} • ${c.name}`});
        }
        renderDashboard();
        row.classList.add('fade'); setTimeout(()=>row.classList.remove('fade'),200);
      };
      row.querySelector('.dec').onclick = async ()=>{
        e.attendedThisMonth = Math.max(0, e.attendedThisMonth-1);
        await put('enrollments', e); renderDashboard();
      };
      row.querySelector('.pay').onclick = async ()=>{
        const amount = prompt('المبلغ بالجنيه:');
        if(amount){
          const p = {id:uid(), enrollmentID:e.id, amountEGP:+amount, date:new Date().toISOString(), note:''};
          await put('payments', p);
          alert('تم الحفظ');
        }
      };
      // receipts
      const file = row.querySelector('.file');
      file.onchange = async ev=>{
        const f = ev.target.files[0]; if(!f) return;
        const reader = new FileReader();
        reader.onload = async ()=>{
          const id = uid();
          await put('receipts', {id, enrollmentID:e.id, data: reader.result, date: new Date().toISOString()});
          renderDashboard();
        };
        reader.readAsDataURL(f);
      };
      // show thumbs
      const thumbs = row.querySelector('.thumbs');
      const receipts = (await getAll('receipts')).filter(r=>r.enrollmentID===e.id);
      for(const r of receipts){
        const im = el(`<img class="thumb" />`); im.src = r.data; thumbs.append(im);
      }
      list.append(row);
    }
    sec.append(list);
  }
}

// Children tab
async function renderChildren(){
  const sec = document.getElementById('children'); sec.innerHTML='';
  const children = await getAll('children');
  for(const c of children){
    sec.append(el(`<div class="card"><div class="row"><strong>${c.name}</strong><span class="small">${c.grade}</span></div></div>`));
  }
}

// Reports
async function renderReports(){
  const sec = document.getElementById('reports'); sec.innerHTML='';
  const [enrollments, payments] = await Promise.all([getAll('enrollments'), getAll('payments')]);
  const month = new Date(); month.setDate(1); month.setHours(0,0,0,0);
  const mPayments = payments.filter(p=> new Date(p.date) >= month);
  const totalM = mPayments.reduce((a,p)=>a+p.amountEGP,0);
  sec.append(el(`<div class="card"><h3>تقرير هذا الشهر</h3><div>إجمالي المدفوع: <b>${fmt(totalM)}</b> ج.م</div></div>`));
  // per child planned
  const childMap = {}; for(const e of enrollments){ childMap[e.childID] = (childMap[e.childID]||0) + e.pricePerMonthEGP; }
  const children = await getAll('children');
  const box = el(`<div class="card"><h3>مقارنة حسب الطفل</h3></div>`);
  for(const c of children){
    const val = childMap[c.id]||0;
    box.append(el(`<div class="row"><div>${c.name}</div><div>${fmt(val)} ج.م</div></div>`));
  }
  sec.append(box);
}

// Backup
document.getElementById('btnExport').onclick = async ()=>{
  const dump = {};
  for(const s of ['children','enrollments','sessions','payments','receipts','kv']){
    dump[s]= await getAll(s);
  }
  const blob = new Blob([JSON.stringify(dump)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download='tuition-backup.json'; a.click();
};

document.getElementById('importFile').onchange = async ev=>{
  const f = ev.target.files[0]; if(!f) return;
  const txt = await f.text(); const dump = JSON.parse(txt);
  // Clear and import
  const stores = ['children','enrollments','sessions','payments','receipts','kv'];
  for(const s of stores){
    const t = db.transaction(s,'readwrite').objectStore(s);
    const req = t.clear(); await new Promise(r=>{req.onsuccess=r;});
  }
  for(const s of stores){
    for(const item of dump[s]||[]){ await put(s,item); }
  }
  alert('تم الاسترجاع'); renderAll();
};

// ICS generation for payment reminders (monthly on day 1 by default)
document.getElementById('btnGenerateICS').onclick = async ()=>{
  const enrollments = await getAll('enrollments');
  const now = new Date();
  const y = now.getFullYear(); const m = String(now.getMonth()+1).padStart(2,'0'); const d = String(Math.min(28, now.getDate())).padStart(2,'0');
  let ics = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//TuitionTracker//AR//EN\r\n";
  for(const e of enrollments){
    const uidv = crypto.randomUUID();
    const dtstart = `${y}${m}${String(e.paymentDueDay||1).padStart(2,'0')}T090000`;
    ics += `BEGIN:VEVENT\r\nUID:${uidv}\r\nSUMMARY:سداد ${e.subject} (${e.teacherName})\r\nRRULE:FREQ=MONTHLY;BYMONTHDAY=${e.paymentDueDay||1}\r\nDTSTART:${dtstart}\r\nEND:VEVENT\r\n`;
  }
  ics += "END:VCALENDAR\r\n";
  const blob = new Blob([ics], {type:'text/calendar'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download='tuition-reminders.ics'; a.click();
};

// Install badge
let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e)=>{
  e.preventDefault(); deferredPrompt = e;
  document.getElementById('installBadge').hidden = false;
  document.getElementById('installBadge').onclick = async ()=>{ deferredPrompt.prompt(); };
});

async function renderAll(){ await renderDashboard(); await renderChildren(); await renderReports(); }
openDB().then(seedIfNeeded).then(renderAll);
