const ADMIN='shafielegacykelasmengaji@gmail.com'
function check(ok){if(!ok) throw Error('Ditolak')}
function participantAge(prefix){
  if(typeof prefix!=='string'||!/^\d{6}$/.test(prefix))throw Error('MYKAD')
  const yy=Number(prefix.slice(0,2)), month=Number(prefix.slice(2,4)), day=Number(prefix.slice(4,6))
  const year=(yy<=27?2000:1900)+yy
  const date=new Date(Date.UTC(year,month-1,day))
  if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)throw Error('MYKAD')
  const age=2027-year-Number(month>1||day>23)
  if(age<10)throw Error('AGE')
  return age
}
const SLIP_TYPES={jpeg:'image/jpeg',png:'image/png',pdf:'application/pdf'}
const SLIP_PREFIX={jpeg:'/9j/',png:'iVBORw0KGgo',pdf:'JVBERi0'}
function slipRecords(db){
  const tab=db.getSheetByName('SlipBayaran')
  return {tab, rows:tab&&tab.getLastRow()>1?tab.getRange(2,1,tab.getLastRow()-1,4).getValues():[]}
}
function emailKey(value){
  const s=String(value||'').trim().toLowerCase()
  check(s.length<=254 && /^[a-z0-9][a-z0-9._+-]*@[a-z0-9.-]+\.[a-z]{2,}$/.test(s))
  const [name,domain]=s.split('@')
  if(domain!=='gmail.com'&&domain!=='googlemail.com')return s
  const canonical=name.split('+')[0].replace(/\./g,'')
  check(canonical)
  return canonical+'@gmail.com'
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
  return {email,rawEmail:c.email.trim().toLowerCase(),sub:c.sub}
}
function doGet(){
  return ContentService.createTextOutput(JSON.stringify({ok:true,service:'Legasi Akhir 2027'})).setMimeType(ContentService.MimeType.JSON)
}
function doPost(e){
  let result={ok:false}
  try{
    check(e.postData.contents.length<1400000)
    result={ok:true,...handle(JSON.parse(e.postData.contents))}
  }catch(error){
    if(['AGE','MYKAD','SLIP','SLIP_STATUS'].includes(error.message))result.code=error.message
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON)
}
function handle(q){
  const props=PropertiesService.getScriptProperties(), cfg=props.getProperties()
  check(cfg.MODE==='LIVE')
  check(cfg.SECRET && cfg.SECRET.length>=32 && cfg.CLIENT && cfg.SHEET)
  const mac=s=>hex(Utilities.computeHmacSha256Signature(s,cfg.SECRET))
  const google=q.action==='login'&&typeof q.token==='string'?claims(q.token,cfg.CLIENT):null
  const lock=LockService.getScriptLock()
  lock.waitLock(5000)
  try{
    check(props.getProperty('MODE')===cfg.MODE)
    const now=Date.now(), cache=CacheService.getScriptCache()
    const sessionKey=typeof q.session==='string'&&/^[a-f0-9]{64}$/.test(q.session)?mac('key:'+q.session):null
    const session=sessionKey?JSON.parse(cache.get(sessionKey)||'null'):null
    const authAction=['login','send','verify'].includes(q.action)
    if(!authAction)check(session&&session.end>now)
    if(q.action==='login')check(google&&['admin','participant'].includes(q.portal))
    const email=authAction?(google?google.email:emailKey(q.email)):session.email
    const admin=q.action==='login'?q.portal==='admin':!authAction&&session.admin
    if(admin){
      const pinned=props.getProperty('ADMIN_SUB')
      if(google){
        check(google.rawEmail===ADMIN&&(typeof google.sub==='string')&&google.sub.length<=128)
        if(pinned)check(google.sub===pinned)
        else props.setProperty('ADMIN_SUB',google.sub)
      }else check(pinned&&session.sub===pinned&&email===ADMIN)
    }else check(email!==ADMIN)
    const id=mac('identity:'+email)
    const otpKey='otp:'+id
    function saveSession(key,actor){
      const ttl=actor.admin?1800:3600
      cache.put(key,JSON.stringify({...actor,end:now+ttl*1000}),ttl)
    }
    function createSession(sub){
      const token=mac('session:'+Utilities.getUuid()+':'+Utilities.getUuid())
      saveSession(mac('key:'+token),{email,admin,sub})
      return {session:token}
    }
    const db=SpreadsheetApp.openById(cfg.SHEET)
    check(db.getName()==='Legasi Akhir 2027')
    const audit=action=>db.getSheetByName('Audit').appendRow([new Date(),action,id])
    if(q.action==='login'){
      audit(admin?'adminLogin':'participantLogin')
      return createSession(google.sub)
    }
    if(q.action==='send'){
      check(!google)
      const rateKey='rate'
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
      audit('verified')
      return createSession()
    }
    if(q.action==='logout'){
      cache.remove(sessionKey)
      audit(admin?'adminLogout':'logout')
      return {}
    }
    check(admin? ['admin','slipDownload','slipReview'].includes(q.action) : ['list','register','slipUpload'].includes(q.action))
    saveSession(sessionKey,session)
    const sheet=db.getSheetByName('Peserta')
    const rows=sheet.getDataRange().getValues().slice(1).filter(r=>admin||r[1]===id)
    if(q.action==='register'){
      const name=String(q.name||'').trim().replace(/\s+/g,' ')
      const age=participantAge(q.birthPrefix)
      check(/^[\p{L}][\p{L}\p{M} .’'/-]{1,99}$/u.test(name) &&
        /^01\d{8,9}$/.test(q.phone))
      check(!rows.some(r=>r[2].toLowerCase()===name.toLowerCase()))
      const record=[Utilities.getUuid(),id,name,age,"'"+q.phone,new Date(),email]
      audit('register')
      sheet.appendRow(record)
      rows.push(record)
    }
    const slips=slipRecords(db)
    const byId=new Map(slips.rows.map((row,index)=>[row[0],{row,index:index+2}]))
    if(['slipUpload','slipDownload','slipReview'].includes(q.action)){
      check(typeof q.id==='string'&&rows.some(r=>r[0]===q.id))
      const found=byId.get(q.id)
      if(q.action==='slipUpload'){
        if(found&&found.row[3]!=='REJECTED')throw Error('SLIP_STATUS')
        if(!Object.prototype.hasOwnProperty.call(SLIP_TYPES,q.kind)||typeof q.file!=='string'||
            q.file.length>1398104||q.file.length%4||!q.file.startsWith(SLIP_PREFIX[q.kind])||
            !/^[A-Za-z0-9+/]+={0,2}$/.test(q.file))throw Error('SLIP')
        const bytes=Utilities.base64Decode(q.file)
        if(bytes.length>1048576)throw Error('SLIP')
        const tab=slips.tab||db.insertSheet('SlipBayaran')
        if(!slips.tab)tab.appendRow(['ID peserta','Dihantar','Format','Status'])
        const pieces=q.file.match(/.{1,40000}/g)
        const needed=4+pieces.length
        if(tab.getMaxColumns()<needed)tab.insertColumnsAfter(tab.getMaxColumns(),needed-tab.getMaxColumns())
        const record=[q.id,new Date(),q.kind,'PENDING',...pieces]
        const index=found?found.index:tab.getLastRow()+1
        if(found&&tab.getLastColumn()>needed)while(record.length<tab.getLastColumn())record.push('')
        tab.getRange(index,1,1,record.length).setValues([record])
        byId.set(q.id,{row:record,index})
      }else{
        check(found)
        if(q.action==='slipDownload'){
          const file=slips.tab.getRange(found.index,5,1,slips.tab.getLastColumn()-4).getValues()[0].join('')
          audit(q.action)
          return {file,kind:found.row[2]}
        }
        if(found.row[3]!=='PENDING'||!['APPROVED','REJECTED'].includes(q.status))throw Error('SLIP_STATUS')
        slips.tab.getRange(found.index,4).setValue(q.status)
        found.row[3]=q.status
      }
    }
    if(q.action!=='register')audit(q.action)
    return {rows:rows.map(r=>({id:r[0],name:r[2],age:r[3],slip:byId.get(r[0])?.row[3]||'',...(admin?{email:r[6],phone:r[4]}:{})}))}
  }finally{try{SpreadsheetApp.flush()}finally{lock.releaseLock()}}
}
