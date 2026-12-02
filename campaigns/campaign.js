(() => {
  'use strict'
  /** @typedef {'owner'|'gm'|'assistant'|'player'|'observer'} CampaignRole */
  /** @typedef {{id:string,name:string,role:CampaignRole|'admin'}} Campaign */
  const $ = id => document.getElementById(id)
  const roleNames = {owner:'Владелец',gm:'Мастер',assistant:'Помощник мастера',player:'Игрок',observer:'Наблюдатель',admin:'Администратор'}
  const canManage = role => ['owner','gm','admin'].includes(role)
  const message = text => { $('status').textContent = text }
  const nicknameDomain = '@players.ambertrail.invalid'
  const nicknamePattern = /^[a-zа-яё0-9][a-zа-яё0-9_-]{2,23}$/u
  let client, session, channel, recovery = false, selected = null, refreshId = 0, legacyEnabled = false
  let sheetCampaign, sheetChannel, sheetRead = 0, importDraft
  let userPage = 0, usersRequest = 0
  let sheetChoices = []
  let requestedCampaign = new URLSearchParams(location.search).get('campaign')
  let cloudTokens = false
  const stamp = value => value ? new Date(value).toLocaleString('ru') : '—'

  async function value(result) {
    const { data, error } = await result
    if (error) throw error
    return data
  }
  const rpc = (name, args) => value(client.rpc('tarrus_' + name, args))
  function explain(error) {
    if (error.tableMessage) return error.tableMessage
    if (error.code === '42501') return 'У этого аккаунта нет доступа к операции.'
    if (error.code === 'invalid_credentials') return 'Проверьте логин и пароль.'
    if (error.code === 'user_already_exists' || error.code === 'email_exists') return 'Такой логин уже занят. Выберите другой или войдите с вашим паролем.'
    if (error.status === 429) return 'Слишком много попыток. Подождите и попробуйте снова.'
    if (error.code === 'email_not_confirmed') return 'Подтвердите адрес электронной почты.'
    if (error.code === '22023') return 'Проверьте параметры или срок действия приглашения.'
    if (error.code === '23514' || error.code === '23502') return 'Проверьте введённые данные.'
    if (error.code === '40001') return 'Лист изменился в другой сессии. Проверьте обновлённое значение.'
    return 'Операция не выполнена. Проверьте подключение и повторите.'
  }
  async function act(button, operation) {
    if (button.disabled) return
    button.disabled = true
    message('')
    try { await operation() } catch (error) { message(explain(error)) }
    finally { button.disabled = false }
  }
  function bind(id, fn) {
    $(id).addEventListener('submit', event => {
      event.preventDefault()
      const button = event.submitter ?? event.currentTarget.querySelector('button')
      const fields = new FormData(event.currentTarget)
      void act(button, () => fn(fields, button.value))
    })
  }
  function clearManagement() {
    selected = null
    $('management').hidden = true
    $('invite-result').hidden = true
    $('code').value = ''
    $('roster').replaceChildren()
  }
  async function refresh() {
    if (!session || recovery) return
    const sequence = ++refreshId
    try {
      const admin = await rpc('is_admin')
      const rows = admin ? await value(client.from('tarrus_campaigns').select('id,name').order('created_at'))
        : await value(client.from('tarrus_campaign_members').select('role,campaign:tarrus_campaigns!inner(id,name)').order('joined_at'))
      if (sequence !== refreshId) return
      $('administrator').hidden = !admin
      $('show-users').hidden = !admin
      if (!admin) closeUsers()
      /** @type {Campaign[]} */
      const campaigns = rows.map(row => admin ? {...row,role:'admin'} : {...row.campaign,role:row.role})
      showSheetChoices(campaigns)
      $('campaigns').replaceChildren()
      if (!campaigns.length) {
        const item = document.createElement('li')
        item.textContent = 'Нет доступных кампаний.'
        $('campaigns').append(item)
      }
      for (const campaign of campaigns) {
        const item = document.createElement('li')
        item.textContent = campaign.name + ' · ' + roleNames[campaign.role] + ' '
        const sheets = document.createElement('button')
        sheets.textContent = 'Листы персонажей'
        sheets.addEventListener('click', () => void act(sheets, () => openSheets(campaign)))
        item.append(sheets)
        if (canManage(campaign.role)) {
          const button = document.createElement('button')
          button.textContent = 'Управлять'
          button.addEventListener('click', () => void act(button, () => manage(campaign)))
          item.append(button)
        }
        $('campaigns').append(item)
      }
      const requested = campaigns.find(campaign=>campaign.id===requestedCampaign && canManage(campaign.role))
      if(requested) {
        requestedCampaign=null
        await manage(requested)
        $('management').scrollIntoView({block:'start'})
      }
      if (sheetCampaign) {
        const access = campaigns.find(campaign => campaign.id === sheetCampaign.id)
        if (!access) closeSheets()
        else if (access.role !== sheetCampaign.role) {
          await openSheets(access)
        }
      }
      if (selected) {
        const current = campaigns.find(campaign => campaign.id === selected.id)
        if (!current || !canManage(current.role)) clearManagement()
        else await manage(current)
      }
    } catch {
      if (sequence !== refreshId) return
      $('campaigns').replaceChildren()
      clearManagement()
      closeSheets()
      showSheetChoices([])
      message('Не удалось получить список кампаний.')
    }
  }
  function showSheetChoices(campaigns) {
    sheetChoices=campaigns
    const picker=$('sheet-campaign-picker')
    picker.replaceChildren(new Option('Выберите кампанию',''))
    for (const campaign of campaigns) picker.add(new Option(campaign.name,campaign.id))
    if (sheetCampaign && campaigns.some(campaign=>campaign.id===sheetCampaign.id)) picker.value=sheetCampaign.id
    $('sheet-campaign-label').hidden=!campaigns.length
    $('sheet-entry-create').hidden=Boolean(campaigns.length)
    $('sheet-entry-hint').textContent=campaigns.length
      ? 'Выберите кампанию, чтобы открыть, создать или импортировать лист.'
      : 'Листы хранятся внутри кампании. Создайте кампанию или вступите по коду приглашения.'
  }
  $('sheet-entry-create').onclick=()=>{
    const input=$('create').elements.name
    if(!input.value) input.value='Корона Тюремщика'
    input.focus()
  }
  $('sheet-campaign-picker').onchange=()=>{
    const campaign=sheetChoices.find(item=>item.id===$('sheet-campaign-picker').value)
    if(campaign) void openSheets(campaign).catch(error=>message(explain(error)))
    else closeSheets()
  }
  function closeSheets() {
    sheetCampaign = null
    sheetRead++
    if (sheetChannel) void client.removeChannel(sheetChannel)
    sheetChannel = null
    $('characters').hidden = true
    $('character-list').replaceChildren()
    $('character-import').reset()
    $('character-create').reset()
    clearImport()
  }
  function clearImport() {
    importDraft = null
    $('character-preview').hidden = true
    $('character-preview').textContent = ''
    $('character-confirm').hidden = true
  }
  async function openSheets(campaign) {
    closeSheets()
    sheetCampaign = campaign
    $('sheet-campaign-picker').value=campaign.id
    $('characters').hidden = false
    $('character-import').hidden = campaign.role === 'observer'
    $('character-create').hidden = campaign.role === 'observer'
    $('character-campaign').textContent = 'Листы · ' + campaign.name
    const current = client.channel('characters-' + campaign.id)
    sheetChannel = current
    const refreshIfCurrent = () => {
      if (sheetChannel === current) void refreshSheets().catch(error => message(explain(error)))
    }
    current.on('postgres_changes', {
      event:'INSERT',schema:'public',table:'tarrus_character_sheets',filter:'campaign_id=eq.' + campaign.id
    },refreshIfCurrent).on('postgres_changes', {
      event:'UPDATE',schema:'public',table:'tarrus_character_sheets',filter:'campaign_id=eq.' + campaign.id
    },refreshIfCurrent).subscribe(status=>{ if (status === 'SUBSCRIBED') refreshIfCurrent() })
    await refreshSheets()
  }
  async function refreshSheets() {
    if (!sheetCampaign || !session || recovery) return
    const request = ++sheetRead
    const rows = await value(client.from('tarrus_character_sheets')
      .select('id,sheet,version,owner_id').eq('campaign_id',sheetCampaign.id).order('updated_at',{ascending:false}))
    if (request !== sheetRead) return
    const list = $('character-list')
    list.replaceChildren()
    if (!rows.length) {
      const item = document.createElement('li')
      item.textContent = 'Нет доступных листов.'
      list.append(item)
    }
    for (const { id,sheet,version,owner_id } of rows) {
      const item = document.createElement('li')
      item.textContent = [sheet.name || 'Без имени',sheet.className,sheet.level && 'ур. ' + sheet.level].filter(Boolean).join(' · ')
      if (typeof sheet.portrait === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(sheet.portrait)) {
        const portrait = document.createElement('img')
        portrait.src=sheet.portrait; portrait.alt='Портрет персонажа'; portrait.width=52; portrait.height=52
        portrait.loading='lazy'
        item.prepend(portrait)
      }
      const summary = document.createElement('p')
      const owner = owner_id === session.user.id ? 'вы' : (owner_id?.slice(0,8) ?? '—')
      const conditions = sheet.conditions && typeof sheet.conditions === 'object'
        ? Object.keys(sheet.conditions).filter(key=>sheet.conditions[key]).join(', ') : ''
      summary.textContent = 'Владелец · ' + owner + ' · HP ' + (sheet.hp === '' ? sheet.maxHP ?? '—' : sheet.hp ?? '—')
        + '/' + (sheet.maxHP ?? '—') + ' · врем. ' + (sheet.temp ?? 0) + ' · КД ' + (sheet.armor ?? '—')
        + ' · истощение ' + (sheet.exhaustion ?? 0) + (conditions ? ' · ' + conditions : '')
      const edit = document.createElement('a')
      edit.href = editorLink(id)
      edit.textContent = 'Открыть полный лист'
      item.append(summary,edit)
      if (cloudTokens && canManage(sheetCampaign.role)) {
        for (const [mode,label] of [['linked','Поставить связанный токен'],['copy','Поставить отдельную копию']]) {
          const button=document.createElement('button')
          button.type='button';button.textContent=label
          button.onclick=()=>void act(button,async()=>{
            const room=await tableRequest('ecosystem/campaigns/'+encodeURIComponent(sheetCampaign.id)+'/room')
            await tableRequest('rooms/'+encodeURIComponent(room.id)+'/cloud-characters/'+encodeURIComponent(id)+'/place',{mode})
            location.assign('../room/'+encodeURIComponent(room.id))
          })
          item.append(button)
        }
      }
      const form = document.createElement('form')
      const label = document.createElement('label')
      label.textContent = 'Текущие HP'
      const hp = document.createElement('input')
      hp.type = 'number'
      hp.min = '0'
      hp.max = '999999'
      hp.required = true
      hp.value = Number.isInteger(sheet.hp) ? String(sheet.hp) : ''
      hp.readOnly = sheetCampaign.role === 'observer'
      label.append(hp)
      const save = document.createElement('button')
      save.textContent = 'Сохранить HP'
      save.hidden = hp.readOnly
      form.append(label,save)
      form.onsubmit = event => {
        event.preventDefault()
        void act(save,async () => {
          try { await rpc('patch_character',{p_id:id,p_version:version,p_patch:{hp:hp.valueAsNumber}}) }
          finally { await refreshSheets() }
        })
      }
      item.append(form)
      const history = document.createElement('button'), revisions = document.createElement('ul')
      history.type='button'; history.textContent='История изменений'
      history.onclick = () => void act(history,async () => {
        const entries=await rpc('character_history',{p_id:id})
        revisions.replaceChildren()
        for (const entry of entries) {
          const change=document.createElement('li')
          change.textContent='Редакция ' + entry.version + ' · ' + stamp(entry.recorded_at) + ' · '
            + (entry.actor_id === session.user.id ? 'вы' : entry.actor_id.slice(0,8)) + ' · '
            + (entry.changed_fields.join(', ') || 'личные поля')
          if (entry.previous_sheet && entry.changed_fields.length) {
            const details=document.createElement('details'), label=document.createElement('summary'), values=document.createElement('pre')
            label.textContent='Предыдущие значения'
            values.textContent=JSON.stringify(Object.fromEntries(entry.changed_fields.map(key=>[key,entry.previous_sheet[key]])),null,2)
            details.append(label,values);change.append(details)
          }
          if (entry.previous_sheet && !hp.readOnly) {
            const restore=document.createElement('button')
            restore.type='button';restore.textContent='Восстановить редакцию ' + (entry.version-1)
            restore.onclick=()=>void act(restore,async () => {
              if (!window.confirm(owner_id === session.user.id
                ? 'Восстановить общие и личные поля листа? Это создаст новую редакцию.'
                : 'Восстановить общие поля листа? Это создаст новую редакцию.')) return
              await rpc('restore_character',{p_id:id,p_version:version,p_revision:entry.version})
              await refreshSheets()
            })
            change.append(' ',restore)
          }
          revisions.append(change)
        }
      })
      item.append(history,revisions)
      if (!$('administrator').hidden) {
        const remove=document.createElement('button')
        remove.type='button'; remove.textContent='Удалить лист из кампании'
        remove.onclick=()=>void act(remove,async()=>{
          if(!window.confirm('Убрать лист «'+(sheet.name||'Без имени')+'» из кампании? Токены останутся на сцене.')) return
          await rpc('archive_character',{p_id:id})
          await refreshSheets()
          message('Лист убран из кампании.')
        })
        item.append(remove)
      }
      if (canManage(sheetCampaign.role)) {
        const notes=document.createElement('button'), notesForm=document.createElement('form')
        notes.type='button'; notes.textContent='Закрытые заметки мастера'
        notes.onclick=()=>void act(notes,async () => {
          const label=document.createElement('label'), area=document.createElement('textarea'), button=document.createElement('button')
          label.textContent='Заметки мастера'; area.maxLength=8000; label.append(area)
          area.value=await rpc('character_gm_notes',{p_id:id})
          button.textContent='Сохранить заметки'
          notesForm.replaceChildren(label,button)
          notesForm.onsubmit=event=>{
            event.preventDefault()
            void act(button,async()=>{
              await rpc('character_gm_notes',{p_id:id,p_note:area.value})
              message('Заметки мастера сохранены.')
            })
          }
        })
        item.append(notes,notesForm)
      }
      list.append(item)
    }
  }
  function editorLink(id) {
    const path = legacyEnabled ? 'https://thwwins96.github.io/tarrus-crown-of-the-jailer/' : '../'
    const url = new URL(path,location.href)
    url.searchParams.set('character',id)
    url.hash='sheet'
    return url.href
  }
  function closeUsers() {
    usersRequest++
    $('users-panel').hidden=true
    $('registered-users').replaceChildren()
  }
  async function listUsers(page) {
    const requested=++usersRequest
    const rows=await rpc('registered_users',{p_page:page})
    if (requested !== usersRequest || $('show-users').hidden) return
    userPage=page
    $('users-panel').hidden=false
    $('users-prev').disabled=page===0
    $('users-next').disabled=rows.length<=50
    const list=$('registered-users')
    list.replaceChildren()
    for (const row of rows.slice(0,50)) {
      const item=document.createElement('li')
      item.textContent=(row.login || 'Аккаунт') + (row.is_admin ? ' · администратор' : '')
        + ' · регистрация ' + stamp(row.created_at) + ' · последний вход ' + stamp(row.last_sign_in_at)
      list.append(item)
    }
  }
  $('show-users').onclick=()=>void act($('show-users'),()=>listUsers(0))
  $('users-prev').onclick=()=>void listUsers(userPage-1).catch(error=>message(explain(error)))
  $('users-next').onclick=()=>void listUsers(userPage+1).catch(error=>message(explain(error)))
  $('users-close').onclick=closeUsers
  async function manage(campaign) {
    if (selected?.id !== campaign.id) clearManagement()
    selected = campaign
    $('selected').textContent = campaign.name
    $('management').hidden = false
    const link=$('open-campaign-table'), launch=$('create-campaign-table')
    link.hidden=legacyEnabled; launch.hidden=!legacyEnabled
    const url=new URL('https://ambertrail.onrender.com/campaigns/')
    url.searchParams.set('campaign',campaign.id)
    link.href=url.href
    $('roster').replaceChildren()
    if (!['owner','admin'].includes(campaign.role)) return
    const rows = await rpc('campaign_roster', {p_campaign:campaign.id})
    if (selected !== campaign) return
    for (const row of rows) {
      const item = document.createElement('li')
      item.textContent = row.user_id + ' · ' + roleNames[row.role] + (row.revoked_at ? ' · доступ отозван ' : ' ')
      if (row.role !== 'owner') {
        const select = document.createElement('select')
        select.setAttribute('aria-label', 'Роль участника ' + row.user_id)
        for (const [role, label] of Object.entries(roleNames)) {
          if (role !== 'owner' && role !== 'admin') select.add(new Option(label,role))
        }
        select.value = row.role
        const save = document.createElement('button')
        save.textContent = row.revoked_at ? 'Восстановить доступ' : 'Сохранить роль'
        save.addEventListener('click', () => void act(save, async () => {
          await rpc('set_member',{p_campaign:campaign.id,p_user:row.user_id,p_role:select.value})
          if (selected === campaign) await manage(campaign)
        }))
        item.append(select, save)
        if (!row.revoked_at) {
          const revoke = document.createElement('button')
          revoke.textContent = 'Отозвать доступ'
          revoke.addEventListener('click', () => void act(revoke, async () => {
            await rpc('set_member',{p_campaign:campaign.id,p_user:row.user_id,p_role:null})
            if (selected === campaign) await manage(campaign)
          }))
          item.append(revoke)
        }
      }
      $('roster').append(item)
    }
  }
  function showSession(next, event) {
    const oldUser = session?.user.id
    session = next
    if (event === 'PASSWORD_RECOVERY') recovery = true
    if (event === 'SIGNED_OUT') recovery = false
    $('auth').hidden = Boolean(session) || recovery
    $('recover').hidden = !recovery
    $('account').hidden = !session || recovery
    $('legacy').hidden = !legacyEnabled
    const user = session?.user
    $('email').textContent = user?.email?.endsWith(nicknameDomain)
      ? user.user_metadata?.nickname ?? 'Игрок' : user?.email ?? ''
    if (oldUser !== session?.user.id || recovery) {
      refreshId++
      $('administrator').hidden = true
      $('show-users').hidden = true
      closeUsers()
      closeSheets()
      clearManagement()
      $('campaigns').replaceChildren()
      showSheetChoices([])
      if (channel) void client.removeChannel(channel)
      channel = null
    }
    if (!session || recovery) return
    if (!channel) {
      const user = session.user.id
      void rpc('ensure_profile').catch(() => {
        if (session?.user.id === user) message('Не удалось создать профиль. Проверьте подключение.')
      })
      const current = client.channel('campaign-feed-' + user)
      channel = current
      current.on('postgres_changes', {schema:'public',table:'tarrus_campaign_feed',event:'*',filter:'user_id=eq.' + user}, () => {
        if (channel === current) void refresh().then(()=>refreshSheets()).catch(error=>message(explain(error)))
      }).subscribe(status => {
        if (channel !== current) return
        $('connection').textContent = status === 'SUBSCRIBED'
          ? 'Автообновление подключено.' : 'Автообновление переподключается.'
        if (status === 'SUBSCRIBED') void refresh()
      })
    }
    void refresh()
  }
  async function start() {
    try {
      if (location.protocol === 'file:') throw Error()
      const response = await fetch('./config.json', {cache:'no-store'})
      const config = await response.json()
      if (!window.supabase || !config.url || !config.publishableKey) throw Error()
      legacyEnabled = config.legacyLink === true
      cloudTokens = config.cloudTokens === true
      client = window.supabase.createClient(config.url, config.publishableKey, {
        auth:{flowType:'pkce',storageKey:'tarrus-campaign-auth-v1'}
      })
      client.auth.onAuthStateChange((event, next) => {
        setTimeout(() => showSession(next,event), 0)
      })
      message('')
      window.addEventListener('online', () => {
        void refresh().then(() => refreshSheets()).catch(error => message(explain(error)))
      })
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void refresh()
      })
    } catch { message('Кампании недоступны. Проверьте настройки подключения.') }
  }
  bind('credentials', async (fields, mode) => {
    const nickname = fields.get('nickname').trim().normalize('NFKC').toLowerCase()
    if (!nicknamePattern.test(nickname)) {
      message('Ник должен содержать от 3 до 24 символов. Используйте буквы, цифры, дефис или подчёркивание.')
      return
    }
    const hash = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(nickname))
    const email = Array.from(new Uint8Array(hash), byte=>byte.toString(16).padStart(2,'0')).join('') + nicknameDomain
    const password = fields.get('password')
    if (mode === 'register') {
      if (password.length < 10) { message('Пароль должен содержать минимум 10 символов.'); return }
      const data = await value(client.auth.signUp({email,password,options:{data:{nickname}}}))
      if (!data.session) message('Регистрация недоступна. Попробуйте позже.')
    } else {
      if (!password) { message('Введите пароль.'); return }
      await value(client.auth.signInWithPassword({email,password}))
    }
    $('credentials').elements.password.value = ''
  })
  bind('existing-account', async fields => {
    await value(client.auth.signInWithPassword({email:fields.get('email').trim(),password:fields.get('password')}))
    $('existing-account').reset()
  })
  bind('password', async fields => {
    await value(client.auth.updateUser({password:fields.get('password')}))
    $('password').reset()
    recovery = false
    showSession(session)
    message('Пароль обновлён.')
  })
  $('logout').onclick = () => void act($('logout'),() => value(client.auth.signOut({scope:'local'})))
  $('reload').onclick = () => void act($('reload'),refresh)
  bind('create', async fields => {
    const id=await rpc('create_campaign',{p_name:fields.get('name').trim()})
    $('create').reset()
    await refresh()
    const campaign=sheetChoices.find(item=>item.id===id)
    if(campaign) await openSheets(campaign)
  })
  bind('join', async fields => {
    await rpc('join_campaign',{p_code:fields.get('code').trim()})
    $('join').reset()
    await refresh()
  })
  bind('invite', async fields => {
    const campaign = selected
    if (!campaign) return
    const [invite] = await rpc('create_invite',{p_campaign:campaign.id,p_role:fields.get('role'),p_hours:Number(fields.get('hours')),p_uses:Number(fields.get('uses'))})
    if (selected?.id !== campaign.id) return
    $('code').value = invite.code
    $('invite-result').hidden = false
  })
  bind('character-import',async fields => {
    clearImport()
    const campaign = sheetCampaign
    const source = fields.get('source')
    if (!campaign || !source?.size || source.size > 1000000) {
      message('Выберите JSON-файл размером до 1 МБ.')
      return
    }
    let payload
    try { payload = JSON.parse(await source.text()) }
    catch { message('Не удалось прочитать JSON.'); return }
    if (sheetCampaign !== campaign) return
    if (!Array.isArray(payload?.scores) || payload.scores.length !== 6 || !payload.scores.every(Number.isFinite)) {
      message('Выберите экспортированный лист Тарруса с шестью характеристиками.')
      return
    }
    importDraft = payload
    $('character-preview').textContent = 'К импорту · ' + [payload.name || 'Без имени',payload.className,payload.level && 'ур. ' + payload.level].filter(Boolean).join(' · ')
    $('character-preview').hidden = false
    $('character-confirm').hidden = false
  })
  bind('character-create',async fields => {
    if (!sheetCampaign) return
    const id=await rpc('create_character',{p_campaign:sheetCampaign.id,
      p_payload:{name:fields.get('name').trim(),scores:[8,8,8,8,8,8],level:1},p_import:false})
    location.assign(editorLink(id))
  })
  $('character-confirm').onclick = () => void act($('character-confirm'),async () => {
    const campaign = sheetCampaign
    if (!campaign || !importDraft) return
    await rpc('create_character',{p_campaign:campaign.id,p_payload:importDraft,p_import:true})
    if (sheetCampaign !== campaign) return
    clearImport()
    $('character-import').reset()
    await refreshSheets()
    message('Лист доступен в кампании.')
  })
  $('legacy').onclick = () => void act($('legacy'),async () => {
    const response = await fetch('../api/ecosystem/link',{method:'POST',headers:{Authorization:'Bearer ' + session.access_token}})
    if (response.status === 401) { message('Войдите в существующий аккаунт VTT и подтвердите общий адрес.'); return }
    if (response.status === 409) { message('Один из аккаунтов уже связан с другим аккаунтом.'); return }
    if (!response.ok) throw Error()
    message('Аккаунты связаны.')
  })
  async function tableRequest(path,body) {
    const response=await fetch('../api/'+path,{
      method:'POST',headers:{Authorization:'Bearer '+session.access_token,...(body?{'Content-Type':'application/json'}:{})},
      body:body?JSON.stringify(body):undefined,
    })
    const data=await response.json()
    if(!response.ok) {
      const error=new Error()
      error.tableMessage=typeof data.error==='string'?data.error:'Стол не удалось открыть.'
      throw error
    }
    return data
  }
  $('create-campaign-table').onclick=()=>void act($('create-campaign-table'),async()=>{
    if(!selected||!session)return
    const data=await tableRequest('ecosystem/campaigns/'+encodeURIComponent(selected.id)+'/room')
    location.assign('../room/'+encodeURIComponent(data.id))
  })
  void start()
})()
