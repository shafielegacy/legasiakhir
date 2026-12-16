const crypto=require('node:crypto'),assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const read=p=>global.fixture?.[p]??fs.readFileSync(p,'utf8')
const {privateKey,publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048})
const key={...publicKey.export({format:'jwk'}),kid:'test'}
const email='tester@example.org', owner='shafielegacykelasmengaji@gmail.com'
const cfg={MODE:'LIVE',CLIENT:'example',SHEET:'mock',SECRET:crypto.randomBytes(32).toString('hex'),ADMIN_SUB:'official'}
const cache=new Map(),tables={},mail=[]
let now=Date.now()
function token(address=email,overrides={}){
  const enc=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
  const data=enc({kid:'test',alg:'RS256'})+'.'+enc({iss:'accounts.google.com',aud:cfg.CLIENT,sub:'official',email:address,email_verified:true,hd:'example.org',iat:now/1000,exp:now/1000+1800,...overrides})
  return data+'.'+crypto.sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url')
}
const context=vm.createContext({
  Date:class extends Date{static now(){return now}},
  Utilities:{base64Decode:s=>Buffer.from(s,'base64'),base64DecodeWebSafe:s=>Buffer.from(s,'base64url'),newBlob:b=>({getDataAsString:()=>b.toString()}),
    getUuid:crypto.randomUUID,DigestAlgorithm:{SHA_256:1},computeDigest:(_,s)=>[...crypto.createHash('sha256').update(s).digest()],
    computeHmacSha256Signature:(s,k)=>[...crypto.createHmac('sha256',k).update(s).digest()]},
  UrlFetchApp:{fetch:url=>{assert.equal(url,'https://www.googleapis.com/oauth2/v3/certs');return {getContentText:()=>JSON.stringify({keys:[key]})}}},
  CacheService:{getScriptCache:()=>({get:k=>k.startsWith("cool:")&&cache.get(k)<=now?null:cache.get(k),put:(k,v)=>cache.set(k,k.startsWith("cool:")?now+60000:v),remove:k=>cache.delete(k)})},
  PropertiesService:{getScriptProperties:()=>({getProperties:()=>({...cfg}),getProperty:k=>cfg[k],setProperty:(k,v)=>cfg[k]=v})},
  LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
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
  cfg.MODE='CLOSED'
  deny('send',{email})
  cfg.MODE='LIVE'
  deny('send',{email:owner})
  delete cfg.ADMIN_SUB
  deny('login',{portal:'admin',token:token()})
  assert.equal(cfg.ADMIN_SUB,undefined)
  deny('login',{portal:'admin',token:token(owner,{email_verified:false})})
  assert.equal(cfg.ADMIN_SUB,undefined)
  assert(post('login',{portal:'admin',token:token(owner)}).ok)
  assert.equal(cfg.ADMIN_SUB,'official')
  deny('login',{portal:'admin',token:token(owner,{sub:'other'})})
  deny('login',{portal:'participant',token:token()+'bad'})
  for(const bad of [{exp:0},{aud:'other'},{email_verified:false},{iss:'bad'}])deny('login',{portal:'participant',token:token(email,bad)})
  assert(post('send',{email}).ok)
  deny('send',{email})
  const code=mail.at(-1)
  for(let i=0;i<5;i++)deny('verify',{email,code:code==='123456'?'000000':'123456'})
  deny('verify',{email,code})
  now+=61000
  assert(post('send',{email}).ok)
  now+=300001
  deny('verify',{email,code:mail.at(-1)})
  const checkpoint=now
  const admin=post('login',{portal:'admin',token:token(owner)}).session
  const participant=post('login',{portal:'participant',token:token()}).session
  assert(admin&&participant)
  deny('admin',{session:participant})
  deny('list',{session:admin})
  now+=1800000
  deny('admin',{session:admin})
  assert(post('list',{session:participant}).ok)
  now+=3599999
  assert(post('list',{session:participant}).ok)
  assert(post('logout',{session:participant}).ok)
  deny('list',{session:participant})
  assert(post('login',{portal:'participant',token:token('tes.ter+event@googlemail.com',{hd:undefined})}).ok)
  now=checkpoint
  console.log('PASS gate, signed claims, role, cooldown, five attempts, expiry')
  if(!process.env.BROWSER_TEST){
  const nodes={}
  const node=id=>nodes[id]??={value:'',hidden:true,querySelector:()=>node('btn'),reset(){},replaceChildren(...items){this.items=items}}
  let callback
  const client={
    navigator:{},window:{portalConfig:{mode:'LIVE',client:'example',endpoint:'/mock'},google:{accounts:{id:{initialize(o){callback=o.callback},renderButton(){}}}}},
    document:{getElementById:node,createElement:()=>({append(){},setAttribute(){}}),head:{append:s=>s.onload()}},
    setTimeout(){},location:{reload(){}},
    fetch:async(url,req)=>{assert.equal(url,'/mock');const q=JSON.parse(req.body);return {json:()=>post(q.action,q)}}
  }
  for(const id of read('site/app.js').matchAll(/el\('([^']+)'\)/g))assert(read('site/index.html').includes('id="'+id[1]+'"'))
  vm.runInNewContext(read('site/app.js'),client)
  const submit=async id=>{node(id).onsubmit({preventDefault(){}});await new Promise(resolve=>setImmediate(resolve))}
  node('email').value=email
  await submit('send')
  node('code').value=mail.at(-1)
  await submit('verify')
  deny('verify',{email,code:mail.at(-1)})
  assert(!node('register').hidden)
  node('participant').value='Peserta Ujian'
  node('mykad').value='150123000000'
  node('phone').value='0100000000'
  await submit('register')
  assert.equal(tables.Peserta.length,2)
  const data={session:post('login',{portal:'participant',token:token()}).session,name:'Peserta Ujian',birthPrefix:'150123',phone:'0100000000'}
  deny('register',data)
  deny('register',{...data,name:'Other',birthPrefix:'170124'})
  const participantId=tables.Peserta[1][0]
  const slip={id:participantId,kind:'pdf',file:Buffer.from('%PDF-1.7\nsynthetic').toString('base64')}
  const ownerSession=post('login',{portal:'admin',token:token(owner)}).session
  const otherSession=post('login',{portal:'participant',token:token('other@example.org')}).session
  deny('slipUpload',{...slip,session:otherSession})
  deny('slipUpload',{...slip,kind:'png',session:data.session})
  assert.equal(post('slipUpload',{...slip,session:data.session}).rows[0].slip,'PENDING')
  deny('slipDownload',{id:participantId,session:data.session})
  assert.equal(post('slipDownload',{id:participantId,session:ownerSession}).file,slip.file)
  assert.equal(post('slipReview',{id:participantId,session:ownerSession,status:'REJECTED'}).rows[0].slip,'REJECTED')
  assert.equal(post('slipUpload',{...slip,session:data.session}).rows[0].slip,'PENDING')
  assert.equal(post('slipReview',{id:participantId,session:ownerSession,status:'APPROVED'}).rows[0].slip,'APPROVED')
  deny('slipUpload',{...slip,session:data.session})

  assert.equal(post('list',{session:post('login',{portal:'participant',token:token('other@example.org')}).session}).rows.length,0)
  await node('logout').onclick()
  await callback({credential:token()})
  assert(node('records').items[0].textContent.includes(data.name))
  node('admin').checked=true
  await callback({credential:token(owner)})
  assert(node('register').hidden && node('records').items[0].textContent.includes(email))
  assert(tables.Audit.length>1)
  for(let i=0;i<2;i++){now+=61000;assert(post('send',{email}).ok)}
  now+=61000
  deny('send',{email})
  console.log('PASS simulated DOM OTP, replay, registration, dedup, validation, isolation, Google lookup, admin, throttle')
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
    await page.click('summary')
    await page.fill('#email',email)
    await page.click('#send button')
    await page.fill('#code',mail.at(-1))
    await page.click('#verify button')
    await page.waitForSelector('#register')
    deny('verify',{email,code:mail.at(-1)})
    await page.fill('#participant','Peserta Ujian')
    await page.fill('#mykad','150123000000')
    await page.fill('#phone','0100000000')
    await page.click('#register button')
    await page.waitForSelector('#records li')
    assert.equal(tables.Peserta.length,2)
    const data={session:post('login',{portal:'participant',token:token()}).session,name:'Peserta Ujian',birthPrefix:'150123',phone:'0100000000'}
    deny('register',data)
    deny('register',{...data,name:'Other',birthPrefix:'170124'})
    assert.equal(post('list',{session:post('login',{portal:'participant',token:token('other@example.org')}).session}).rows.length,0)
    await Promise.all([page.waitForEvent('load'),page.click('#logout')])
    await page.click('#google')
    await page.waitForSelector('#records li')
    credential=token(owner)
    await page.reload()
    await page.check('#admin')
    await page.click('#google')
    await page.waitForSelector('#records li')
    assert((await page.textContent('#records')).includes(email))
    assert(await page.isHidden('#register'))
    assert.deepEqual(unexpected,[])
    assert(tables.Audit.length>1)
    for(let i=0;i<2;i++){now+=61000;assert(post('send',{email}).ok)}
    now+=61000
    deny('send',{email})
    console.log('PASS Chromium closed + live-mode OTP, replay, registration, dedup, validation, isolation, Google lookup, admin, throttle')
  }finally{await browser.close()}
}
test().catch(e=>{console.error(e.stack.slice(0,450));process.exitCode=1})
