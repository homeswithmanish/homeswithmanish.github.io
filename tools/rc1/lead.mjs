// Mount as a same-origin POST /api/lead behind rate limits and bot controls.
// Store FORM_TOKEN and WEBAPP_URL in server-side environment bindings only.
export async function handleLead(request,env,send=fetch) {
  const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
  const error=status=>reply(status,{success:false});
  if(request.method!=='POST') return error(405);
  if(request.headers.get('origin')!==new URL(request.url).origin) return error(403);
  if(request.headers.get('content-type')?.split(';')[0]!=='application/json') return error(415);
  if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(env.WEBAPP_URL) ||
      !env.FORM_TOKEN || env.FORM_TOKEN.length<32) return error(503);
  try {
    const text=await request.text();
    if(text.length>10000) return error(413);
    const p=JSON.parse(text);
    if(!p || !['hero','contact','newsletter'].includes(p.source) ||
       !/^[a-zA-Z0-9][a-zA-Z0-9_-]{15,63}$/.test(p.requestId) || p.token || p.action) return error(400);
    const payload={token:env.FORM_TOKEN};
    for(const k of ['source','email','firstName','lastName','fullName','city','subject','message','interest','phone','guideRequested','requestId'])
      if(typeof p[k]==='string') payload[k]=p[k];
    const signal=AbortSignal.timeout(25000);
    let res=await send(env.WEBAPP_URL,{method:'POST',redirect:'manual',signal,
      headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if([302,303].includes(res.status)) {
      const url=new URL(res.headers.get('location'));
      if(url.origin!=='https://script.googleusercontent.com') return error(502);
      res=await send(url.href,{method:'GET',redirect:'error',signal});
    }
    if(!res.ok || !res.headers.get('content-type')?.includes('application/json')) return error(502);
    const out=await res.json();
    if(out.success!==true || out.stored!==true || out.requestId!==payload.requestId) return error(502);
    return reply(200,{success:true,stored:true,requestId:out.requestId});
  } catch (_) {return error(502);}
}
export function onRequest({request,env}) {return handleLead(request,env);}

// Worker route for the same origin as the site. No secrets in client code.
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/lead') return new Response('Not found', {status:404});
    return handleLead(request, env);
  }
};
