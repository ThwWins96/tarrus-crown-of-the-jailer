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

  async function value(result) {
    const { data, error } = await result
    if (error) throw error
    return data
  }
  const rpc = (name, args) => value(client.rpc('tarrus_' + name, args))
  function explain(error) {
    if (error.code === '42501') return 'У этого аккаунта нет доступа к операции.'
    if (error.code === 'invalid_credentials') return 'Проверьте логин и пароль.'
    if (error.code === 'user_already_exists' || error.code === 'email_exists') return 'Такой логин уже занят. Выберите другой или войдите с вашим паролем.'
    if (error.status === 429) return 'Слишком много попыток. Подождите и попробуйте снова.'
    if (error.code === 'email_not_confirmed') return 'Подтвердите адрес электронной почты.'
    if (error.code === '22023') return 'Проверьте параметры или срок действия приглашения.'
    if (error.code === '23514' || error.code === '23502') return 'Проверьте введённые данные.'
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
      /** @type {Campaign[]} */
      const campaigns = rows.map(row => admin ? {...row,role:'admin'} : {...row.campaign,role:row.role})
      $('campaigns').replaceChildren()
      if (!campaigns.length) {
        const item = document.createElement('li')
        item.textContent = 'Нет доступных кампаний.'
        $('campaigns').append(item)
      }
      for (const campaign of campaigns) {
        const item = document.createElement('li')
        item.textContent = campaign.name + ' · ' + roleNames[campaign.role] + ' '
        if (canManage(campaign.role)) {
          const button = document.createElement('button')
          button.textContent = 'Управлять'
          button.addEventListener('click', () => void act(button, () => manage(campaign)))
          item.append(button)
        }
        $('campaigns').append(item)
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
      message('Не удалось получить список кампаний.')
    }
  }
  async function manage(campaign) {
    if (selected?.id !== campaign.id) clearManagement()
    selected = campaign
    $('selected').textContent = campaign.name
    $('management').hidden = false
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
      clearManagement()
      $('campaigns').replaceChildren()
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
        if (channel === current) void refresh()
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
      client = window.supabase.createClient(config.url, config.publishableKey, {
        auth:{flowType:'pkce',storageKey:'tarrus-campaign-auth-v1'}
      })
      client.auth.onAuthStateChange((event, next) => {
        setTimeout(() => showSession(next,event), 0)
      })
      message('')
      window.addEventListener('online', () => void refresh())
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
    await rpc('create_campaign',{p_name:fields.get('name').trim()})
    $('create').reset()
    await refresh()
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
  $('legacy').onclick = () => void act($('legacy'),async () => {
    const response = await fetch('../api/ecosystem/link',{method:'POST',headers:{Authorization:'Bearer ' + session.access_token}})
    if (response.status === 401) { message('Войдите в существующий аккаунт VTT и подтвердите общий адрес.'); return }
    if (response.status === 409) { message('Один из аккаунтов уже связан с другим аккаунтом.'); return }
    if (!response.ok) throw Error()
    message('Аккаунты связаны.')
  })
  void start()
})()
