(() => {
  'use strict'
  const id = new URLSearchParams(location.search).get('character')
  if (!id) return
  const app = TarrusApp
  const statusText = {loading:'Загрузка облачного листа…', saved:'Сохранено в облаке',
    pending:'Сохранение…', offline:'Нет соединения. Изменения остаются в этой вкладке.',
    error:'Не удалось сохранить. Попробуйте ещё раз.', conflict:'Лист изменился в другой сессии.',
    unavailable:'Войдите в «Кампании» и откройте доступный вам лист.'}
  const privateFields = new Set(['secret','secretHidden','notes','levelNotes','goal','motivation','slots'])
  const urgent = new Set(['hp','temp','spentSlots','hitDice','deadOk','deadFail','conditions','exhaustion'])
  let client, version, baseline, ownsSheet, timer, writing = false, ready = false, status = 'loading'
  const clone = value => structuredClone(value)
  const equal = (left,right) => JSON.stringify(left) === JSON.stringify(right)
  const projection = sheet => {
    const stats = app.calculate(sheet)
    return {...sheet,maxHP:stats.hp,armor:stats.ac}
  }
  function diff() {
    const current = projection(app.sheet)
    const shared = {}, personal = {}
    for (const [key,value] of Object.entries(current)) {
      if (equal(value,baseline[key])) continue
      if (privateFields.has(key)) {
        if (ownsSheet) personal[key] = value
      } else shared[key] = value
    }
    return {shared,personal,changed:Object.keys(shared).length+Object.keys(personal).length>0}
  }
  function setStatus(next) {
    status = next
    const label = document.querySelector('#save-state')
    if (label) label.textContent = statusText[next]
    const retry = document.querySelector('#cloud-retry')
    if (retry) retry.hidden = !['offline','error'].includes(next)
    const reload = document.querySelector('#cloud-reload')
    if (reload) reload.hidden = next !== 'conflict'
  }
  async function value(query) {
    const {data,error} = await query
    if (error) throw error
    return data
  }
  async function fetchSheet() {
    const row = await value(client.from('tarrus_character_sheets').select('sheet,owner_id,version').eq('id',id).single())
    const personal = ownsSheet ? await value(client.rpc('tarrus_read_character_private',{p_id:id})) : null
    return {row, document:app.normalize({scores:[8,8,8,8,8,8],...row.sheet,...personal})}
  }
  async function refresh(force=false) {
    if (writing) return
    const {row,document:sheet} = await fetchSheet()
    if (writing) return
    if (ready && row.version <= version) {
      if (force) { app.sheet = sheet; baseline = clone(projection(sheet)); setStatus('saved'); rerender() }
      return
    }
    if (ready && diff().changed && !force) { setStatus('conflict'); return }
    app.sheet = sheet
    version = row.version
    baseline = clone({...projection(sheet),maxHP:row.sheet.maxHP,armor:row.sheet.armor})
    ready = true
    setStatus('saved')
    rerender()
  }
  function rerender() {
    if (location.hash === '#sheet') window.dispatchEvent(new Event('hashchange'))
  }
  function schedule() {
    if (!ready || writing || status === 'conflict') return true
    const {shared,changed} = diff()
    if (!changed) return true
    if (!navigator.onLine) { setStatus('offline'); return true }
    clearTimeout(timer)
    setStatus('pending')
    timer = setTimeout(() => void flush(),Object.keys(shared).some(key=>urgent.has(key)) ? 0 : 450)
    return true
  }
  async function flush() {
    clearTimeout(timer)
    if (!ready || writing || !navigator.onLine || status === 'conflict') return
    const {shared,personal,changed} = diff()
    if (!changed) return
    writing = true
    setStatus('pending')
    try {
      version = await value(client.rpc('tarrus_patch_character',{p_id:id,p_version:version,p_patch:shared,
        p_private:Object.keys(personal).length ? personal : null}))
      baseline = {...baseline,...shared,...personal}
      setStatus('saved')
    } catch (error) {
      setStatus(error.code === '40001' ? 'conflict' : navigator.onLine ? 'error' : 'offline')
    } finally { writing = false }
    if (status === 'saved') schedule()
  }
  app.cloudSheet = {
    text:()=>statusText[status],
    available:()=>ready,
    owns:()=>ownsSheet,
    decorate(root) {
      root.querySelector('#slot')?.closest('label')?.remove()
      root.querySelector('[data-action="import"]')?.remove()
      if (!ownsSheet) {
        root.querySelectorAll('[data-field]').forEach(field => {
          if (privateFields.has(field.dataset.field)) (field.closest('label') ?? field).hidden = true
        })
        root.querySelector('[data-action="secret"]')?.remove()
      }
      const current = root.querySelector('#save-state')
      for (const [id,label,action] of [
        ['cloud-retry','Повторить сохранение',()=>void flush()],
        ['cloud-reload','Загрузить актуальный лист',()=>{
          if (window.confirm('Отменить несохранённые изменения в этой вкладке?')) {
            void refresh(true).catch(()=>setStatus('error'))
          }
        }],
      ]) {
        const button = document.createElement('button')
        button.type='button'; button.id=id; button.textContent=label; button.onclick=action
        current.after(button)
      }
      setStatus(status)
    },
  }
  async function start() {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) throw Error()
    const config = await (await fetch('./campaigns/config.json',{cache:'no-store'})).json()
    const script = document.createElement('script')
    script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js'
    script.integrity='sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV'
    script.crossOrigin='anonymous'
    await new Promise((resolve,reject)=>{script.onload=resolve;script.onerror=reject;document.head.append(script)})
    client = window.supabase.createClient(config.url,config.publishableKey,{auth:{flowType:'pkce',storageKey:'tarrus-campaign-auth-v1'}})
    const {user} = await value(client.auth.getUser())
    const {owner_id} = await value(client.from('tarrus_character_sheets').select('owner_id').eq('id',id).single())
    ownsSheet = user.id === owner_id
    app.save = schedule
    await refresh()
    const sync = () => void refresh().catch(error=>{
      if (error.code === 'PGRST116' || error.code === '42501') {
        clearTimeout(timer);ready=false;setStatus('unavailable');rerender()
      } else setStatus('error')
    })
    client.channel('editor-' + id).on('postgres_changes',{
      event:'UPDATE',schema:'public',table:'tarrus_character_sheets',filter:'id=eq.'+id
    },sync).subscribe(state=>{ if (state === 'SUBSCRIBED') sync() })
    client.channel('editor-access-' + user.id).on('postgres_changes',{
      event:'*',schema:'public',table:'tarrus_campaign_feed',filter:'user_id=eq.'+user.id
    },sync).subscribe()
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()})
    window.addEventListener('offline',()=>{if(diff().changed)setStatus('offline')})
    window.addEventListener('online',()=>{schedule(); if(!diff().changed)sync()})
    window.addEventListener('beforeunload',event=>{if(writing||diff().changed){event.preventDefault();event.returnValue=''}})
  }
  void start().catch(()=>{setStatus('unavailable');rerender()})
})()
