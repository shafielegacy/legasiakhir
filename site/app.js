'use strict'
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
const el=id=>document.getElementById(id)
const cfg=window.portalConfig
if(['QA','LIVE'].includes(cfg.mode)&&cfg.endpoint&&cfg.client){
  el('environment').textContent=cfg.mode==='QA'?'UJIAN TERHAD':'PENDAFTARAN'
  el('login').hidden=false
  el('message').textContent='Log masuk dengan Google untuk meneruskan.'
  let auth={}, busy=false
  async function request(action,data={}){
    const res=await fetch(cfg.endpoint,{method:'POST',credentials:'omit',cache:'no-store',
      body:JSON.stringify({...auth,...data,action})})
    const value=await res.json()
    if(!value.ok)throw Error()
    return value
  }
  async function run(fn){
    if(busy)return
    busy=true
    el('message').textContent='Sila tunggu…'
    try{await fn()}catch{
      el('message').textContent='Permintaan gagal. Semak akses, kod atau pendaftaran sedia ada. Log masuk semula jika sesi tamat.'
    }finally{busy=false}
  }
  function show(result,admin=false){
    el('login').hidden=true
    el('account').hidden=false
    el('register').hidden=admin
    el('heading').textContent=admin?'Semua peserta':'Peserta anda'
    el('records').replaceChildren(...result.rows.map(row=>{
      const li=document.createElement('li')
      li.textContent=[row.name,row.age+' tahun',row.phone,row.email].filter(Boolean).join(' · ')
      return li
    }))
    el('message').textContent=result.rows.length+' peserta berdaftar.'
  }
  el('admin').onchange=()=>{el('alternative').hidden=el('admin').checked}
  const script=document.createElement('script')
  script.src='https://accounts.google.com/gsi/client'
  script.onload=()=>{
    const gis=window.google.accounts.id
    gis.initialize({client_id:cfg.client,callback:response=>run(async()=>{
      const admin=el('admin').checked
      auth={session:(await request('login',{token:response.credential,portal:admin?'admin':'participant'})).session}
      show(await request(admin?'admin':'list'),admin)
    })})
    gis.renderButton(el('google'),{theme:'outline',size:'large'})
  }
  document.head.append(script)
  function submit(id,fn){el(id).onsubmit=e=>{e.preventDefault();run(fn)}}
  submit('send',async()=>{
    await request('send',{email:el('email').value})
    el('verify').hidden=false
    el('send').querySelector('button').disabled=true
    setTimeout(()=>el('send').querySelector('button').disabled=false,60000)
    el('message').textContent='Semak e-mel anda. Hantar semula selepas 60 saat.'
  })
  submit('verify',async()=>{
    const code=el('code').value
    el('code').value=''
    auth={session:(await request('verify',{email:el('email').value,code})).session}
    show(await request('list'))
  })
  submit('register',async()=>{
    show(await request('register',{name:el('participant').value,age:Number(el('age').value),phone:el('phone').value}))
    el('register').reset()
  })
  el('logout').onclick=async()=>{
    try{if(auth.session)await request('logout')}finally{auth={};location.reload()}
  }
}
