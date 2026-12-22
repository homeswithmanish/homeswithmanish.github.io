const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const lead = require('../js/lead-capture.js');
const id = '1f78b203-2725-41e5-81d8-13337ff28681';
const id2 = '2f78b203-2725-41e5-81d8-13337ff28681';
const root = path.resolve(__dirname, '..');
const payload = (fields, source='hero', requestId=id) => lead.payload(fields,source,'?utm_source=instagram&utm_medium=social&utm_campaign=true_monthly_cost&email=private@example.test',requestId);
test('only allowlisted campaign tags enter the request',()=>{
  assert.deepEqual(lead.attribution('?utm_source=instagram&utm_medium=social&utm_campaign=private@example.test'),{utm_source:'instagram',utm_medium:'social'});
  assert.equal(payload({email:'x@example.test'}).utm_campaign,'true_monthly_cost');
  assert.equal(payload({email:'x@example.test'}).email,'x@example.test');
});
test('confirmed receipt, opaque response, mismatched id and rejected receipt',async()=>{
  const data=payload({firstName:'Test',email:'qa@example.test'});
  const result=await lead.submit('https://example.test',data,async(url,opts)=>{
    assert.equal(opts.mode,'cors');
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.headers['Content-Type'],'text/plain;charset=UTF-8');
    assert.deepEqual(JSON.parse(opts.body),data);
    return {ok:true,type:'cors',json:async()=>({success:true,requestId:id})};
  });
  assert.equal(result.success,true);
  for(const response of [
    {ok:false,type:'opaque'}, {ok:true,type:'opaque'}, {ok:true,json:async()=>({success:false,requestId:id})},
    {ok:true,json:async()=>({success:true,requestId:id2})}, {ok:true,json:async()=>({success:true})}
  ])await assert.rejects(lead.submit('https://example.test',data,async()=>response));
});
function mockBackend(){
  const rows=[['Timestamp','First Name','Last Name','Email','Phone','City','Interest','Source','Message','Status','Notes']];
  let notificationCount=0, newsletterCount=0, newsletterStatus=true;
  function read(row,col,n,m) {return Array.from({length:n},(_,i)=>Array.from({length:m},(_,j)=>rows[row-1+i]?.[col-1+j]??''))}
  const sheet={
    getMaxColumns:()=>26,getLastRow:()=>rows.length,
    appendRow:r=>rows.push(Array.from(r)),
    getRange(row,col,n=1,m=1){return {
      getValues:()=>read(row,col,n,m),getValue:()=>read(row,col,1,1)[0][0],
      setValues:v=>{for(let i=0;i<n;i++){rows[row-1+i]??=[];for(let j=0;j<m;j++)rows[row-1+i][col-1+j]=v[i][j]}},
      createTextFinder:str=>({matchEntireCell:()=>({findNext:()=>{const i=rows.findIndex((r,k)=>k>=row-1&&r[col-1]===str);return i<0?null:{getRow:()=>i+1}}})})
    }}
  };
  const context=vm.createContext({Logger:{log(){}},SpreadsheetApp:{flush(){}},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},ContentService:{MimeType:{JSON:'json'},createTextOutput:value=>({setMimeType:()=>JSON.parse(value)})}});
  vm.runInContext(fs.readFileSync(path.join(root,'Google_Sheets_Backend.js'),'utf8'),context);
  Object.assign(context,{getSheet:()=>sheet,rateLimitCheck:()=>({limited:false}),sendNotificationEmail:()=>{notificationCount++},sendGuideEmail:()=>{},addNewsletterSubscriber:()=>{newsletterCount++;return newsletterStatus}});
  return {post:data=>context.doPost({postData:{contents:JSON.stringify(data)}}),rows,notices:()=>notificationCount,subscribers:()=>newsletterCount,suppress:()=>{newsletterStatus=false}};
}
test('contact names and subject are mapped; retry is idempotent and campaign is stored',()=>{
  const b=mockBackend();
  const contact=payload({fullName:'QA Example',email:'qa@example.test',subject:'Selling',timeline:'0-30 days',message:'=1+1'},'contact');
  assert.equal(b.post(contact).success,true);
  assert.equal(b.post(contact).success,true);
  assert.equal(b.rows.length,2);
  assert.equal(b.notices(),1);
  assert.equal(b.rows[1][1],'QA');assert.equal(b.rows[1][2],'Example');
  assert.equal(b.rows[1][6],'Selling');assert.equal(b.rows[1][8],"'=1+1");
  assert.equal(b.rows[1][11],id);assert.equal(b.rows[1][14],'true_monthly_cost');
  assert.equal(b.rows[1][15],'0-30 days');
  assert.equal(b.post({...contact,email:'different@example.test'}).success,false);
});
test('reject honeypot, malformed id, missing contact name and invalid addresses',()=>{
  const b=mockBackend(),fields={firstName:'QA',email:'qa@example.test'};
  for(const data of [payload({...fields,companyWebsite:'bot'}),payload(fields,'hero','bad'),payload({email:'qa@example.test'},'contact'),payload({...fields,email:'bad'})])assert.equal(b.post(data).success,false);
  assert.equal(b.rows.length,1);assert.equal(b.notices(),0);
});
test('newsletter accepts email-only consent and does not silently resubscribe',()=>{
  const b=mockBackend();
  assert.equal(b.post(payload({email:'qa@example.test'},'newsletter')).success,false);
  const data=payload({email:'qa@example.test',newsletterConsent:'newsletter-v1'},'newsletter');
  assert.equal(b.post(data).success,true);
  assert.equal(b.rows[1][16],'newsletter-v1');
  assert.equal(b.subscribers(),1);
  b.suppress();
  assert.equal(b.post(payload({email:'suppressed@example.test',newsletterConsent:'newsletter-v1'},'newsletter',id2)).success,false);
  assert.equal(b.rows.length,2);
});
test('homepage offers optional contact phone and separates a newsletter opt-in',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
  assert.match(html,/name="phone" placeholder="Phone \(optional\)"/);
  assert.match(html,/name="newsletterConsent" value="newsletter-v1" required/);
  assert.doesNotMatch(html,/mode: 'no-cors'/);
});

test('open house uses the same acknowledgement and requires email for delivery',()=>{
 const b=mockBackend();
 assert.equal(b.post(payload({firstName:'QA',email:'qa@example.test',interest:'Open House'},'openhouse')).success,true);
 const html=fs.readFileSync(path.join(root,'openhouse/index.html'),'utf8');
 assert.match(html,/HWMLeadCapture\.submit\(SCRIPT_URL,data\)/);
 assert.match(html,/name="email" placeholder="Email" required/);
 assert.doesNotMatch(html,/mode:'no-cors'/);
});

/* Local transport integration. This exercises the real lead client, the production
 * handler under isolated Google-service mocks, and an Apps Script-like redirect.
 * Node fetch does not enforce browser CORS: the actual deployed web app still
 * requires a browser-based staging smoke test before release. No real Google
 * account, endpoint, mail transport or spreadsheet is accessed by this test. */
const http = require('node:http');
async function localServer(handler) {
  const server = http.createServer(handler);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return {
    url: 'http://127.0.0.1:' + server.address().port,
    close: () => new Promise((resolve, reject) => {
      server.close(err => err ? reject(err) : resolve());
      server.closeAllConnections();
    })
  };
}
test('local HTTP redirect integration: accepted receipt, retry, rejection and response failure', async () => {
  const b = mockBackend();
  const receipts = new Map();
  let responseMode = 'valid';
  let submissions = 0;
  let redirects = 0;
  const destination = await localServer((req, res) => {
    redirects++;
    const token = new URL(req.url, 'http://localhost').searchParams.get('receipt');
    const entry = receipts.get(token);
    if (req.method !== 'GET' || !entry) {
      res.writeHead(404).end();
      return;
    }
    receipts.delete(token);
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (entry.mode === 'unavailable') {
      res.writeHead(503).end('Temporarily unavailable');
      return;
    }
    res.setHeader('Content-Type', 'application/json');
    if (entry.mode === 'invalid-json') {
      res.end('<html>Sign-in required</html>');
      return;
    }
    res.end(JSON.stringify(entry.mode === 'wrong-id' ?
      { ...entry.result, requestId: id2 } : entry.result));
  });
  let gateway;
  try {
    gateway = await localServer(async (req, res) => {
      if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('text/plain')) {
        res.writeHead(405).end();
        return;
      }
      try {
        let input = '';
        for await (const chunk of req) input += chunk;
        const fields = JSON.parse(input);
        if (!/^[^@]+@example\.test$/.test(fields.email || '')) {
          res.writeHead(400).end();
          return;
        }
        const result = b.post(fields);
        const token = String(++submissions);
        receipts.set(token, { result, mode: responseMode });
        res.writeHead(302, {
          Location: destination.url + '/receipt?receipt=' + token,
          'Access-Control-Allow-Origin': '*'
        }).end();
      } catch {
        res.writeHead(400).end();
      }
    });
    const valid = payload({firstName:'QA',email:'transport@example.test',interest:'Buying'});
    assert.equal((await lead.submit(gateway.url, valid)).requestId, id);
    assert.equal(b.rows.length, 2);
    assert.equal(b.rows[1][11], id);
    assert.equal(b.rows[1][14], 'true_monthly_cost');
    assert.equal(b.notices(), 1);
    // A response failure can occur after persistence. Retrying the same UUID
    // must not append a second row or trigger another notification.
    for (const mode of ['wrong-id','invalid-json','unavailable']) {
      responseMode = mode;
      await assert.rejects(lead.submit(gateway.url, valid));
      assert.equal(b.rows.length, 2);
      assert.equal(b.notices(), 1);
    }
    responseMode = 'valid';
    assert.equal((await lead.submit(gateway.url, valid)).requestId, id);
    assert.equal(b.rows.length, 2);
    assert.equal(b.notices(), 1);
    await assert.rejects(lead.submit(gateway.url,
      payload({firstName:'QA',email:'bot@example.test',companyWebsite:'bot'},'hero',id2)));
    assert.equal(b.rows.length, 2);
    assert.equal(b.notices(), 1);
    assert.equal(submissions, 6);
    assert.equal(redirects, 6);
  } finally {
    if (gateway) await gateway.close();
    await destination.close();
  }
});

test('staging build excludes production identifiers and restricts access to synthetic fixtures',()=>{
  const source=fs.readFileSync(path.join(root,'Google_Sheets_Backend.js'),'utf8');
  const stage=require('../tools/build-lead-staging.cjs').buildSource(source);
  const prodId=source.match(/const SHEET_ID = '([^']+)'/)[1];
  assert.equal(stage.includes(prodId),false);
  assert.doesNotMatch(stage,/MailApp|GmailApp|UrlFetchApp|handleMarketDomPost|NOTIFICATION_EMAIL|isValidApiKey\(/);
  const props={QA_TOKEN:'test-only-token',QA_SHEET_ID:'fake-id',QA_MARKER:'qa-only-marker'};
  let opens=0, accepted=0, marker='wrong';
  const ctx=vm.createContext({
    PropertiesService:{getScriptProperties:()=>({getProperty:key=>props[key]||null})},
    SpreadsheetApp:{openById:()=>{opens++;return {
      getName:()=> 'HWM QA - synthetic leads only',
      getSheetByName:name=>name==='__HWM_QA_ONLY'?{getRange:()=>({getValue:()=>marker})}:null
    }}},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:value=>({setMimeType:()=>JSON.parse(value)})}
  });
  vm.runInContext(stage,ctx);
  ctx.receiveQaLead=e=>{accepted++;assert.equal(JSON.parse(e.postData.contents).qaToken,undefined);return {success:true}};
  const fixture={...payload({firstName:'QA',email:'qa1@example.test'}),qaToken:props.QA_TOKEN};
  const submit=d=>ctx.doPost({postData:{contents:JSON.stringify(d)}});
  assert.equal(ctx.doGet().success,false);
  for(const data of [
    {...fixture,qaToken:'wrong'}, {...fixture,email:'not-a-test@example.com'},
    {...fixture,phone:'123'}, {...fixture,action:'marketdom'}, {...fixture,protocol:'old'}
  ]) assert.equal(submit(data).success,false);
  assert.equal(opens,0);
  assert.equal(submit(fixture).success,false);
  assert.equal(opens,1);
  assert.equal(accepted,0);
  marker=props.QA_MARKER;
  assert.equal(submit(fixture).success,true);
  assert.equal(accepted,1);
});
