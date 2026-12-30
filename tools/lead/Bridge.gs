// Separate Apps Script project. Set BRIDGE_KEY, SHEET_ID and OWNER_EMAIL in Script Properties.
function doPost(e) {
  const props = PropertiesService.getScriptProperties()
  const lock = LockService.getScriptLock()
  const json = obj => ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
  try {
    const {key,id,data,created,sink} = JSON.parse(e.postData.contents)
    if (!key || key !== props.getProperty('BRIDGE_KEY') || !/^[a-f0-9-]{36}$/.test(id)) throw Error()
    lock.waitLock(5000)
    const newsletter = data.source === 'newsletter'
    if (sink === 'sheet') {
      const sheet = SpreadsheetApp.openById(props.getProperty('SHEET_ID')).getSheetByName(newsletter?'Newsletter':'Leads')
      const expected = (newsletter ? 'Email|First Name|Last Name|Subscribed Date|Status|Receipt' :
        'Timestamp|First Name|Last Name|Email|Phone|City|Interest|Source|Message|Status|Notes|Receipt|Notification|Guide|Guide delivery').split('|')
      if (sheet.getRange(1,1,1,expected.length).getValues()[0].join('|') !== expected.join('|')) throw Error()
      const rows = sheet.getLastRow()-1
      const values = col => rows ? sheet.getRange(2,col,rows,1).getValues().flat() : []
      const exists = values(expected.indexOf('Receipt')+1).includes(id)
      const known = newsletter && values(1).some(x=>String(x).trim().toLowerCase()===data.email)
      if (!exists && !known) {
        const names = (data.fullName||'').split(/\s+/)
        const first = data.firstName || names.shift()
        const row = newsletter ? [data.email,data.firstName||'','',new Date(created),'Subscribed',id] :
          [new Date(created),first,data.lastName||names.join(' '),data.email,data.phone,data.city||'',
           data.interest||data.subject,data.source,data.message||'','New','',id,'',data.guideRequested||'','']
        sheet.appendRow(row.map(x=>typeof x==='string' && /^[=+@-]/.test(x) ? "'"+x : x))
        SpreadsheetApp.flush()
      }
    } else if (sink === 'email') {
      const marker='sent.'+id
      if (!props.getProperty(marker)) {
        MailApp.sendEmail(props.getProperty('OWNER_EMAIL'),'Website '+data.source+' request',
          'Receipt '+id+'\n'+JSON.stringify(data,null,2))
        props.setProperty(marker,String(Date.now()))
      }
    } else throw Error()
    return json({success:true,id,sink})
  } catch (_) { return json({success:false}) }
  finally { if (lock.hasLock()) lock.releaseLock() }
}
