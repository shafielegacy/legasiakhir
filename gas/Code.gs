const ADMIN='shafielegacykelasmengaji@gmail.com'
function check(ok){if(!ok) throw Error('Ditolak')}
function emailKey(value){
  const s=String(value||'').trim().toLowerCase()
  check(s.length<=254 && /^[a-z0-9][a-z0-9._+-]*@[a-z0-9.-]+\.[a-z]{2,}$/.test(s))
  return s
}
function hex(bytes){return Array.from(bytes).map(x=>(x&255).toString(16).padStart(2,'0')).join('')}
function same(a,b){
  if(!a||a.length!==b.length)return false
  let diff=0
  for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i)
  return !diff
}
// Verify Google RS256 against a fixed JWKS endpoint. Never follow token-supplied URLs.
function claims(token,audience){
  const parts=token.split('.')
  check(parts.length===3 && token.length<5000)
  const decode=s=>Utilities.base64DecodeWebSafe(s)
  const json=s=>JSON.parse(Utilities.newBlob(decode(s)).getDataAsString())
  const header=json(parts[0])
  check(header.alg==='RS256' && header.kid)
  const cache=CacheService.getScriptCache()
  let keys=cache.get('jwks')
  if(!keys){
    keys=UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v3/certs').getContentText()
    cache.put('jwks',keys,600)
  }
  const key=JSON.parse(keys).keys.find(k=>k.kid===header.kid && k.kty==='RSA' && k.e==='AQAB')
  check(key)
  const n=hex(decode(key.n)), sig=hex(decode(parts[2]))
  check(n.length>=512 && sig.length===n.length && sig<n)
  const mod=BigInt('0x'+n), s=BigInt('0x'+sig)
  let x=s
  for(let i=0;i<16;i++)x=x*x%mod
  const digest=hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,parts[0]+'.'+parts[1]))
  const suffix='003031300d060960864801650304020105000420'+digest
  check((x*s%mod).toString(16).padStart(n.length,'0')==='0001'+'f'.repeat(n.length-4-suffix.length)+suffix)
  const c=json(parts[1]), now=Date.now()/1000
  check(['accounts.google.com','https://accounts.google.com'].includes(c.iss) &&
    c.aud===audience && (!c.azp||c.azp===audience) && c.sub && c.email_verified===true &&
    c.exp>now && c.iat<=now+60 && c.iat>now-3600)
  const email=emailKey(c.email)
  check(email.endsWith('@gmail.com')||c.hd)
  return {email,sub:c.sub}
}
function doPost(e){
  let result={ok:false}
  try{
    check(e.postData.contents.length<9000)
    result={ok:true,...handle(JSON.parse(e.postData.contents))}
  }catch(_){}
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON)
}
function handle(q){
  const props=PropertiesService.getScriptProperties(), cfg=props.getProperties()
  const qa=cfg.MODE==='QA'
  check(qa || (cfg.MODE==='LIVE' && cfg.QA_APPROVED==='yes'))
  check(cfg.SECRET && cfg.SECRET.length>=32 && cfg.CLIENT && cfg.SHEET)
  const prefix=qa?'QA_':''
  const mac=s=>hex(Utilities.computeHmacSha256Signature(prefix+s,cfg.SECRET))
  const google=q.token?claims(q.token,cfg.CLIENT):null
  const email=google?google.email:emailKey(q.email)
  const admin=q.action==='admin'
  if(admin)check(google && email===ADMIN && google.sub===cfg.ADMIN_SUB)
  else check(email!==ADMIN && (!qa||email===cfg.TEST_EMAIL))
  const id=mac('identity:'+email)
  const lock=LockService.getScriptLock()
  lock.waitLock(5000)
  try{
    check(props.getProperty('MODE')===cfg.MODE)
    const now=Date.now(), cache=CacheService.getScriptCache()
    const otpKey=prefix+'otp:'+id
    const db=SpreadsheetApp.openById(cfg.SHEET)
    check(db.getName()==='Legasi Akhir 2027')
    const audit=action=>db.getSheetByName(prefix+'Audit').appendRow([new Date(),action,id])
    if(q.action==='send'){
      check(!google)
      const rateKey=prefix+'rate'
      const rate=JSON.parse(props.getProperty(rateKey)||'{}')
      for(const k in rate)if(rate[k].until<=now)delete rate[k]
      for(const k of ['all',id]){
        const r=rate[k]||(rate[k]={count:0,until:now+3600000})
        check(r.count<(k==='all'?50:5) && (k==='all'||!r.last||now-r.last>=60000))
        r.count++
        r.last=now
      }
      check(!cache.get('cool:'+id))
      props.setProperty(rateKey,JSON.stringify(rate))
      cache.put('cool:'+id,'1',60)
      const salt=Utilities.getUuid()
      const code=String(parseInt(mac('generate:'+salt).slice(0,12),16)%1000000).padStart(6,'0')
      cache.put(otpKey,JSON.stringify({salt,digest:mac(id+salt+code),tries:0,end:now+300000}),300)
      audit('send')
      MailApp.sendEmail(email,'Legasi Akhir 2027', 'Kod anda '+code+' sah selama 5 minit. Jangan kongsi kod ini.')
      return {}
    }
    if(q.action==='verify'){
      check(!google)
      const row=JSON.parse(cache.get(otpKey)||'null')
      check(row && row.end>now && row.tries<5)
      cache.remove(otpKey)
      if(!/^\d{6}$/.test(q.code)||!same(row.digest,mac(id+row.salt+q.code))){
        if(++row.tries<5)cache.put(otpKey,JSON.stringify(row),300)
        audit('invalid')
        throw Error()
      }
      const session=mac('session:'+Utilities.getUuid())
      cache.put(mac('key:'+session),JSON.stringify({id,end:now+900000}),900)
      audit('verified')
      return {session}
    }
    if(!google){
      const key=mac('key:'+q.session)
      const session=JSON.parse(cache.get(key)||'null')
      check(session && session.id===id && session.end>now)
      if(q.action==='logout'){cache.remove(key);return {}}
    }
    check(['list','register','admin'].includes(q.action))
    const sheet=db.getSheetByName(prefix+'Peserta')
    const rows=sheet.getDataRange().getValues().slice(1).filter(r=>admin||r[1]===id)
    if(q.action==='register'){
      const name=String(q.name||'').trim().replace(/\s+/g,' ')
      check(/^[\p{L}][\p{L}\p{M} .’'/-]{1,99}$/u.test(name) &&
        Number.isInteger(q.age) && q.age>=10 && q.age<=120 && /^01\d{8,9}$/.test(q.phone))
      check(!rows.some(r=>r[2].toLowerCase()===name.toLowerCase()))
      const record=[Utilities.getUuid(),id,name,q.age,"'"+q.phone,new Date(),email]
      audit('register')
      sheet.appendRow(record)
      rows.push(record)
    }else audit(q.action)
    return {rows:rows.map(r=>({name:r[2],age:r[3],...(admin?{email:r[6],phone:r[4]}:{})}))}
  }finally{try{SpreadsheetApp.flush()}finally{lock.releaseLock()}}
}
