const fields = {
  hero: ['firstName','lastName','phone','city','interest'],
  contact: ['fullName','subject','message'],
  newsletter: []
}
function normalize(input) {
  if (!input || !Object.hasOwn(fields,input.source) || typeof input.source !== 'string') return
  const {source, id} = input
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(id)) return
  const data = {source}
  for (const key of ['email',...fields[source],...(source==='contact'?['phone','guideRequested']:source==='newsletter'?['firstName']:[])]) {
    const val = input[key] ?? ''
    if (typeof val !== 'string' || val.length > (key==='message'?4000:254) || val.includes('\0')) return
    data[key] = val.trim()
    if (!data[key] && (key==='email'||fields[source].includes(key))) return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return
  data.email = data.email.toLowerCase()
  if (source==='newsletter') {
    if (input.consent !== true) return
    data.consent = 'monthly-report-v1'
  }
  if (source==='contact' && data.subject!=='Free Guide Request') data.guideRequested=''
  return {id,data}
}

function reply(status, body={success:false}) {
  return Response.json(body,{status,headers:{'Cache-Control':'no-store'}})
}

async function capture(req,env) {
  const url = new URL(req.url)
  if (url.pathname!=='/api/lead') return reply(404)
  if (req.method!=='POST') return reply(405)
  if (req.headers.get('Origin')!==url.origin) return reply(403)
  if (req.headers.get('Content-Type')?.split(';')[0].trim()!=='application/json') return reply(415)
  if (!req.body || Number(req.headers.get('Content-Length'))>16384) return reply(413)
  const reader=req.body.getReader()
  const bytes=new Uint8Array(16384)
  let size=0
  while (true) {
    const {value,done}=await reader.read()
    if (done) break
    if (size+value.length>bytes.length) return reply(413)
    bytes.set(value,size)
    size+=value.length
  }
  let item
  try { item=normalize(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,size)))) }
  catch { return reply(400) }
  if (!item) return reply(422)
  const {id,data}=item
  const payload=JSON.stringify(data)
  const [write,read]=await env.DB.batch([
    env.DB.prepare('INSERT INTO receipts VALUES(?,?,?) ON CONFLICT(id) DO NOTHING').bind(id,payload,Date.now()),
    env.DB.prepare('SELECT payload FROM receipts WHERE id=?').bind(id)
  ])
  if (!write.success || !read.success || !read.results.length) return reply(503)
  if (read.results[0].payload!==payload) return reply(409)
  // Never expose existing membership or reactivate an opted-out address.
  return reply(200,{success:true,stored:true,id,source:data.source})
}

async function deliver(row,env) {
  const data=JSON.parse(row.payload)
  const label=data.source+' receipt '+row.id
  const telegram=row.sink==='telegram'
  const url=telegram ? 'https://api.telegram.org/bot'+env.BOT_TOKEN+'/sendMessage' : env.BRIDGE_URL
  const body=telegram ? {chat_id:env.CHAT_ID,text:label} :
    {key:env.BRIDGE_KEY,id:row.id,created:row.created,sink:row.sink,data}
  if (telegram ? !env.BOT_TOKEN||!env.CHAT_ID :
      !env.BRIDGE_KEY || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) throw Error()
  const res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify(body),redirect:'manual',signal:AbortSignal.timeout(10000)})
  let final=res
  if (!telegram && [302,303].includes(res.status)) {
    const location=new URL(res.headers.get('Location'))
    if (location.origin!=='https://script.googleusercontent.com') throw Error()
    final=await fetch(location,{redirect:'error',signal:AbortSignal.timeout(10000)})
  }
  if (!final.ok) throw Error()
  const ack=await final.json()
  if (telegram ? ack.ok!==true : ack.success!==true||ack.id!==row.id||ack.sink!==row.sink) throw Error()
}

export async function drain(env) {
  const query=(sql,...args)=>env.DB.prepare(sql).bind(...args)
  for (let i=0;i<9;i++) {
    const now=Date.now()
    const row=await query('SELECT d.*,r.payload,r.created FROM deliveries d JOIN receipts r USING(id) WHERE done IS NULL AND due<=? ORDER BY due LIMIT 1',now).first()
    if (!row) break
    const lock=await query('UPDATE deliveries SET attempts=attempts+1,due=? WHERE id=? AND sink=? AND done IS NULL AND attempts=? AND due<=?',
      now+120000,row.id,row.sink,row.attempts,now).run()
    if (lock.meta.changes!==1) continue
    let done=null
    try { await deliver(row,env); done=Date.now() }
    catch { console.error('Delivery pending',row.id,row.sink,row.attempts+1) }
    await query('UPDATE deliveries SET done=?,due=? WHERE id=? AND sink=? AND attempts=?',
      done,Date.now()+60000*2**Math.min(row.attempts,8),row.id,row.sink,row.attempts+1).run()
  }
}
export default {
  async fetch(req,env) {
    try { return await capture(req,env) } catch { return reply(503) }
  },
  async scheduled(event,env) { await drain(env) }
}
