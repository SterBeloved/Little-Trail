import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from './worker.js';
const origin='https://sterbeloved.github.io';
function database(){const db=new DatabaseSync(':memory:');db.exec(readFileSync(new URL('./teams-schema.sql',import.meta.url),'utf8'));const wrapper={prepare(sql){return {args:[],bind(...args){this.args=args;return this},async first(){return db.prepare(sql).get(...this.args)||null},async all(){return {results:db.prepare(sql).all(...this.args)}},async run(){return {meta:db.prepare(sql).run(...this.args)}},sql}},async batch(statements){db.exec('BEGIN');try{for(const s of statements)db.prepare(s.sql).run(...s.args);db.exec('COMMIT')}catch(e){db.exec('ROLLBACK');throw e}}};return wrapper}
const token=()=>Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64url');
function client(env){return async(path,credential,body,customOrigin=origin)=>{const r=await worker.fetch(new Request('https://api.example.test'+path,{method:body?'POST':'GET',headers:{Origin:customOrigin,...(credential?{Authorization:'Bearer '+credential}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})}),env,{waitUntil(){}});return {status:r.status,data:await r.json()}}}
test('teams: captain and second device share notices; roles and teams remain isolated',async()=>{
 const env={STATS_DB:database(),ALLOWED_ORIGINS:origin},call=client(env),captain=token(),member=token(),stranger=token();
 assert.equal((await call('/teams/health')).status,200);
 let r=await call('/teams/create',captain,{name:'週末隊伍',nickname:'隊長'});assert.equal(r.status,201);const id=r.data.team_id;
 const duplicate=await call('/teams/create',captain,{name:'週末隊伍',nickname:'隊長'});assert.equal(duplicate.data.team_id,id);
 r=await call('/teams/'+id,captain);assert.equal(r.data.me.role,'captain');const code=r.data.team.join_code;assert.match(code,/^[A-HJ-NP-Z2-9]{8}$/);
 assert.equal((await call('/teams/'+id,stranger)).status,403);
 r=await call('/teams/join',member,{code,nickname:'隊員'});assert.equal(r.status,201);
 r=await call('/teams/'+id,member);assert.equal(r.data.members.length,2);assert.equal(r.data.me.role,'member');assert.equal(r.data.team.join_code,undefined);
 const notice={title:'集合更新',body:'明早8:15於車站集合。',request_id:crypto.randomUUID()};
 assert.equal((await call('/teams/'+id+'/notices',member,{...notice,role:'captain'})).status,403);
 assert.equal((await call('/teams/'+id+'/notices',captain,notice)).status,201);
 assert.equal((await call('/teams/'+id+'/notices',captain,notice)).status,201);
 r=await call('/teams/'+id,member);assert.equal(r.data.unread,1);assert.equal(r.data.notices.length,1);assert.equal(r.data.notices[0].body,notice.body);const n=r.data.notices[0].id;
 assert.equal((await call('/teams/'+id+'/read',member,{notice_id:n})).status,200);r=await call('/teams/'+id,member);assert.equal(r.data.unread,0);assert.equal(r.data.notices[0].read_count,1);
 const other=await call('/teams/create',stranger,{name:'另一隊',nickname:'另一位隊長'});assert.equal((await call('/teams/'+other.data.team_id,member)).status,403);
 assert.equal((await call('/teams/'+other.data.team_id+'/read',stranger,{notice_id:n})).status,404);
 assert.equal((await call('/teams/'+id+'/invite',member,{})).status,403);
 assert.equal((await call('/teams/'+id+'/invite',captain,{})).status,200);
 assert.equal((await call('/teams/join',token(),{code,nickname:'遲到隊員'})).status,404);
 assert.equal((await call('/teams/'+id,member)).status,200);
 assert.equal((await call('/teams/'+id+'/leave',member,{})).status,200);
 assert.equal((await call('/teams/'+id,member)).status,403);
});
test('team endpoints reject invalid origin, malformed tokens and bodies; no database fails closed',async()=>{
 const call=client({STATS_DB:database(),ALLOWED_ORIGINS:origin});assert.equal((await call('/teams/create',token(),{name:'Test',nickname:'A'},'https://evil.example')).status,403);assert.equal((await call('/teams/create','fake',{name:'Test',nickname:'A'})).status,401);assert.equal((await call('/teams/create',token(),{name:'',nickname:'A'})).status,400);assert.equal((await call('/teams/join',token(),{code:'123',nickname:'A'})).status,400);assert.equal((await client({ALLOWED_ORIGINS:origin})('/teams/health')).status,503);
});
test('join attempts are bounded independently of planner runs',async()=>{const call=client({STATS_DB:database(),ALLOWED_ORIGINS:origin});for(let i=0;i<12;i++)assert.notEqual((await call('/teams/join',token(),{code:'ABCDEFGH',nickname:'A'})).status,429);assert.equal((await call('/teams/join',token(),{code:'ABCDEFGH',nickname:'A'})).status,429)});
