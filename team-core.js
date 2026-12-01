(function(root){
 const KEY='little-trail-team-identities-v1';
 function read(){const v=JSON.parse(localStorage.getItem(KEY)||'[]');if(!Array.isArray(v)||v.length>30)throw Error('隊伍身份資料無效');return v}
 function save(rows){localStorage.setItem(KEY,JSON.stringify(rows));document.dispatchEvent(new Event('trail-teams-update'))}
 function credential(v){if(!v||typeof v.team_id!=='string'||!/^[a-f0-9-]{36}$/.test(v.team_id)||typeof v.token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(v.token))throw Error('身份備份格式不正確');return {team_id:v.team_id,token:v.token,name:typeof v.name==='string'?v.name.slice(0,80):'',unread:0}}
 function add(row){const rows=read(),i=rows.findIndex(x=>x.team_id===row.team_id);if(i>=0)rows[i]={...rows[i],...row};else{if(rows.length>=30)throw Error('最多保留30個隊伍身份');rows.push(row)}save(rows)}
 const base=()=>((root.PLANNER_CONFIG||{}).endpoint||'').replace(/\/run\/?$/,'');
 async function request(path,{token,method='GET',body}={}){if(!base())throw Error('團隊服務尚未設定');const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000);try{const r=await fetch(base()+path,{method,headers:{...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:abort.signal,cache:'no-store'});let data;try{data=await r.json()}catch{throw Error('團隊服務尚未啟用或暫時無法連接')}if(!r.ok){const e=Error(data.error||'未能完成操作');e.status=r.status;throw e}return data}catch(e){if(e.name==='AbortError')throw Error('連線逾時，請重試；已提交的操作不會重複建立');throw e}finally{clearTimeout(timer)}}
 function token(){const bytes=crypto.getRandomValues(new Uint8Array(32));return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
 function badge(){let count=0;try{count=read().reduce((n,t)=>n+(t.unread||0),0)}catch{}document.querySelectorAll('.team-badge').forEach(n=>{n.hidden=count===0;n.textContent=count>99?'99+':String(count)});return count}
 async function refreshBadges(){if(document.hidden)return;let rows;try{rows=read()}catch{return}for(const row of rows){try{const d=await request('/teams/'+row.team_id,{token:row.token});const current=read().find(t=>t.team_id===row.team_id);if(current)add({...current,name:d.team.name,unread:d.unread})}catch{/* preserve last known unread count while offline */}}badge()}
 root.TrailTeams={read,save,credential,add,request,token,badge,refreshBadges};document.addEventListener('trail-teams-update',badge);badge();
 if(!location.pathname.endsWith('teams.html')){refreshBadges();setInterval(refreshBadges,45000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshBadges()})}
})(window);
