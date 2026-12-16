'use strict'
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
const el=id=>document.getElementById(id)
const cfg=window.portalConfig
if(cfg.mode==='LIVE'&&cfg.endpoint&&cfg.client){
  el('environment').textContent='PENDAFTARAN'
  el('login').hidden=false
  el('message').textContent='Log masuk dengan Google untuk meneruskan.'
  let auth={}, busy=false
  async function request(action,data={}){
    const res=await fetch(cfg.endpoint,{method:'POST',credentials:'omit',cache:'no-store',
      body:JSON.stringify({...auth,...data,action})})
    const value=await res.json()
    if(!value.ok)throw Error(({AGE:'Peserta mesti genap 10 tahun pada 23 Januari 2027.',
      MYKAD:'Tarikh lahir dalam nombor MyKad atau MyKid tidak sah.',
      SLIP:'Slip mesti berupa JPG, PNG atau PDF dengan saiz maksimum 1 MB.',
      SLIP_STATUS:'Status slip sudah berubah. Muat semula senarai.'})[value.code]||'')
    return value
  }
  async function run(fn){
    if(busy)return
    busy=true
    el('message').textContent='Sila tunggu…'
    try{await fn()}catch(error){
      el('message').textContent=error.message||'Permintaan gagal. Semak akses, kod atau pendaftaran sedia ada. Log masuk semula jika sesi tamat.'
    }finally{busy=false}
  }
  const slipTypes={jpeg:'image/jpeg',png:'image/png',pdf:'application/pdf'}
  const slipStatus={PENDING:'Menunggu semakan',APPROVED:'Disahkan urus setia',REJECTED:'Ditolak · hantar slip baharu'}
  function control(label,handler){
    const button=document.createElement('button')
    button.type='button'
    button.textContent=label
    button.onclick=()=>run(handler)
    return button
  }
  async function downloadSlip(id){
    const {file,kind}=await request('slipDownload',{id})
    const bytes=Uint8Array.from(atob(file),c=>c.charCodeAt(0))
    const url=URL.createObjectURL(new Blob([bytes],{type:slipTypes[kind]}))
    const link=document.createElement('a')
    link.href=url
    link.download='slip-'+id+'.'+kind
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
    el('message').textContent='Slip dimuat turun.'
  }
  function slipControls(li,row,admin){
    const status=document.createElement('p')
    status.textContent=slipStatus[row.slip]||'Slip belum dihantar'
    li.append(status)
    if(admin){
      if(!row.slip)return
      li.append(control('Muat turun slip',()=>downloadSlip(row.id)))
      if(row.slip==='PENDING'){
        for(const [label,state] of [['Sahkan slip','APPROVED'],['Tolak slip','REJECTED']])
          li.append(control(label,async()=>show(await request('slipReview',{id:row.id,status:state}),true)))
      }
      return
    }
    if(row.slip&&row.slip!=='REJECTED')return
    const input=document.createElement('input')
    input.type='file'
    input.accept='.jpg,.jpeg,.png,.pdf'
    input.setAttribute('aria-label','Slip bayaran '+row.name)
    li.append(input,control('Hantar slip',async()=>{
      const file=input.files[0]
      const kind=Object.keys(slipTypes).find(key=>slipTypes[key]===file?.type)
      if(!kind||!file.size||file.size>1048576)throw Error('Pilih fail JPG, PNG atau PDF, maksimum 1 MB.')
      const encoded=await new Promise((resolve,reject)=>{
        const reader=new FileReader()
        reader.onload=()=>resolve(reader.result.split(',')[1])
        reader.onerror=()=>reject(Error('Fail tidak dapat dibaca.'))
        reader.readAsDataURL(file)
      })
      show(await request('slipUpload',{id:row.id,kind,file:encoded}))
      el('message').textContent='Slip diterima dan menunggu semakan.'
    }))
  }
  function show(result,admin=false){
    el('login').hidden=true
    el('account').hidden=false
    el('register').hidden=admin
    el('heading').textContent=admin?'Semua peserta':'Peserta anda'
    el('records').replaceChildren(...result.rows.map(row=>{
      const li=document.createElement('li')
      li.textContent=[row.name,row.age+' tahun',row.phone,row.email].filter(Boolean).join(' · ')
      if(row.id)slipControls(li,row,admin)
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
    const field=el('mykad')
    const digits=field.value.replaceAll('-','')
    if(!/^[0-9]{12}$/.test(digits))throw Error('Masukkan 12 digit nombor MyKad atau MyKid.')
    field.value=''
    show(await request('register',{name:el('participant').value,birthPrefix:digits.slice(0,6),phone:el('phone').value}))
    el('register').reset()
  })
  el('logout').onclick=async()=>{
    try{if(auth.session)await request('logout')}finally{auth={};location.reload()}
  }
}
