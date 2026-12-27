'use strict'
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
const el=id=>document.getElementById(id)
const cfg=window.portalConfig
const copyAccount=el('copy-account')
copyAccount.onclick=async()=>{
  const number='504106441472'
  try{await navigator.clipboard.writeText(number);copyAccount.textContent='Disalin ✓'}
  catch(e){copyAccount.textContent='5041 0644 1472'}
  setTimeout(()=>{copyAccount.textContent='Salin'},2000)
}
function notice(title,text,kind='success'){
  const box=el('notice')
  el('notice-title').textContent=title
  el('notice-text').textContent=text
  el('notice-icon').textContent=kind==='error'?'!':'✓'
  box.setAttribute('data-kind',kind)
  if(!box.open)box.showModal()
}
el('notice-close').onclick=()=>el('notice').close()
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
      ADMIN_LOGIN:'Log masuk pentadbir gagal. Pilih akaun rasmi Syafie Legacy dan cuba semula.',
      GOOGLE_LOGIN:'Log masuk Google gagal. Cuba semula dengan akaun Google yang disahkan.',
      SESSION:'Sesi tamat atau tidak sah. Log masuk semula.',
      GOOGLE_KEYS:'Kunci pengesahan Google sedang dikemas kini. Cuba semula sebentar lagi. (GOOGLE_KEYS)',
      GOOGLE_SIGNATURE:'Pengesahan Google gagal. (GOOGLE_SIGNATURE)',
      GOOGLE_AUDIENCE:'Konfigurasi log masuk Google tidak sepadan. (GOOGLE_AUDIENCE)',
      GOOGLE_EXPIRY:'Pengesahan Google sudah tamat. Pilih akaun semula. (GOOGLE_EXPIRY)',
      GOOGLE_EMAIL:'Google belum mengesahkan alamat e-mel ini. (GOOGLE_EMAIL)',
      ADMIN_SUBJECT:'Identiti Google pentadbir tidak sepadan. (ADMIN_SUBJECT)',
      LOGIN_AUDIT:'Log masuk disahkan tetapi rekod audit tidak dapat disimpan. (LOGIN_AUDIT)',
      MYKAD:'Tarikh lahir dalam nombor MyKad atau MyKid tidak sah.',
      SLIP:'Slip mesti berupa JPG, PNG atau PDF dengan saiz maksimum 1 MB.',
      BUSY:'Sistem sedang sibuk. Maklumat borang masih ada. Cuba lagi sebentar lagi.',
      REGISTRATION_CONFLICT:'Nama ini sudah ada dalam rekod anda, tetapi umur atau telefon berbeza. Semak rekod sedia ada atau hubungi urus setia.',
      SLIP_LIMIT:'Nombor slip sudah mencapai had. Hubungi urus setia.',
      SLIP_STATUS:'Status slip sudah berubah. Muat semula senarai.'})[value.code]||'')
    return value
  }
  async function run(fn,registration=false,heading='Sedang memproses…'){
    if(busy)return
    busy=true
    const loading=el('portal-loading')
    el('loading-title').textContent=registration?'Menghantar pendaftaran…':heading
    loading.hidden=false
    if(registration){
      el('register-button').disabled=true
      el('register-button-label').textContent='Menghantar…'
      el('register').setAttribute('aria-busy','true')
      registrationStatus('Sedang memproses permohonan…')
    }
    el('message').textContent='Sila tunggu…'
    try{await fn()}catch(error){
      const message=error.message||'Permintaan gagal. Semak akses atau pendaftaran sedia ada. Log masuk semula jika sesi tamat.'
      el('message').textContent=message
      if(registration)registrationStatus(message,'error')
      notice('Tidak berjaya',message,'error')
    }finally{
      loading.hidden=true
      busy=false
      if(registration){
        el('register-button').disabled=false
        el('register-button-label').textContent='Daftar peserta'
        el('register').setAttribute('aria-busy','false')
      }
    }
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
  async function downloadSlip(row){
    const {file,kind}=await request('slipDownload',{id:row.id})
    const bytes=Uint8Array.from(atob(file),c=>c.charCodeAt(0))
    const url=URL.createObjectURL(new Blob([bytes],{type:slipTypes[kind]}))
    const link=document.createElement('a')
    link.href=url
    link.download='bukti-bayaran-'+(row.slipNumber||row.id)+'.'+kind
    link.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
    el('message').textContent='Bukti bayaran dimuat turun.'
  }
  async function readSlip(file){
    const kind=Object.keys(slipTypes).find(key=>slipTypes[key]===file?.type)
    if(!kind||!file.size||file.size>1048576)throw Error('Pilih fail JPG, PNG atau PDF, maksimum 1 MB.')
    const encoded=await new Promise((resolve,reject)=>{
      const reader=new FileReader()
      reader.onload=()=>resolve(reader.result.split(',')[1])
      reader.onerror=()=>reject(Error('Fail tidak dapat dibaca.'))
      reader.readAsDataURL(file)
    })
    return {kind,file:encoded}
  }
  function showReceipt(row){
    el('receipt-name').textContent=row.name
    el('receipt-id').textContent=row.slipNumber||'Muat semula rekod'
    el('receipt-status').textContent=({
      PENDING:'Menunggu pengesahan pendaftaran',
      APPROVED:'Disahkan urus setia',
      REJECTED:'Bukti bayaran ditolak. Sila hantar semula.'
    })[row.slip]
    if(!el('receipt').open)el('receipt').showModal()
  }
  el('receipt-print').onclick=()=>window.print()
  el('receipt-close').onclick=()=>el('receipt').close()
  function slipControls(li,row,admin){
    const status=document.createElement('p')
    status.textContent=slipStatus[row.slip]||'Slip belum dihantar'
    li.append(status)
    if(admin){
      if(!row.slip)return
      li.append(control('Lihat slip pendaftaran',()=>{
        showReceipt(row)
        el('message').textContent='Slip pendaftaran tersedia untuk dicetak.'
      }),control('Muat turun bukti bayaran',()=>downloadSlip(row)))
      if(row.slip==='PENDING'){
        for(const [label,state] of [['Sahkan slip','APPROVED'],['Tolak slip','REJECTED']])
          li.append(control(label,async()=>{show(await request('slipReview',{id:row.id,status:state}),true);notice(state==='APPROVED'?'Slip disahkan':'Slip ditolak',row.name+(state==='APPROVED'?' telah disahkan.':' ditolak. Penjaga perlu hantar slip baharu.'),state==='APPROVED'?'success':'error')}))
      }
      return
    }
    if(row.slip)li.append(control('Slip pendaftaran',()=>{showReceipt(row);el('message').textContent='Slip pendaftaran tersedia.'}))
    if(row.slip&&row.slip!=='REJECTED')return
    const input=document.createElement('input')
    input.type='file'
    input.accept='.jpg,.jpeg,.png,.pdf'
    input.setAttribute('aria-label','Slip bayaran '+row.name)
    li.append(input,control('Hantar slip',async()=>{
      show(await request('slipUpload',{id:row.id,...await readSlip(input.files[0])}))
      el('message').textContent='Slip diterima dan menunggu semakan.'
      notice('Slip diterima','Bukti bayaran diterima dan menunggu semakan urus setia.')
    }))
  }
  let isAdmin=false
  let adminView='participants'
  function showAdminView(view){
    if(!isAdmin)return
    adminView=view
    const reporting=view==='report'
    el('heading').hidden=reporting
    el('records').hidden=reporting
    el('admin-report').hidden=!reporting
    el('admin-participants').setAttribute('aria-pressed',String(!reporting))
    el('admin-report-link').setAttribute('aria-pressed',String(reporting))
  }
  function renderReport(rows){
    const counts={APPROVED:0,PENDING:0,REJECTED:0,missing:0}
    for(const row of rows){
      if(row.slip==='APPROVED'||row.slip==='PENDING'||row.slip==='REJECTED')counts[row.slip]++
      else counts.missing++
    }
    el('report-total').textContent=String(rows.length)
    el('report-approved').textContent=String(counts.APPROVED)
    el('report-pending').textContent=String(counts.PENDING)
    el('report-rejected').textContent=String(counts.REJECTED)
    el('report-missing').textContent=String(counts.missing)
    el('report-empty').hidden=rows.length>0
    el('report-table').hidden=!rows.length
    el('report-rows').replaceChildren(...rows.map(row=>{
      const tr=document.createElement('tr')
      for(const value of [row.slipNumber||'—',row.name,row.age??'—',slipStatus[row.slip]||'Tiada bukti bayaran']){
        const td=document.createElement('td')
        td.textContent=value
        tr.append(td)
      }
      return tr
    }))
  }
  el('admin-participants').onclick=()=>showAdminView('participants')
  el('admin-report-link').onclick=()=>showAdminView('report')
  el('admin-reload').onclick=()=>{
    if(!isAdmin||busy)return
    return run(async()=>{
      const refresh=el('admin-reload')
      refresh.disabled=true
      try{show(await request('list'),true)}
      finally{refresh.disabled=false}
    },false,'Memuat semula data admin…')
  }
  function show(result,admin=false){
    el('login').hidden=true
    el('account').hidden=false
    isAdmin=admin
    el('register').hidden=admin
    el('admin-tools').hidden=!admin
    if(admin){
      renderReport(result.rows)
      showAdminView(adminView)
    }else{
      adminView='participants'
      el('heading').hidden=false
      el('records').hidden=false
      el('admin-report').hidden=true
      el('report-rows').replaceChildren()
    }
    el('heading').textContent=admin?'Semua peserta':'Peserta anda'
    el('records').replaceChildren(...result.rows.map(row=>{
      const li=document.createElement('li')
      li.textContent=[row.name,row.age+' tahun',row.phone,row.email].filter(Boolean).join(' · ')
      if(admin&&row.profile){
        const profile=document.createElement('details')
        const summary=document.createElement('summary')
        summary.textContent='Maklumat pendaftaran'
        profile.append(summary)
        const labels={guardian:'Penjaga',relationship:'Hubungan',gender:'Jantina',school:'Sekolah',allergy:'Alahan',
          health:'Kesihatan',emergency:'Kontak kecemasan',emergencyRelationship:'Hubungan kecemasan',emergencyPhone:'Telefon kecemasan',
          consent:'Kebenaran menyertai program',media:'Kebenaran gambar atau video',payer:'Pembayar',paidOn:'Tarikh bayaran',reference:'Rujukan bayaran'}
        for(const [key,label] of Object.entries(labels)){
          const value=row.profile[key]
          if(value===undefined||value==='')continue
          const line=document.createElement('p')
          line.textContent=label+': '+(typeof value==='boolean'?(value?'Ya':'Tidak'):value)
          profile.append(line)
        }
        li.append(profile)
      }
      if(row.id)slipControls(li,row,admin)
      return li
    }))
    el('message').textContent=result.rows.length+' peserta berdaftar.'
  }
  const script=document.createElement('script')
  script.src='https://accounts.google.com/gsi/client'
  script.onload=()=>{
    const gis=window.google.accounts.id
    gis.initialize({client_id:cfg.client,callback:response=>run(async()=>{
      const {session,admin}=await request('login',{token:response.credential})
      auth={session}
      el('loading-title').textContent='Memuatkan dashboard…'
      show(await request('list'),admin===true)
      if(!admin){
        el('event-intro').hidden=true
        el('cara-daftar').hidden=true
        el('portal-title').focus()
      }
    },false,'Mengesahkan akaun Google…')})
    gis.renderButton(el('google'),{theme:'filled_blue',size:'large',shape:'pill',text:'signin_with',logo_alignment:'left',width:Math.max(220,Math.min(320,(el('google').clientWidth||320)-8))})
  }
  document.head.append(script)

  for(const id of ['guardian','participant']){
    const field=el(id)
    field.oninput=event=>{
      if(event.isComposing)return
      const {value,selectionStart,selectionEnd}=field
      const upper=value.toLocaleUpperCase('ms-MY')
      if(value===upper)return
      field.value=upper
      field.setSelectionRange(value.slice(0,selectionStart).toLocaleUpperCase('ms-MY').length,
        value.slice(0,selectionEnd).toLocaleUpperCase('ms-MY').length)
    }
  }
  const mykad=el('mykad')
  const mykadFeedback=el('mykad-feedback')
  const invalidMykad='Masukkan tepat 12 digit dalam format YYMMDD-XX-XXXX.'
  const tooYoung='Anak belum genap 10 tahun pada 23 Januari 2027.'
  function checkMykad(){
    const digits=mykad.value.replaceAll('-','')
    let error=''
    if(!/^(?:[0-9]{12}|[0-9]{6}-[0-9]{2}-[0-9]{4})$/.test(mykad.value)){
      error=invalidMykad
    }else{
      const yy=Number(digits.slice(0,2)), month=Number(digits.slice(2,4)), day=Number(digits.slice(4,6))
      const year=(yy<=27?2000:1900)+yy
      const date=new Date(Date.UTC(year,month-1,day))
      if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)
        error='Tarikh lahir dalam nombor MyKid atau MyKad tidak sah.'
      else if(2027-year-Number(month>1||day>23)<10)error=tooYoung
    }
    mykad.setCustomValidity(error)
    mykadFeedback.textContent=error
    mykad.setAttribute('aria-invalid',String(Boolean(error)))
    return !error
  }
  const formatMykad=digits=>digits.slice(0,6)+'-'+digits.slice(6,8)+'-'+digits.slice(8)
  mykad.onpaste=event=>{
    const raw=event.clipboardData.getData('text').trim()
    event.preventDefault()
    if(!/^(?:[0-9]{12}|[0-9]{6}-[0-9]{2}-[0-9]{4})$/.test(raw)){
      mykad.setCustomValidity(invalidMykad)
      mykadFeedback.textContent=invalidMykad
      mykad.setAttribute('aria-invalid','true')
      return
    }
    mykad.value=formatMykad(raw.replaceAll('-',''))
    checkMykad()
  }
  mykad.oninput=()=>{
    const digits=mykad.value.replace(/[^0-9]/g,'').slice(0,12)
    if(digits.length===12)mykad.value=formatMykad(digits)
    else mykad.value=digits
    if(digits.length===12)checkMykad()
    else{
      mykad.setCustomValidity('')
      mykadFeedback.textContent=''
      mykad.setAttribute('aria-invalid','false')
    }
  }
  mykad.onblur=()=>{if(mykad.value)checkMykad()}
  function registrationStatus(message,kind='progress'){
    const feedback=el('register-feedback')
    feedback.setAttribute('data-kind',kind)
    feedback.textContent=message
  }
  el('register').addEventListener('invalid',()=>{
    registrationStatus('Semak medan yang ditanda sebelum menghantar permohonan.','error')
  },true)
  el('register').onsubmit=event=>{
    event.preventDefault()
    if(busy)return
    if(!checkMykad()){
      registrationStatus(mykadFeedback.textContent,'error')
      mykad.reportValidity()
      return
    }
    run(register,true)
  }
  async function register(){
    const started=Date.now()
    const digits=mykad.value.replaceAll('-','')
    const profile={}
    for(const key of ['guardian','relationship','gender','school','allergy','health','emergency','emergencyRelationship','emergencyPhone','payer','paidOn','reference'])
      profile[key]=el(key).value
    profile.guardian=profile.guardian.toLocaleUpperCase('ms-MY')
    profile.media=el('media').value==='YA'
    profile.consent=el('consent').checked
    const details={profile,name:el('participant').value.toLocaleUpperCase('ms-MY'),birthPrefix:digits.slice(0,6),phone:el('phone').value}
    const slip=await readSlip(el('register-slip').files[0])
    const result=await request('register',{...details,...slip})
    const remaining=550-(Date.now()-started)
    if(remaining>0)await new Promise(resolve=>setTimeout(resolve,remaining))
    show(result)
    el('register').reset()
    mykad.setCustomValidity('')
    mykadFeedback.textContent=''
    mykad.setAttribute('aria-invalid','false')
    const message=result.code==='DUPLICATE'?'Permohonan ini sudah diterima. Slip sedia ada dipaparkan.':'Permohonan diterima. Menunggu pengesahan pendaftaran.'
    el('message').textContent=message
    registrationStatus(message,'success')
    showReceipt(result.rows.find(row=>row.id===result.registeredId))
  }
  el('logout').onclick=async()=>{
    try{if(auth.session)await request('logout')}finally{auth={};location.reload()}
  }
}
