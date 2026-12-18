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
function loginCheck(ok,code){if(!ok)throw Error(code)}
function claims(token,audience){
  const parts=token.split('.')
  loginCheck(parts.length===3 && token.length<5000,'GOOGLE_FORMAT')
  const decode=s=>Utilities.base64DecodeWebSafe(s.padEnd(Math.ceil(s.length/4)*4,'='))
  const json=s=>JSON.parse(Utilities.newBlob(decode(s)).getDataAsString())
  const header=json(parts[0])
  loginCheck(header.alg==='RS256' && header.kid,'GOOGLE_FORMAT')
  const cache=CacheService.getScriptCache()
  const matchingKey=keys=>JSON.parse(keys).keys.find(k=>k.kid===header.kid && k.kty==='RSA' && k.e==='AQAB')
  const cached=cache.get('jwks')
  let key=cached?matchingKey(cached):null
  if(!key&&!cache.get('jwks-refresh')){
    cache.put('jwks-refresh','1',20)
    try{
      const keys=UrlFetchApp.fetch('https://www.googleapis.com/oauth2/v3/certs').getContentText()
      key=matchingKey(keys)
      cache.put('jwks',keys,600)
    }catch(_){throw Error('GOOGLE_KEYS')}
  }
  loginCheck(key,'GOOGLE_KEYS')
  const n=hex(decode(key.n)), sig=hex(decode(parts[2]))
  loginCheck(n.length>=512 && sig.length===n.length && sig<n,'GOOGLE_SIGNATURE')
  const mod=BigInt('0x'+n), s=BigInt('0x'+sig)
  let x=s
  for(let i=0;i<16;i++)x=x*x%mod
  const digest=hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,parts[0]+'.'+parts[1]))
  const suffix='003031300d060960864801650304020105000420'+digest
  loginCheck((x*s%mod).toString(16).padStart(n.length,'0')==='0001'+'f'.repeat(n.length-4-suffix.length)+suffix,'GOOGLE_SIGNATURE')
  const c=json(parts[1]), now=Date.now()/1000
  loginCheck(['accounts.google.com','https://accounts.google.com'].includes(c.iss) &&
    c.aud===audience && (!c.azp||c.azp===audience),'GOOGLE_AUDIENCE')
  loginCheck(c.exp>now && c.iat<=now+60 && c.iat>now-3600,'GOOGLE_EXPIRY')
  loginCheck(c.sub && c.email_verified===true,'GOOGLE_EMAIL')
  const email=emailKey(c.email)
  loginCheck(email.endsWith('@gmail.com')||c.hd,'GOOGLE_EMAIL')
  return {email,rawEmail:c.email.trim().toLowerCase(),sub:c.sub}
}
function doGet(){
  return ContentService.createTextOutput(JSON.stringify({ok:true,service:'Legasi Akhir 2027'})).setMimeType(ContentService.MimeType.JSON)
}
function doPost(e){
  let request
  let result={ok:false}
  try{
    check(e.postData.contents.length<1400000)
    request=JSON.parse(e.postData.contents)
    result={ok:true,...handle(request)}
  }catch(error){
    if(['AGE','MYKAD','SLIP','SLIP_STATUS','SLIP_LIMIT','SESSION','BUSY','REGISTRATION_CONFLICT'].includes(error.message))result.code=error.message
    else if(request?.action==='login'){
      const known=['GOOGLE_FORMAT','GOOGLE_KEYS','GOOGLE_SIGNATURE','GOOGLE_AUDIENCE','GOOGLE_EXPIRY','GOOGLE_EMAIL','ADMIN_SUBJECT','LOGIN_AUDIT']
      const code=known.includes(error.message)?error.message:'GOOGLE_LOGIN'
      console.warn('Legasi Akhir sign-in: '+code)
      result.code=code
    }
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
  if(!lock.tryLock(5000))throw Error('BUSY')
  try{
    check(props.getProperty('MODE')===cfg.MODE)
    const now=Date.now(), cache=CacheService.getScriptCache()
    const sessionKey=typeof q.session==='string'&&/^[a-f0-9]{64}$/.test(q.session)?mac('key:'+q.session):null
    const session=sessionKey?JSON.parse(cache.get(sessionKey)||'null'):null
    const authAction=q.action==='login'
    if(!authAction&&(!session||session.end<=now))throw Error('SESSION')
    if(authAction)check(google)
    const email=authAction?google.email:session.email
    const admin=authAction?google.rawEmail===ADMIN:session.admin
    if(admin){
      const pinned=props.getProperty('ADMIN_SUB')
      if(google){
        check(google.rawEmail===ADMIN&&(typeof google.sub==='string')&&google.sub.length<=128)
        if(pinned)loginCheck(google.sub===pinned,'ADMIN_SUBJECT')
        else props.setProperty('ADMIN_SUB',google.sub)
      }else check(pinned&&session.sub===pinned&&email===ADMIN)
    }else check(email!==ADMIN)
    const id=mac('identity:'+email)
    function saveSession(key,actor){
      const ttl=actor.admin?1800:3600
      cache.put(key,JSON.stringify({...actor,end:now+ttl*1000}),ttl)
    }
    function createSession(sub){
      const token=mac('session:'+Utilities.getUuid()+':'+Utilities.getUuid())
      saveSession(mac('key:'+token),{email,admin,sub})
      return {session:token,admin}
    }
    const db=SpreadsheetApp.openById(cfg.SHEET)
    check(db.getName()==='Legasi Akhir 2027')
    const audit=action=>db.getSheetByName('Audit').appendRow([new Date(),action,id])
    if(q.action==='login'){
      try{audit(admin?'adminLogin':'participantLogin')}catch(_){throw Error('LOGIN_AUDIT')}
      return createSession(google.sub)
    }
    if(q.action==='logout'){
      cache.remove(sessionKey)
      audit(admin?'adminLogout':'logout')
      return {}
    }
    check(admin? ['admin','list','slipDownload','slipReview'].includes(q.action) : ['list','register','slipUpload'].includes(q.action))
    saveSession(sessionKey,session)
    const sheet=db.getSheetByName('Peserta')
    const values=sheet.getDataRange().getValues()
    const savedRows=values.slice(1)
    const counterKey='SLIP_SEQUENCE'
    let sequence=Math.max(Number(props.getProperty(counterKey))||0,...savedRows.map(row=>Number(row[8])||0))
    function nextSlipNumber(){
      if(sequence>=9999)throw Error('SLIP_LIMIT')
      props.setProperty(counterKey,String(++sequence))
      return sequence
    }
    if(!values[0][8])sheet.getRange(1,9).setValue('No. Slip Daftar')
    for(const [index,row] of savedRows.entries()){
      if(row[0]&&!row[8]){
        row[8]=nextSlipNumber()
        sheet.getRange(index+2,9).setValue(row[8])
      }
    }
    const rows=savedRows.filter(r=>r[0]&&(admin||r[1]===id))
    const slips=slipRecords(db)
    const byId=new Map(slips.rows.map((row,index)=>[row[0],{row,index:index+2}]))
    function saveSlip(participantId){
      const found=byId.get(participantId)
      if(!Object.prototype.hasOwnProperty.call(SLIP_TYPES,q.kind)||typeof q.file!=='string'||
          q.file.length>1398104||q.file.length%4||!q.file.startsWith(SLIP_PREFIX[q.kind])||
          !/^[A-Za-z0-9+/]+={0,2}$/.test(q.file))throw Error('SLIP')
      if(Utilities.base64Decode(q.file).length>1048576)throw Error('SLIP')
      const tab=slips.tab||db.insertSheet('SlipBayaran')
      if(!slips.tab)tab.appendRow(['ID peserta','Dihantar','Format','Status'])
      const pieces=q.file.match(/.{1,40000}/g)
      const needed=4+pieces.length
      if(tab.getMaxColumns()<needed)tab.insertColumnsAfter(tab.getMaxColumns(),needed-tab.getMaxColumns())
      const record=[participantId,new Date(),q.kind,'PENDING',...pieces]
      const index=found?found.index:tab.getLastRow()+1
      if(found)while(record.length<tab.getLastColumn())record.push('')
      tab.getRange(index,1,1,record.length).setValues([record])
      byId.set(participantId,{row:record,index})
    }
    const participantList=()=>rows.map(r=>({id:r[0],name:r[2],age:r[3],slipNumber:String(r[8]).padStart(4,'0'),slip:byId.get(r[0])?.row[3]||'',...(admin?{email:r[6],phone:r[4],profile:r[7]?JSON.parse(r[7]):null}:{})}))
    let registeredId
    if(q.action==='register'){
      const name=String(q.name||'').trim().replace(/\s+/g,' ')
      const age=participantAge(q.birthPrefix)
      check(/^[\p{L}][\p{L}\p{M} .’'/@-]{1,99}$/u.test(name) &&
        /^01\d{8,9}$/.test(q.phone))
      const existing=rows.find(r=>r[2].toLowerCase()===name.toLowerCase())
      if(existing){
        if(Number(existing[3])!==age||String(existing[4]).replace(/^'/,'')!==q.phone)throw Error('REGISTRATION_CONFLICT')
        return {code:'DUPLICATE',registeredId:existing[0],rows:participantList()}
      }
      registeredId=mac('registration:'+id+':'+name.toLowerCase()).slice(0,24)
      const profile=q.profile
      const clean=(value,max,required=false)=>{
        check(typeof value==='string'&&value.trim().length<=max&&(!required||value.trim().length>0))
        return value.trim()
      }
      check(profile&&['IBU','BAPA','PENJAGA'].includes(profile.relationship)&&
        ['L','P'].includes(profile.gender)&&typeof profile.media==='boolean'&&profile.consent===true)
      check(/^01[0-9]{8,9}$/.test(profile.emergencyPhone))
      const paidOn=clean(profile.paidOn,10,true)
      check(/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(paidOn))
      const paidDate=new Date(paidOn+'T00:00:00Z')
      check(!Number.isNaN(+paidDate)&&paidDate.toISOString().slice(0,10)===paidOn&&paidOn<=Utilities.formatDate(new Date(),'Asia/Kuala_Lumpur','yyyy-MM-dd'))
      const details={
        guardian:clean(profile.guardian,100,true),relationship:profile.relationship,
        gender:profile.gender,school:clean(profile.school,120),
        allergy:clean(profile.allergy,300),health:clean(profile.health,300),
        emergency:clean(profile.emergency,100,true),emergencyRelationship:clean(profile.emergencyRelationship,40,true),
        emergencyPhone:profile.emergencyPhone,media:profile.media,consent:true,
        payer:clean(profile.payer,100,true),paidOn,reference:clean(profile.reference,40,true)
      }
      const record=[registeredId,id,name,age,"'"+q.phone,new Date(),email,JSON.stringify(details)]
      if(sequence>=9999)throw Error('SLIP_LIMIT')
      saveSlip(registeredId)
      record.push(nextSlipNumber())
      sheet.appendRow(record)
      audit('register')
      rows.push(record)
    }
    if(['slipUpload','slipDownload','slipReview'].includes(q.action)){
      check(typeof q.id==='string'&&rows.some(r=>r[0]===q.id))
      const found=byId.get(q.id)
      if(q.action==='slipUpload'){
        if(found&&found.row[3]!=='REJECTED')throw Error('SLIP_STATUS')
        saveSlip(q.id)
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
    return {registeredId,rows:participantList()}
  }finally{try{SpreadsheetApp.flush()}finally{lock.releaseLock()}}
}
