'use strict';
const KEY='little-trail-journal-v1',PENDING='little-trail-history-v1';
const $=s=>document.querySelector(s);
const textKeys=['route','date','effort','source','party','food','gear','recovery'];
const reviewKeys=[...Object.keys(TrailReviews.choices),'nextTime','gearUsed','gearUnused'];
function buildReviewFields(){const host=$('#walk-review-fields');for(const [key,title] of [['gearUsed','哪些裝備用上了？（選填）'],['gearUnused','哪些沒用上，或下次想少帶？（選填）']]){const label=document.createElement('label');label.textContent=title;const input=document.createElement('textarea');input.name=key;input.maxLength=300;input.rows=2;label.append(input);host.append(label)}const h=document.createElement('h3');h.textContent='After the walk · 徒步後反饋';host.append(h);for(const [key,field] of Object.entries(TrailReviews.choices)){const set=document.createElement('fieldset');set.className='option-field';const legend=document.createElement('legend');legend.textContent=field.label;set.append(legend);const row=document.createElement('div');row.className='segments';for(const [value,title] of Object.entries(field.options)){const label=document.createElement('label');label.className='segment';const input=document.createElement('input');input.type='radio';input.name=key;input.value=value;input.defaultChecked=value==='';const text=document.createElement('span');text.textContent=title;label.append(input,text);row.append(label)}set.append(row);host.append(set)}const label=document.createElement('label');label.textContent='下次我想調整甚麼？';const note=document.createElement('textarea');note.name='nextTime';note.maxLength=300;note.rows=3;note.placeholder='例如：路餐太多，下次減少一個麵包；換一雙更合腳的鞋。';label.append(note);host.append(label)}
buildReviewFields();
const numberKeys=['distance','ascent','hours','moving','heart'];
const bounds={distance:[0,200],ascent:[0,15000],hours:[.1,24],moving:[.1,24],heart:[30,250]};
const limits={route:180,date:10,effort:1,source:10,party:5,food:1200,gear:500,recovery:400};
const profileLimits={nickname:60,exercise:180,preferences:300,gear:300,food:200};
function cleanRecord(r){
 if(!r||typeof r!=='object')throw Error('Invalid record');
 const out={id:typeof r.id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(r.id)?r.id:crypto.randomUUID(),use:r.use===true};
 for(const k of textKeys){if(typeof r[k]!=='string'||r[k].length>limits[k])throw Error('Invalid '+k);out[k]=r[k]}
 if(!out.route.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(out.date)||!Number.isFinite(Date.parse(out.date))||new Date(out.date).toISOString().slice(0,10)!==out.date)throw Error('Invalid date or route');
 if(!['','1','2','3','4','5'].includes(out.effort)||!['self','polar','other'].includes(out.source)||!['solo','group'].includes(out.party))throw Error('Invalid options');
 for(const k of numberKeys){const v=r[k];if(v===null||v===''){out[k]=null;continue}if(typeof v!=='number'||!Number.isFinite(v)||v<bounds[k][0]||v>bounds[k][1])throw Error('Invalid '+k);out[k]=v}
 if(out.moving!==null&&out.hours!==null&&out.moving>out.hours)throw Error('Moving time exceeds total time');
 Object.assign(out,TrailReviews.clean(r));
 return out;
}
function cleanData(v){
 if(!v||v.version!==1||!Array.isArray(v.walks)||v.walks.length>300)throw Error('Invalid backup');
 const profile={};for(const [k,max] of Object.entries(profileLimits)){const s=v.profile?.[k]??'';if(typeof s!=='string'||s.length>max)throw Error('Invalid profile');profile[k]=s}
 const walks=v.walks.map(cleanRecord);if(new Set(walks.map(r=>r.id)).size!==walks.length)throw Error('Duplicate records');
 return {version:1,profile,walks};
}
const empty=()=>({version:1,profile:Object.fromEntries(Object.keys(profileLimits).map(k=>[k,''])),walks:[]});
let state=empty(),chosen=new Set(),shotURL='';
function message(s){$('#message').textContent=s;if($('#record-error'))$('#record-error').textContent=s}
try{const raw=localStorage.getItem(KEY);if(raw)state=cleanData(JSON.parse(raw))}catch{message('Could not read saved journal. Restore a backup or clear it below.／無法讀取檔案，請還原備份或清除資料。')}
function save(next){try{localStorage.setItem(KEY,JSON.stringify(next));state=next;try{sessionStorage.removeItem(PENDING)}catch{}return true}catch{message('Could not save. Browser storage may be unavailable or full. Export a backup first.／儲存失敗，請先匯出備份並檢查瀏覽器儲存空間。');return false}}
for(const [k,v] of Object.entries(state.profile))$('#profile').elements.namedItem(k).value=v;
$('#profile').onsubmit=e=>{e.preventDefault();const profile=Object.fromEntries(new FormData(e.currentTarget));if(save({...state,profile})){TrailSafety.markClean($('#profile'));updateContext();message('Profile saved on this browser.／已在此瀏覽器儲存檔案。')}};
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function recordSummary(r,privateNotes=true,compact=false){
 const parts=[r.date+' · '+r.route,'Source／來源: '+({self:'Self-reported／本人填寫',polar:'Polar screenshot, manually checked／Polar 截圖人工確認',other:'Device, manually checked／裝置人工確認'}[r.source])];
 const metrics=[];for(const [k,label,unit] of [['distance','Distance／距離','km'],['ascent','Ascent／爬升','m'],['hours','Total incl. breaks／總時數含休息','h'],['moving','Moving／移動','h']])if(r[k]!==null)metrics.push(label+': '+r[k]+unit);
 if(r.effort)metrics.push('Effort／吃力程度: '+r.effort+'/5');parts.push(metrics.join(' · ')||'No measurements／暫無數據');
 const feedback=TrailReviews.summary(r);if(feedback)parts.push('本人徒步後反饋：'+feedback);if(privateNotes&&!compact){if(r.heart!==null)parts.push('Average heart rate／平均心率: '+r.heart);for(const k of ['food','gear','recovery'])if(r[k])parts.push(({food:'Food & water／路餐飲水',gear:'Gear／裝備',recovery:'Body & recovery／身體及恢復'}[k])+': '+r[k])}return parts.join('\n');
}
function updateContext(){
 const parts=['DAY HIKE ONLY. Historical records are user-confirmed references, not a fitness diagnosis. Current trip requests override past preferences. Use the selected post-hike feedback to adjust supplies and route effort, without treating one walk as a permanent preference.／僅規劃一日徒步；按已選反饋調整補給和路線，本次要求優先，不把一次體驗當作永久偏好。'];
 if($('#include-profile').checked)for(const [k,v] of Object.entries(state.profile))if(k!=='nickname'&&v)parts.push('長期偏好 · '+({exercise:'平日運動',preferences:'風景與目標',gear:'已有裝備',food:'飲食偏好'}[k]||k)+': '+v);
 const selected=state.walks.filter(r=>r.use&&chosen.has(r.id)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
 selected.forEach(r=>parts.push(recordSummary(r,true,true)));
 const active=selected.length||$('#include-profile').checked&&Object.values(state.profile).some(Boolean);
 const full=parts.join('\n\n');$('#context').value=active?full:'';$('#apply').disabled=!active||full.length>950;if(active&&full.length>950)message('引用摘要超過950字元，請減少所選記錄或偏好後再套用。');
}
function render(){
 $('#walks').replaceChildren();const sorted=[...state.walks].sort((a,b)=>b.date.localeCompare(a.date));
 $('#totals').textContent=sorted.length+' walks saved · 已記錄 '+sorted.length+' 次徒步';
 if(!sorted.length)$('#walks').append(el('p','Your first walk belongs here.／從第一條徒步記錄開始。'));
 sorted.forEach(r=>{
 const box=el('article',undefined,'walk');box.dataset.recordId=r.id;box.append(el('h3',r.route),el('p',r.date+' · '+[r.distance!==null?r.distance+' km':null,r.ascent!==null?'↑ '+r.ascent+' m':null,r.hours!==null?r.hours+' h':null].filter(Boolean).join(' · ')));const rename=el('button','重新命名','secondary');rename.type='button';rename.onclick=()=>{const input=el('input');input.value=r.route;input.maxLength=180;input.setAttribute('aria-label','路線名字');const done=el('button','儲存名字');done.type='button';done.onclick=()=>{if(!input.value.trim())return;const walks=state.walks.map(w=>w.id===r.id?{...w,route:input.value.trim()}:w);if(save({...state,walks}))render()};box.prepend(input,done);input.hidden=done.hidden=true;rename.onclick=()=>{input.hidden=done.hidden=false;input.focus()};rename.click()};box.append(rename);
 const feedback=TrailReviews.summary(r);if(feedback)box.append(el('p',feedback,'walk-feedback'));const details=el('details');details.append(el('summary','View record · 查看記錄'),el('p',recordSummary(r)));box.append(details);
 const actions=el('div',undefined,'actions'),edit=el('button','Edit · 編輯','secondary'),del=el('button','Delete · 刪除','secondary');edit.type=del.type='button';
 edit.onclick=()=>{for(const k of ['id',...textKeys,...numberKeys,...reviewKeys])$('#record').elements.namedItem(k).value=r[k]??'';$('#record').elements.namedItem('use').checked=r.use;$('#cancel-edit').hidden=false;$('#save-record').textContent='Save changes · 儲存修改';openRecord();$('#record').elements.route.focus()};
 del.onclick=()=>{const index=state.walks.findIndex(w=>w.id===r.id);if(save({...state,walks:state.walks.filter(w=>w.id!==r.id)})){const undoable=TrailSafety.add({type:'record',record:r,index,label:'已刪除「'+r.route+'」'});chosen.delete(r.id);if($('#record').elements.id.value===r.id)resetRecord();render();message('已刪除記錄。'+(undoable?'可用下方「撤銷」復原。':'未能保存撤銷資料。'))}};
 actions.append(edit,del);box.append(actions);
 if(r.use){const label=el('label',undefined,'check'),c=el('input');c.type='checkbox';c.checked=chosen.has(r.id);c.onchange=()=>{if(c.checked&&chosen.size>=3){c.checked=false;message('Choose up to three walks.／最多選擇三次記錄。');return}c.checked?chosen.add(r.id):chosen.delete(r.id);updateContext()};label.append(c,document.createTextNode('Use for next plan · 用於下次規劃'));box.append(label)}else box.append(el('p','Not selected for future planning／未開放供下次規劃選用','muted'));
 $('#walks').append(box);
 });updateContext();
}
function resetRecord(){window.completingTrip=null;$('#record').reset();TrailSafety.markClean($('#record'));$('#record').elements.id.value='';$('#cancel-edit').hidden=true;$('#save-record').textContent='Save walk · 儲存記錄';if(shotURL)URL.revokeObjectURL(shotURL);shotURL='';$('#shot-preview').hidden=true}
$('#cancel-edit').onclick=()=>{if(TrailSafety.allowFormClose($('#record')))resetRecord()};
$('#record').onsubmit=e=>{e.preventDefault();const raw=Object.fromEntries(new FormData(e.currentTarget));raw.id=raw.id||(window.completingTrip?'trip-'+window.completingTrip:crypto.randomUUID());raw.use=e.currentTarget.elements.namedItem('use').checked;for(const k of numberKeys)raw[k]=raw[k]===''?null:Number(raw[k]);
 try{const r=cleanRecord(raw);if(state.walks.length>=300&&!state.walks.some(x=>x.id===r.id))throw Error('Maximum 300 walks');const walks=state.walks.filter(x=>x.id!==r.id).concat(r);if(save({...state,walks})){if(!r.use)chosen.delete(r.id);if(window.completingTrip){try{const v=TrailTrips.read(),t=v.trips.find(t=>t.id===window.completingTrip);if(t){t.status='completed';t.recordId=r.id;TrailTrips.write(v)}window.completingTrip=null;window.renderUpcoming?.()}catch{message('記錄已儲存，但行程狀態未能更新。')}}resetRecord();closeRecord();render();message('Walk saved.／已儲存徒步記錄。')}}catch{message('Check the date and measurements. Moving hours must not exceed total hours. Maximum 300 walks.／請檢查日期和數據，移動時數不可超過總時數；最多保存300次記錄。')}
};
$('#include-profile').onchange=updateContext;
$('#screenshot').onchange=e=>{if(shotURL)URL.revokeObjectURL(shotURL);$('#shot-preview').hidden=true;const f=e.target.files[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12*1024*1024){message('Choose a PNG, JPEG or WebP image under 12 MB.／請選12 MB以下圖片。');return}shotURL=URL.createObjectURL(f);$('#shot-preview').src=shotURL;$('#shot-preview').hidden=false};
$('#apply').onclick=()=>{if(!$('#context').value)return;try{sessionStorage.setItem(PENDING,JSON.stringify({text:$('#context').value,created:Date.now()}));location.href='./#planner'}catch{message('Browser storage unavailable. Copy the summary manually.／無法暫存，請手動複製摘要。')}};
$('#clear').onclick=()=>{if(!confirm('Delete your entire local profile and all walks? Export a backup first if needed.／刪除此瀏覽器全部檔案與記錄？需要保留請先匯出。'))return;try{const previous=state;localStorage.removeItem(KEY);const undoable=TrailSafety.add({type:'journal',journal:previous,label:'已清除歷史與偏好'});sessionStorage.removeItem(PENDING);state=empty();chosen.clear();$('#profile').reset();$('#include-profile').checked=false;resetRecord();render();TrailSafety.markClean($('#profile'));message('已清除歷史與偏好。'+(undoable?'可用下方「撤銷」復原。':'未能保存撤銷資料。'))}catch{message('Could not delete.／未能刪除。')}};
render();


document.addEventListener('trail-local-restored',e=>{if(e.detail?.target!=='journal')return;try{state=cleanData(JSON.parse(localStorage.getItem(KEY)));for(const [k,v] of Object.entries(state.profile))$('#profile').elements.namedItem(k).value=v;TrailSafety.markClean($('#profile'));render();message('已復原最近操作。')}catch{message('未能重新讀取復原資料。')}});
