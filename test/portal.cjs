const crypto=require('node:crypto'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=p=>global.fixture?.[p]??fs.readFileSync(p,'utf8')
const {privateKey,publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048})
const key={...publicKey.export({format:'jwk'}),kid:'test'}
const email='tester@example.org', owner='shafielegacykelasmengaji@gmail.com'
const cfg={MODE:'LIVE',CLIENT:'example',SHEET:'mock',SECRET:crypto.randomBytes(32).toString('hex'),ADMIN_SUB:'official'}
const cache=new Map(),tables={},mail=[]
let now=Date.now(), lockAvailable=true
function token(address=email,overrides={}){
  const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
  const data=enc({kid:'test',alg:'RS256'})+'.'+enc({iss:'accounts.google.com',aud:cfg.CLIENT,sub:'official',email:address,email_verified:true,hd:'example.org',iat:now/1000,exp:now/1000+1800,...overrides})
  return data+'.'+crypto.sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url')
}
const context=vm.createContext({
  Date:class extends Date{static now(){return now}},
  Utilities:{base64Decode:s=>Buffer.from(s,'base64'),base64DecodeWebSafe:s=>Buffer.from(s,'base64url'),newBlob:b=>({getDataAsString:()=>b.toString()}),
    formatDate:d=>d.toISOString().slice(0,10),getUuid:crypto.randomUUID,DigestAlgorithm:{SHA_256:1},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()],
    computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()]},
  UrlFetchApp:{fetch:url=>{assert.equal(url,'https://www.googleapis.com/oauth2/v3/certs');return {getContentText:()=>JSON.stringify({keys:[key]})}}},
  CacheService:{getScriptCache:()=>({get:k=>k.startsWith("cool:")&&cache.get(k)<=now?null:cache.get(k),put:(k,v)=>cache.set(k,k.startsWith("cool:")?now+60000:v),remove:k=>cache.delete(k)})},
  PropertiesService:{getScriptProperties:()=>({getProperties:()=>({...cfg}),getProperty:k=>cfg[k],setProperty:(k,v)=>cfg[k]=v})},
  LockService:{getScriptLock:()=>({tryLock(){return lockAvailable},releaseLock(){}})},
  SpreadsheetApp:{flush(){},openById:id=>{
    assert.equal(id,'mock')
    function open(name){
      if(name==='SlipBayaran'&&!tables[name])return null
      const rows=tables[name]??=[[]]
      return {
        appendRow:r=>rows.push(r),getDataRange:()=>({getValues:()=>rows}),getLastRow:()=>rows.length,
        getLastColumn:()=>Math.max(...rows.map(r=>r.length)),getMaxColumns:()=>50,
        getRange:(row,col,count=1,width=1)=>({
          getValues:()=>rows.slice(row-1,row-1+count).map(r=>r.slice(col-1,col-1+width)),
          setValue:v=>{rows[row-1][col-1]=v},
          setValues:values=>{rows[row-1]=values[0]}
        })
      }
    }
    return {getName:()=>'Legasi Akhir 2027',getSheetByName:open,insertSheet:name=>{tables[name]=[];return open(name)}}
  }},
  MailApp:{sendEmail:(to,_,body)=>{assert.equal(to,email);mail.push(body.match(/\d{6}/)[0])}},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:s=>({setMimeType:()=>JSON.parse(s)})}
})
vm.runInContext(read('gas/Code.gs'),context)
const post=(action,data={})=>context.doPost({postData:{contents:JSON.stringify({action,...data})}})
const deny=(...args)=>assert.equal(post(...args).ok,false)
async function test(){
  assert.equal(context.participantAge('170123'),10)
  assert.throws(()=>context.participantAge('170124'),/AGE/)
  assert.throws(()=>context.participantAge('170229'),/MYKAD/)
  lockAvailable=false
  assert.equal(post('login',{token:token()}).code,'BUSY')
  lockAvailable=true
  cfg.MODE='CLOSED'
  deny('send',{email})
  cfg.MODE='LIVE'
  deny('send',{email:owner})
  delete cfg.ADMIN_SUB
  assert.equal(post('login',{portal:'admin',token:token()}).admin,false)
  assert.equal(cfg.ADMIN_SUB,undefined)
  deny('login',{portal:'admin',token:token(owner,{email_verified:false})})
  assert.equal(cfg.ADMIN_SUB,undefined)
  assert.equal(post('login',{token:token(owner)}).admin,true)
  assert.equal(cfg.ADMIN_SUB,'official')
  deny('login',{portal:'admin',token:token(owner,{sub:'other'})})
  deny('login',{portal:'participant',token:token()+'bad'})
  for(const bad of [{exp:0},{aud:'other'},{email_verified:false},{iss:'bad'}])deny('login',{portal:'participant',token:token(email,bad)})
  deny('send',{email})
  deny('verify',{email,code:'123456'})
  const checkpoint=now
  const admin=post('login',{portal:'admin',token:token(owner)}).session
  const participant=post('login',{portal:'participant',token:token()}).session
  assert(admin&&participant)
  deny('admin',{session:participant})
  assert(post('list',{session:admin}).ok)
  now+=1800000
  deny('admin',{session:admin})
  assert(post('list',{session:participant}).ok)
  now+=3599999
  assert(post('list',{session:participant}).ok)
  assert(post('logout',{session:participant}).ok)
  deny('list',{session:participant})
  assert(post('login',{portal:'participant',token:token('tes.ter+event@googlemail.com',{hd:undefined})}).ok)
  now=checkpoint
  console.log('PASS age gate, signed claims, role and session expiry')
  const profile={guardian:'Penjaga Ujian',relationship:'IBU',gender:'L',school:'',allergy:'',health:'',
    emergency:'Penjaga Kedua',emergencyRelationship:'Bapa',emergencyPhone:'0100000000',consent:true,media:false,
    payer:'Penjaga Ujian',paidOn:'2026-01-01',reference:'SINTETIK'}
  if(!process.env.BROWSER_TEST){
  const fixtureSlip=Buffer.from('%PDF-1.7\nsynthetic').toString('base64')
  const nodes={}
  const node=id=>nodes[id]??={value:'',hidden:true,querySelector:()=>node('btn'),reset(){},focus(){},showModal(){this.open=true},setCustomValidity(value){this.validationMessage=value},setAttribute(){},addEventListener(){},replaceChildren(...items){this.items=items}}
  let callback
  const client={
    FileReader:class{readAsDataURL(){this.result='data:application/pdf;base64,'+fixtureSlip;this.onload()}},
    navigator:{},window:{portalConfig:{mode:'LIVE',client:'example',endpoint:'/mock'},google:{accounts:{id:{initialize(o){callback=o.callback},renderButton(){}}}}},
    document:{getElementById:node,createElement:()=>({append(){},setAttribute(){}}),head:{append:s=>s.onload()}},
    setTimeout(callback){callback()},location:{reload(){}},
    fetch:async(url,req)=>{assert.equal(url,'/mock');const q=JSON.parse(req.body);return {json:()=>post(q.action,q)}}
  }
  for(const id of read('site/app.js').matchAll(/el\('([^']+)'\)/g))assert(read('site/index.html').includes('id="'+id[1]+'"'))
  vm.runInNewContext(read('site/app.js'),client)
  const submit=async id=>{node(id).onsubmit({preventDefault(){}});await new Promise(resolve=>setImmediate(resolve))}
  await callback({credential:token()})
  assert(!node('register').hidden)
  assert.equal(node('event-intro').hidden,true)
  assert.equal(node('cara-daftar').hidden,true)
  node('participant').value='Peserta Ujian @ Ali'
  node('mykad').value='170124000000000'
  node('mykad').oninput()
  assert.equal(node('mykad').value,'170124-00-0000')
  assert.match(node('mykad-feedback').textContent,/belum genap 10 tahun/)
  node('mykad').value='150123-00-0000'
  node('mykad').oninput()
  assert.equal(node('mykad-feedback').textContent,'')
  node('phone').value='0100000000'
  const missingSlip=post('register',{session:post('login',{portal:'participant',token:token()}).session,name:'Tiada slip',profile,birthPrefix:'150123',phone:'0100000000'})
  assert.equal(missingSlip.code,'SLIP')
  assert.equal(tables.Peserta.length,1)
  for(const [key,value] of Object.entries(profile))node(key).value=value
  node('media').value='TIDAK'
  node('consent').checked=true
  node('register-slip').files=[{type:'application/pdf',size:20}]
  const registration=submit('register')
  assert.equal(node('register-button').disabled,true)
  assert.equal(node('portal-loading').hidden,false)
  assert.match(node('register-feedback').textContent,/Sedang memproses/)
  await registration
  assert.equal(node('register-button').disabled,false)
  assert.equal(node('portal-loading').hidden,true)
  assert.match(node('register-feedback').textContent,/Permohonan diterima/)
  assert.equal(node('receipt-status').textContent,'Menunggu pengesahan pendaftaran')
  assert.equal(node('receipt-id').textContent,'0001')
  assert.equal(tables.Peserta.length,2)
  assert.equal(tables.Peserta[1][2],'PESERTA UJIAN @ ALI')
  assert.equal(JSON.parse(tables.Peserta[1][7]).guardian,'PENJAGA UJIAN')
  const data={session:post('login',{portal:'participant',token:token()}).session,name:'Peserta Ujian @ Ali',birthPrefix:'150123',phone:'0100000000'}
  assert.equal(post('register',data).code,'DUPLICATE')
  deny('register',{...data,name:'Other',birthPrefix:'170124'})
  const participantId=tables.Peserta[1][0]
  const slip={id:participantId,kind:'pdf',file:Buffer.from('%PDF-1.7\nsynthetic').toString('base64')}
  const ownerSession=post('login',{portal:'admin',token:token(owner)}).session
  const otherSession=post('login',{portal:'participant',token:token('other@example.org')}).session
  deny('slipUpload',{...slip,session:otherSession})
  deny('slipUpload',{...slip,kind:'png',session:data.session})
  assert.equal(post('list',{session:data.session}).rows[0].slip,'PENDING')
  deny('slipDownload',{id:participantId,session:data.session})
  assert.equal(post('slipDownload',{id:participantId,session:ownerSession}).file,slip.file)
  assert.equal(post('slipReview',{id:participantId,session:ownerSession,status:'REJECTED'}).rows[0].slip,'REJECTED')
  assert.equal(post('slipUpload',{...slip,session:data.session}).rows[0].slip,'PENDING')
  assert.equal(post('slipReview',{id:participantId,session:ownerSession,status:'APPROVED'}).rows[0].slip,'APPROVED')
  deny('slipUpload',{...slip,session:data.session})

  assert.equal(post('list',{session:post('login',{portal:'participant',token:token('other@example.org')}).session}).rows.length,0)
  await node('logout').onclick()
  await callback({credential:token()})
  assert(node('records').items[0].textContent.includes(data.name.toLocaleUpperCase('ms-MY')))
  await callback({credential:token(owner)})
  assert(node('register').hidden && node('records').items[0].textContent.includes(email))
  assert.equal(node('admin-tools').hidden,false)
  node('admin-report-link').onclick()
  assert.equal(node('admin-report').hidden,false)
  assert.equal(node('report-total').textContent,'1')
  await node('admin-reload').onclick()
  assert.equal(node('admin-report').hidden,false)
  assert.equal(node('admin-reload').disabled,false)
  assert(tables.Audit.length>1)
  console.log('PASS simulated Google registration, age gate, slip review and admin access')
    return
  }
  const browser=await require('playwright').chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--no-sandbox']})
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},serviceWorkers:'block'})
    page.setDefaultTimeout(3500)
    const unexpected=[]
    let open=false, credential=token()
    await page.route('**/*',async route=>{
      const req=route.request(),u=new URL(req.url())
      const reply=(body,contentType='text/javascript')=>route.fulfill({body,contentType})
      if(u.href==='https://accounts.google.com/gsi/client')return reply('window.google={accounts:{id:{initialize(o){this.cb=o.callback},renderButton(b){b.textContent="Google";b.onclick=()=>this.cb({credential:'+JSON.stringify(credential)+'})}}}}')
      if(u.pathname==='/mock')return route.fulfill({json:post(req.postDataJSON().action,req.postDataJSON())})
      if(u.origin!=='https://portal.test'||!u.pathname.startsWith('/legasiakhir/')){unexpected.push(u.origin);return route.abort()}
      const file=u.pathname.split('/').pop()||'index.html'
      if(file==='config.js'&&open)return reply("window.portalConfig={mode:'LIVE',client:'example',endpoint:'/mock'}")
      if(file.endsWith('webp'))return route.abort()
      return reply(read('site/'+file),file.endsWith('html')?'text/html':file.endsWith('css')?'text/css':'text/javascript')
    })
    await page.goto('https://portal.test/legasiakhir/')
    assert(await page.isHidden('#login'))
    open=true
    await page.reload()
    await page.click('#google')
    await page.waitForSelector('#register')
    await page.fill('#participant','Peserta Ujian @ Ali')
    await page.fill('#mykad','150123000000')
    await page.fill('#phone','0100000000')
    for(const key of ['guardian','school','allergy','health','emergency','emergencyRelationship','emergencyPhone','payer','paidOn','reference'])
      await page.fill('#'+key,profile[key])
    for(const key of ['relationship','gender','media'])
      await page.selectOption('#'+key,key==='media'?'TIDAK':profile[key])
    await page.check('#consent')
    await page.setInputFiles('#register-slip',{name:'slip.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7\nsynthetic')})
    await page.click('#register button')
    await page.waitForSelector('#receipt[open]')
    await page.click('#receipt-close')
    await page.waitForSelector('#records li')
    assert.equal(tables.Peserta.length,2)
    const data={session:post('login',{portal:'participant',token:token()}).session,name:'Peserta Ujian @ Ali',birthPrefix:'150123',phone:'0100000000'}
    assert.equal(post('register',data).code,'DUPLICATE')
    deny('register',{...data,name:'Other',birthPrefix:'170124'})
    assert.equal(post('list',{session:post('login',{portal:'participant',token:token('other@example.org')}).session}).rows.length,0)
    await Promise.all([page.waitForEvent('load'),page.click('#logout')])
    await page.click('#google')
    await page.waitForSelector('#records li')
    credential=token(owner)
    await page.reload()
    await page.click('#google')
    await page.waitForSelector('#records li')
    assert((await page.textContent('#records')).includes(email))
    assert(await page.isHidden('#register'))
    assert.deepEqual(unexpected,[])
    assert(tables.Audit.length>1)
    console.log('PASS Chromium closed and live Google registration and admin')
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e.stack.slice(0,450));process.exitCode=1})
