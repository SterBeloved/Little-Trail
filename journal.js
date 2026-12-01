'use strict';
const KEY='little-trail-journal-v1',PENDING='little-trail-history-v1';
const $=s=>document.querySelector(s);
const textKeys=['route','date','effort','source','party','food','gear','recovery'];
const numberKeys=['distance','ascent','hours','moving','heart'];
const bounds={distance:[0,200],ascent:[0,15000],hours:[.1,24],moving:[.1,24],heart:[30,250]};
const limits={route:180,date:10,effort:1,source:10,party:5,food:300,gear:300,recovery:400};
const profileLimits={nickname:60,exercise:180,preferences:300,gear:300,food:200};
function cleanRecord(r){
 if(!r||typeof r!=='object')throw Error('Invalid record');
 const out={id:typeof r.id==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(r.id)?r.id:crypto.randomUUID(),use:r.use===true};
 for(const k of textKeys){if(typeof r[k]!=='string'||r[k].length>limits[k])throw Error('Invalid '+k);out[k]=r[k]}
 if(!out.route.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(out.date)||!Number.isFinite(Date.parse(out.date))||new Date(out.date).toISOString().slice(0,10)!==out.date)throw Error('Invalid date or route');
 if(!['','1','2','3','4','5'].includes(out.effort)||!['self','polar','other'].includes(out.source)||!['solo','group'].includes(out.party))throw Error('Invalid options');
 for(const k of numberKeys){const v=r[k];if(v===null||v===''){out[k]=null;continue}if(typeof v!=='number'||!Number.isFinite(v)||v<bounds[k][0]||v>bounds[k][1])throw Error('Invalid '+k);out[k]=v}
 if(out.moving!==null&&out.hours!==null&&out.moving>out.hours)throw Error('Moving time exceeds total time');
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
function message(s){$('#message').textContent=s}
try{const raw=localStorage.getItem(KEY);if(raw)state=cleanData(JSON.parse(raw))}catch{message('Could not read saved journal. Restore a backup or clear it below.／無法讀取檔案，請還原備份或清除資料。')}
function save(next){try{localStorage.setItem(KEY,JSON.stringify(next));state=next;try{sessionStorage.removeItem(PENDING)}catch{}return true}catch{message('Could not save. Browser storage may be unavailable or full. Export a backup first.／儲存失敗，請先匯出備份並檢查瀏覽器儲存空間。');return false}}
for(const [k,v] of Object.entries(state.profile))$('#profile').elements.namedItem(k).value=v;
$('#profile').onsubmit=e=>{e.preventDefault();const profile=Object.fromEntries(new FormData(e.currentTarget));if(save({...state,profile})){updateContext();message('Profile saved on this browser.／已在此瀏覽器儲存檔案。')}};
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function recordSummary(r,privateNotes=true){
 const parts=[r.date+' · '+r.route,'Source／來源: '+({self:'Self-reported／本人填寫',polar:'Polar screenshot, manually checked／Polar 截圖人工確認',other:'Device, manually checked／裝置人工確認'}[r.source])];
 const metrics=[];for(const [k,label,unit] of [['distance','Distance／距離','km'],['ascent','Ascent／爬升','m'],['hours','Total incl. breaks／總時數含休息','h'],['moving','Moving／移動','h']])if(r[k]!==null)metrics.push(label+': '+r[k]+unit);
 if(r.effort)metrics.push('Effort／吃力程度: '+r.effort+'/5');parts.push(metrics.join(' · ')||'No measurements／暫無數據');
 if(privateNotes){if(r.heart!==null)parts.push('Average heart rate／平均心率: '+r.heart);for(const k of ['food','gear','recovery'])if(r[k])parts.push(({food:'Food & water／路餐飲水',gear:'Gear／裝備',recovery:'Body & recovery／身體及恢復'}[k])+': '+r[k])}return parts.join('\n');
}
function updateContext(){
 const parts=['DAY HIKE ONLY. Historical records are user-confirmed references, not a fitness diagnosis. Current trip requests override past preferences.／僅規劃一日徒步；歷史記錄為本人確認的參考，本次要求優先。'];
 if($('#include-profile').checked)for(const [k,v] of Object.entries(state.profile))if(k!=='nickname'&&v)parts.push(k+': '+v);
 const selected=state.walks.filter(r=>r.use&&chosen.has(r.id)).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);
 selected.forEach(r=>parts.push(recordSummary(r)));
 const active=selected.length||$('#include-profile').checked&&Object.values(state.profile).some(Boolean);
 const full=parts.join('\n\n');$('#context').value=active?(full.length>850?full.slice(0,850)+'\n[Summary shortened／摘要已縮短]':full):'';$('#apply').disabled=!active;
}
function render(){
 $('#walks').replaceChildren();const sorted=[...state.walks].sort((a,b)=>b.date.localeCompare(a.date));
 $('#totals').textContent=sorted.length+' walks saved · 已記錄 '+sorted.length+' 次徒步';
 if(!sorted.length)$('#walks').append(el('p','Your first walk belongs here.／從第一條徒步記錄開始。'));
 sorted.forEach(r=>{
 const box=el('article',undefined,'walk');box.append(el('h3',r.route),el('p',r.date+' · Private／私人'));
 const details=el('details');details.append(el('summary','View record · 查看記錄'),el('p',recordSummary(r)));box.append(details);
 const actions=el('div',undefined,'actions'),edit=el('button','Edit · 編輯','secondary'),del=el('button','Delete · 刪除','secondary');edit.type=del.type='button';
 edit.onclick=()=>{for(const k of ['id',...textKeys,...numberKeys])$('#record').elements.namedItem(k).value=r[k]??'';$('#record').elements.namedItem('use').checked=r.use;$('#cancel-edit').hidden=false;$('#save-record').textContent='Save changes · 儲存修改';openRecord();$('#record').elements.route.focus()};
 del.onclick=()=>{if(!confirm('Delete this walk?／刪除此記錄？'))return;if(save({...state,walks:state.walks.filter(w=>w.id!==r.id)})){chosen.delete(r.id);if($('#record').elements.id.value===r.id)resetRecord();render();message('Walk deleted.／已刪除記錄。')}};
 actions.append(edit,del);box.append(actions);
 if(r.use){const label=el('label',undefined,'check'),c=el('input');c.type='checkbox';c.checked=chosen.has(r.id);c.onchange=()=>{if(c.checked&&chosen.size>=3){c.checked=false;message('Choose up to three walks.／最多選擇三次記錄。');return}c.checked?chosen.add(r.id):chosen.delete(r.id);updateContext()};label.append(c,document.createTextNode('Use for next plan · 用於下次規劃'));box.append(label)}else box.append(el('p','Not selected for future planning／未開放供下次規劃選用','muted'));
 $('#walks').append(box);
 });updateContext();
}
function resetRecord(){$('#record').reset();$('#record').elements.id.value='';$('#cancel-edit').hidden=true;$('#save-record').textContent='Save walk · 儲存記錄';if(shotURL)URL.revokeObjectURL(shotURL);shotURL='';$('#shot-preview').hidden=true}
$('#cancel-edit').onclick=resetRecord;
$('#record').onsubmit=e=>{e.preventDefault();const raw=Object.fromEntries(new FormData(e.currentTarget));raw.id=raw.id||crypto.randomUUID();raw.use=e.currentTarget.elements.namedItem('use').checked;for(const k of numberKeys)raw[k]=raw[k]===''?null:Number(raw[k]);
 try{const r=cleanRecord(raw);if(state.walks.length>=300&&!state.walks.some(x=>x.id===r.id))throw Error('Maximum 300 walks');if(!confirm('Save these checked values? Blank measurements remain unknown.／確認儲存已核對的數據？空白數值會保留為未知。'))return;const walks=state.walks.filter(x=>x.id!==r.id).concat(r);if(save({...state,walks})){if(!r.use)chosen.delete(r.id);resetRecord();closeRecord();render();message('Walk saved.／已儲存徒步記錄。')}}catch{message('Check the date and measurements. Moving hours must not exceed total hours. Maximum 300 walks.／請檢查日期和數據，移動時數不可超過總時數；最多保存300次記錄。')}
};
$('#include-profile').onchange=updateContext;
$('#screenshot').onchange=e=>{if(shotURL)URL.revokeObjectURL(shotURL);$('#shot-preview').hidden=true;const f=e.target.files[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>12*1024*1024){message('Choose a PNG, JPEG or WebP image under 12 MB.／請選12 MB以下圖片。');return}shotURL=URL.createObjectURL(f);$('#shot-preview').src=shotURL;$('#shot-preview').hidden=false};
$('#apply').onclick=()=>{if(!$('#context').value)return;try{sessionStorage.setItem(PENDING,JSON.stringify({text:$('#context').value,created:Date.now()}));location.href='./#planner'}catch{message('Browser storage unavailable. Copy the summary manually.／無法暫存，請手動複製摘要。')}};
$('#export').onclick=()=>{const a=el('a');const url=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.href=url;a.download='little-trail-journal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('#import').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>2000000)throw Error('Too large');const next=cleanData(JSON.parse(await f.text()));if(!confirm('Replace this journal with '+next.walks.length+' walks from the backup?／以備份取代目前檔案？共'+next.walks.length+'次記錄。'))return;if(save(next)){sessionStorage.removeItem(PENDING);chosen.clear();for(const [k,v] of Object.entries(state.profile))$('#profile').elements.namedItem(k).value=v;resetRecord();render();message('Backup restored.／已還原備份。')}}catch{message('Could not restore this backup. Existing records were kept.／未能還原備份，原有記錄已保留。')}finally{e.target.value=''}};
$('#clear').onclick=()=>{if(!confirm('Delete your entire local profile and all walks? Export a backup first if needed.／刪除此瀏覽器全部檔案與記錄？需要保留請先匯出。'))return;try{localStorage.removeItem(KEY);sessionStorage.removeItem(PENDING);state=empty();chosen.clear();$('#profile').reset();$('#include-profile').checked=false;resetRecord();render();message('Local journal deleted.／已刪除本機檔案。')}catch{message('Could not delete.／未能刪除。')}};
render();

