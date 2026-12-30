import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import worker,{drain} from '../tools/lead/worker.mjs'

const readFile=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8')
function setup(){
  const db=new DatabaseSync(':memory:')
  db.exec(readFile('tools/lead/schema.sql'))
  const DB={
    prepare:sql=>({bind:(...args)=>{
      const stmt=db.prepare(sql)
      return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)}),
        all:()=>({success:true,results:stmt.all(...args)})}
    }}),
    batch:stmts=>{
      db.exec('BEGIN')
      try {const rows=stmts.map(s=>s.all());db.exec('COMMIT');return rows}
      catch(e){db.exec('ROLLBACK');throw e}
    }
  }
  const post=(data,origin='https://example.invalid')=>worker.fetch(new Request('https://example.invalid/api/lead',{
    method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(data)
  }),{DB})
  return {DB,db,post,count:name=>db.prepare('SELECT count(*) n FROM '+name).get().n}
}
const contact={id:crypto.randomUUID(),email:'A@example.invalid',fullName:'A B',source:'contact',subject:'Selling',message:'Hi'}
const signup={id:crypto.randomUUID(),source:'newsletter',email:contact.email,consent:true}

test('same receipt retries once, changed data conflicts, no implicit subscription',async()=>{
  const {post,count}=setup()
  for(const status of [200,200]) assert.equal((await post(contact)).status,status)
  assert.equal((await post({...contact,message:'different'})).status,409)
  assert.equal(count('deliveries'),3)
  assert.equal(count('subscriptions'),0)
})
test('membership deduplicates normalized email and preserves suppression',async()=>{
  const {post,count,db}=setup()
  assert.equal((await post(signup)).status,200)
  db.exec("UPDATE subscriptions SET status='suppressed'")
  assert.equal((await post({...signup,id:crypto.randomUUID(),email:signup.email.toLowerCase()})).status,200)
  assert.equal(count('subscriptions'),1)
  assert.equal(count('deliveries'),3)
  assert.equal(db.prepare('SELECT status FROM subscriptions').get().status,'suppressed')
})
test('invalid or cross-origin requests write nothing',async()=>{
  const {post,count}=setup()
  for(const bad of [{...signup,consent:false},{...contact,email:'x'},{...contact,fullName:''},{...contact,message:'a'.repeat(5000)}])
    assert.equal((await post(bad)).status,422)
  assert.equal((await post(contact,'https://other.invalid')).status,403)
  assert.equal((await post({...contact,message:'x'.repeat(17000)})).status,413)
  assert.equal(count('receipts'),0)
})
test('outbox failure prevents acknowledgement and rolls back',async()=>{
  const {post,count,db}=setup()
  db.exec("CREATE TRIGGER fail BEFORE INSERT ON deliveries BEGIN SELECT RAISE(ABORT,'down'); END")
  assert.equal((await post(signup)).status,503)
  assert.equal(count('receipts'),0)
  assert.equal(count('subscriptions'),0)
})

  async function submit(fields, source, respond) {
    const out = { gtag: 0, reset: 0, status: { className: '', textContent: '', links: [], classList: { add(c) { out.status.className += ' ' + c; } }, setAttribute() {}, append(...n) { out.status.links.push(...n); } } };
    const button = { textContent: 'Send message', disabled: false };
    let handler;
    const form = { getAttribute: (k) => ({ 'data-lead': source, 'data-endpoint': 'https://example.invalid/x', 'data-success': 'Saved.' })[k],
      querySelector: (q) => (q.includes('status') ? out.status : button), addEventListener: (_, f) => { handler = f; }, reset() { out.reset++; } };
    vm.runInNewContext(readFile('js/lead-form.js'), { document: { querySelectorAll: () => [form], createElement: () => ({}) },
      crypto, TextEncoder, AbortController, setTimeout, clearTimeout, FormData: class { constructor() { return new Map(Object.entries(fields)); } }, Promise, JSON, Error, encodeURIComponent,
      gtag: () => out.gtag++, fetch: async (u, o) => { out.url=u; out.request = o; return respond(o); } });
    await handler({ preventDefault() {} });
    await new Promise((r) => setTimeout(r, 20));
    out.button = button;
    return out;
  }

test('redesign browser to Worker to database, including email-only signup',async()=>{
  const {post,count}=setup()
  for(const [fields,source] of [[contact,'contact'],[{email:signup.email,consent:'on'},'newsletter']]){
    const r=await submit(fields,source,o=>post(JSON.parse(o.body)))
    assert.equal(r.url,'/api/lead')
    assert.equal(r.reset,1)
    assert.equal(r.gtag,1)
  }
  assert.equal(count('subscriptions'),1)
  assert.equal(count('receipts'),2)
})
test('no analytics or reset after opaque, mismatched, uncommitted or HTML replies',async()=>{
  for(const response of [{type:'opaque'}, {ok:true,json:async()=>({...contact,success:true,stored:true})},
    {ok:true,json:async()=>({success:true})},new Response('<html>'),new Response('',{status:403})]){
    const r=await submit(contact,'contact',()=>response)
    assert.equal(r.reset+r.gtag,0)
    assert.equal(r.button.disabled,false)
    assert.equal(r.status.links.length,4)
  }
})
test('bridge outage leaves only failed sink pending and never resends successful work',async t=>{
  const {post,db,DB}=setup()
  await post(contact)
  const calls=[]
  t.mock.method(console,'error',()=>{})
  t.mock.method(globalThis,'fetch',async (url,opt)=>{
    const b=JSON.parse(opt.body)
    calls.push(b.sink||'telegram')
    if(b.sink==='sheet'&&calls.length<=3)return new Response('',{status:403})
    return Response.json({success:true,ok:true,id:b.id,sink:b.sink})
  })
  const env={DB,BRIDGE_URL:'https://script.google.com/macros/s/offline/exec',BRIDGE_KEY:'offline',BOT_TOKEN:'offline',CHAT_ID:'test'}
  await drain(env)
  assert.equal(db.prepare('SELECT sink FROM deliveries WHERE done IS NULL').get().sink,'sheet')
  db.exec('UPDATE deliveries SET due=0')
  await drain(env)
  assert.deepEqual(calls.sort(),['email','sheet','sheet','telegram'])
})

test('lost response reuses receipt and preserves the message',async()=>{
  const {post,count}=setup()
  const store=new Map()
  const context={crypto,TextEncoder,setTimeout,clearTimeout,AbortController,
    sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
    document:{querySelectorAll:()=>[]},fetch:async(_,opt)=>{await post(JSON.parse(opt.body));throw Error('timeout')}}
  const source=readFile('js/lead-form.js').replace('  function payload','  globalThis.send=submitReceipt; function payload')
  vm.runInNewContext(source,context)
  await assert.rejects(context.send(contact))
  context.fetch=(_,opt)=>post(JSON.parse(opt.body))
  vm.runInNewContext(source,context)
  await context.send(contact)
  assert.equal(count('receipts'),1)
  assert.equal(store.size,0)
})

test('Apps Script bridge authenticates and deduplicates both sheets and owner mail',()=>{
  const leads=[['Timestamp','First Name','Last Name','Email','Phone','City','Interest','Source','Message','Status','Notes','Receipt','Notification','Guide','Guide delivery']]
  const members=[['Email','First Name','Last Name','Subscribed Date','Status','Receipt']]
  const props=new Map([['BRIDGE_KEY','offline']])
  let sent=0
  const ctx={PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v)})},
    ContentService:{MimeType:{JSON:1},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})},
    LockService:{getScriptLock:()=>({waitLock(){},hasLock:()=>true,releaseLock(){}})},
    MailApp:{sendEmail(){sent++}},SpreadsheetApp:{flush(){},openById:()=>({getSheetByName:name=>{
      const rows=name==='Newsletter'?members:leads
      return {getLastRow:()=>rows.length,appendRow:r=>rows.push(r),
        getRange:(i,j,n,m=1)=>({getValues:()=>rows.slice(i-1,i-1+n).map(r=>r.slice(j-1,j-1+m))})}
    }})}}
  vm.runInNewContext(readFile('tools/lead/Bridge.gs'),ctx)
  function send(data,sink,key='offline'){
    return ctx.doPost({postData:{contents:JSON.stringify({id:data.id,created:0,data,sink,key})}}).success
  }
  assert.equal(send(contact,'sheet','wrong'),false)
  for(let i=0;i<2;i++){
    assert.ok(send({...contact,message:'=1+1'},'sheet'))
    assert.ok(send(signup,'sheet'))
    assert.ok(send(contact,'email'))
  }
  assert.equal(sent,1)
  assert.equal(members.length,2)
  assert.equal(leads.length,2)
  assert.equal(leads[1][8],"'=1+1")
  assert.deepEqual(Array.from(leads[1].slice(1,3)),['A','B'])
})
