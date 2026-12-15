import { supabase } from './lib/supabase'

type SiteUser = {
  id: string
  email: string
  full_name: string
  phone: string
  created_at: string
  banned: boolean
}

type SiteNotification = {
  id: string
  title: string
  message: string
  is_published: boolean
  created_at: string
}

export async function mountAdminControls(): Promise<void> {
  const adminRoot = document.querySelector<HTMLElement>('.admin')
  if (!adminRoot || document.querySelector('#admin-extra-controls')) return

  const section = document.createElement('section')
  section.id = 'admin-extra-controls'
  section.innerHTML = `
    <section class="admin-card" id="maintenance-panel">
      <div class="admin-section-heading"><div><h2>Controle do site</h2><p>Defina a mensagem e a previsão de retorno exibida aos visitantes.</p></div><span class="admin-panel-icon">⚙</span></div>
      <label class="admin-check-label"><input id="maintenance-enabled" type="checkbox"> Ativar modo de manutenção</label>
      <label for="maintenance-ends-at">Previsão de retorno (data e hora)</label>
      <input id="maintenance-ends-at" type="datetime-local">
      <small class="admin-field-help">A contagem regressiva será exibida na página de manutenção. Deixe em branco se ainda não houver previsão.</small>
      <label for="maintenance-message">Mensagem exibida aos visitantes</label>
      <textarea id="maintenance-message" maxlength="500" placeholder="Estamos realizando uma manutenção. Voltaremos em breve."></textarea>
      <button type="button" id="save-maintenance">Salvar configurações</button>
      <div id="maintenance-feedback" class="admin-message" role="status"></div>
    </section>

    <section class="admin-card" id="users-panel">
      <div class="admin-section-heading"><div><h2>Usuários cadastrados</h2><p>Consulte os dados e gerencie o acesso das contas.</p></div><span class="admin-panel-icon">♙</span></div>
      <button type="button" id="refresh-users" class="secondary">Atualizar usuários</button>
      <div id="users-feedback" class="admin-message" role="status"></div>
      <div class="admin-table-wrap">
        <table class="admin-users-table">
          <thead><tr><th>Nome</th><th>E-mail</th><th>Telefone</th><th>Cadastro</th><th>Status</th><th>Ação</th></tr></thead>
          <tbody id="users-table-body"><tr><td colspan="6">Carregando usuários...</td></tr></tbody>
        </table>
      </div>
    </section>

    <section class="admin-card" id="notifications-panel">
      <div class="admin-section-heading"><div><h2>Central de mensagens</h2><p>Envie comunicados diretamente para a caixa de mensagens dos usuários.</p></div><span class="admin-panel-icon">✉</span></div>
      <p class="admin-field-help">Ao publicar, o aviso será entregue às contas cadastradas e aparecerá como não lido na caixa de mensagens de cada usuário.</p>
      <form id="site-notification-form">
        <input type="hidden" name="id">
        <label for="notification-title">Título</label>
        <input id="notification-title" name="title" required minlength="2" maxlength="120" placeholder="Título do aviso">
        <label for="notification-message">Mensagem</label>
        <textarea id="notification-message" name="message" required maxlength="2000" placeholder="Digite o comunicado"></textarea>
        <label class="admin-check-label"><input type="checkbox" name="is_published" checked> Publicar notificação</label>
        <button type="submit" id="save-notification">Publicar notificação</button>
        <button type="button" id="cancel-notification-edit" class="secondary" hidden>Cancelar edição</button>
      </form>
      <div id="notifications-feedback" class="admin-message" role="status"></div>
      <div id="admin-notifications-list" class="admin-extra-list">Carregando notificações...</div>
    </section>

    <section class="admin-card" id="support-admin-panel">
      <div class="admin-section-heading"><div><h2>Atendimento ao usuário</h2><p>Visualize as conversas e responda diretamente pelo painel.</p></div><span class="admin-panel-icon">💬</span></div>
      <button type="button" id="support-refresh" class="secondary">Atualizar conversas</button>
      <div class="support-admin-layout"><div id="support-conversations" class="support-conversations">Carregando conversas...</div><div class="support-chat-area"><div id="support-chat-title">Selecione uma conversa para visualizar as mensagens.</div><div id="support-chat-messages" class="support-chat-messages"></div><form id="support-reply-form"><textarea name="message" maxlength="4000" rows="3" placeholder="Digite sua resposta..." required></textarea><button type="submit">Enviar resposta</button><button type="button" id="support-close-conversation" class="secondary">Encerrar conversa</button></form></div></div>
      <div id="support-feedback" class="admin-message" role="status"></div>
    </section>

    <section class="admin-card" id="analytics-panel">
      <div class="admin-section-heading"><div><h2>Visão geral e estatísticas</h2><p>Indicadores atualizados diretamente do banco de dados.</p></div><span class="admin-panel-icon">▥</span></div>
      <button type="button" id="analytics-refresh" class="secondary">Atualizar indicadores</button>
      <div class="pit-analytics-grid" id="analytics-cards"><div class="pit-analytics-card"><span>Carregando indicadores...</span></div></div>
      <div class="pit-analytics-columns"><div><h3>Plataformas em destaque</h3><div id="analytics-ranking" class="admin-extra-list">Carregando...</div></div><div><h3>Novos usuários</h3><div id="analytics-users" class="admin-extra-list">Carregando...</div></div></div>
      <div id="analytics-feedback" class="admin-message" role="status"></div>
    </section>

    <section class="admin-card" id="news-panel">
      <div class="admin-section-heading"><div><h2>Novidades e publicações</h2><p>Crie um histórico de atualizações para os membros do site.</p></div><span class="admin-panel-icon">✦</span></div>
      <form id="admin-news-form">
        <input type="hidden" name="id">
        <label for="admin-news-title">Título</label><input id="admin-news-title" name="title" required minlength="3" maxlength="140" placeholder="Título da novidade">
        <label for="admin-news-summary">Resumo</label><input id="admin-news-summary" name="summary" maxlength="500" placeholder="Resumo curto para o catálogo">
        <label for="admin-news-cover">Imagem (URL HTTPS opcional)</label><input id="admin-news-cover" name="cover_url" type="url" placeholder="https://...">
        <label for="admin-news-body">Conteúdo</label><textarea id="admin-news-body" name="body" required maxlength="10000" rows="6" placeholder="Escreva a atualização..."></textarea>
        <label class="admin-check-label"><input type="checkbox" name="is_published" checked> Publicar novidade</label>
        <button type="submit">Salvar novidade</button><button type="button" id="news-cancel-edit" class="secondary" hidden>Cancelar edição</button>
      </form>
      <div id="news-feedback" class="admin-message" role="status"></div><div id="admin-news-list" class="admin-extra-list">Carregando novidades...</div>
    </section>

    <section class="admin-card" id="audit-panel">
      <div class="admin-section-heading"><div><h2>Registro de segurança</h2><p>Histórico de ações administrativas e alterações sensíveis.</p></div><span class="admin-panel-icon">⛨</span></div>
      <button type="button" id="audit-refresh" class="secondary">Atualizar registros</button>
      <div class="admin-table-wrap"><table class="admin-users-table"><thead><tr><th>Data</th><th>Ação</th><th>Alvo</th><th>Detalhes</th></tr></thead><tbody id="audit-table-body"><tr><td colspan="4">Carregando...</td></tr></tbody></table></div>
      <div id="audit-feedback" class="admin-message" role="status"></div>
    </section>
  `

  const styles = document.createElement('style')
  styles.textContent = `
    #admin-extra-controls { margin-top: 30px; }
    .admin-section-heading p{margin-top:5px;color:#a99bb7;font-size:13px}
    .admin-panel-icon{width:42px;height:42px;display:grid;place-items:center;border-radius:13px;background:#7136a833;color:#d8b4fe;font-size:21px;flex-shrink:0}
    .admin-field-help{display:block;margin:-8px 0 15px;color:#9e91aa;font-size:12px;line-height:1.5}
    #maintenance-ends-at{max-width:420px}
    .support-admin-layout{display:grid;grid-template-columns:minmax(220px, .8fr) minmax(0,1.5fr);gap:14px;margin-top:16px}
    .support-conversations{max-height:480px;overflow:auto;display:flex;flex-direction:column;gap:8px}
    .support-conversation{width:100%;text-align:left;padding:12px;border:1px solid #392844;border-radius:10px;background:#15101c;color:#eee;cursor:pointer}
    .support-conversation.active{border-color:#a56bd2;background:#24172e}.support-conversation small{display:block;color:#bba9c9;margin-top:5px}
    .support-chat-area{min-width:0}.support-chat-messages{height:340px;overflow:auto;background:#100c17;border:1px solid #30243d;border-radius:10px;padding:12px;margin:10px 0;display:flex;flex-direction:column;gap:9px}
    .support-admin-message{max-width:88%;background:#30223c;color:#fff;padding:10px;border-radius:10px;white-space:pre-wrap;overflow-wrap:anywhere}.support-admin-message.admin{align-self:flex-end;background:#65339a}.support-admin-message small{display:block;font-size:10px;opacity:.7;margin-top:5px}
    #support-reply-form{display:flex;gap:8px;flex-wrap:wrap}#support-reply-form textarea{flex:1;min-width:180px}#support-reply-form button{align-self:stretch}
    @media(max-width:750px){.support-admin-layout{grid-template-columns:1fr}.support-conversations{max-height:230px}.support-chat-messages{height:280px}}
    .pit-analytics-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:12px;margin:18px 0}
    .pit-analytics-card{padding:18px;border:1px solid #39284c;border-radius:14px;background:linear-gradient(145deg,#251532,#120d19);animation:pitRise .45s ease both}
    .pit-analytics-card span{display:block;color:#b8a9c6;font-size:12px}.pit-analytics-card strong{display:block;color:#d8b4fe;font-size:28px;margin-top:8px}
    .pit-analytics-columns{display:grid;grid-template-columns:1fr 1fr;gap:18px}.pit-analytics-columns h3{font-size:15px}
    .pit-rank-row{display:flex;justify-content:space-between;gap:12px;padding:11px;border-bottom:1px solid #30243d;color:#e8dff0}
    @keyframes pitRise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @media(max-width:700px){.pit-analytics-columns{grid-template-columns:1fr}}
    #admin-extra-controls .admin-check-label { display:flex; align-items:center; gap:10px; margin:12px 0 18px; color:#d8cce3; }
    #admin-extra-controls .admin-check-label input { width:auto; margin:0; }
    #admin-extra-controls button { cursor:pointer; }
    #admin-extra-controls button:disabled { opacity:.55; cursor:wait; }
    .admin-table-wrap { width:100%; overflow-x:auto; margin-top:18px; }
    .admin-users-table { width:100%; border-collapse:collapse; min-width:760px; font-size:13px; }
    .admin-users-table th,.admin-users-table td { padding:12px 10px; text-align:left; border-bottom:1px solid #30243d; }
    .admin-users-table th { color:#c9a7ef; }
    .admin-users-table td { color:#e7e0ed; }
    .admin-users-table button,.admin-extra-list button { padding:8px 11px; border:0; border-radius:7px; background:#7136a8; color:white; }
    .admin-users-table button.unban { background:#25634b; }
    .admin-extra-item { border:1px solid #30243d; border-radius:10px; padding:14px; margin-top:12px; background:#100c17; }
    .admin-extra-item p { white-space:pre-wrap; overflow-wrap:anywhere; }
    .admin-extra-item small { color:#a99bb7; }
    .admin-extra-item .actions { display:flex; gap:8px; flex-wrap:wrap; }
    .admin-extra-item .danger { background:#8c303b; }
    #admin-extra-controls .admin-message.error { color:#ff929b; }
    @media(max-width:650px){ #admin-extra-controls .admin-card { padding:17px; } }
  `
  document.head.appendChild(styles)
  adminRoot.appendChild(section)

  const call = async <T,>(body: Record<string, unknown>): Promise<T> => {
    const { data, error } = await supabase.functions.invoke('pitbull-admin', { body })
    if (error) throw new Error(error.message || 'Falha ao comunicar com o servidor.')
    if (data?.error) throw new Error(String(data.error))
    return data as T
  }

  const feedback = (id: string, message: string, isError = false) => {
    const el = document.getElementById(id)
    if (!el) return
    el.textContent = message
    el.classList.toggle('error', isError)
  }

  const loadSettings = async () => {
    try {
      const result = await call<{settings:{maintenance_enabled:boolean;maintenance_message:string;maintenance_ends_at:string|null}}>({action:'get_admin_settings'})
      ;(document.querySelector<HTMLInputElement>('#maintenance-enabled')!).checked = result.settings.maintenance_enabled
      ;(document.querySelector<HTMLTextAreaElement>('#maintenance-message')!).value = result.settings.maintenance_message
      const endsAtInput=document.querySelector<HTMLInputElement>('#maintenance-ends-at')!
      if(result.settings.maintenance_ends_at){const date=new Date(result.settings.maintenance_ends_at);date.setMinutes(date.getMinutes()-date.getTimezoneOffset());endsAtInput.value=date.toISOString().slice(0,16)}else{endsAtInput.value=''}
    } catch (error) { feedback('maintenance-feedback', error instanceof Error ? error.message : 'Erro ao carregar.', true) }
  }

  const loadUsers = async () => {
    const tbody = document.querySelector<HTMLTableSectionElement>('#users-table-body')!
    tbody.innerHTML = '<tr><td colspan="6">Carregando usuários...</td></tr>'
    try {
      const result = await call<{users:SiteUser[]}>({action:'list_users'})
      if (!result.users.length) { tbody.innerHTML = '<tr><td colspan="6">Nenhum usuário cadastrado.</td></tr>'; return }
      tbody.innerHTML = result.users.map(user => `
        <tr>
          <td>${escapeText(user.full_name || 'Sem nome')}</td>
          <td>${escapeText(user.email)}</td>
          <td>${escapeText(user.phone || '—')}</td>
          <td>${user.created_at ? new Date(user.created_at).toLocaleDateString('pt-BR') : '—'}</td>
          <td>${user.banned ? 'Bloqueado' : 'Ativo'}</td>
          <td><button type="button" data-user-id="${escapeText(user.id)}" data-banned="${user.banned}" class="${user.banned ? 'unban' : ''}">${user.banned ? 'Desbloquear' : 'Bloquear'}</button></td>
        </tr>`).join('')
    } catch (error) {
      tbody.innerHTML = '<tr><td colspan="6">Não foi possível carregar os usuários.</td></tr>'
      feedback('users-feedback', error instanceof Error ? error.message : 'Erro ao carregar usuários.', true)
    }
  }

  const loadNotifications = async () => {
    const list = document.querySelector<HTMLDivElement>('#admin-notifications-list')!
    list.textContent = 'Carregando notificações...'
    try {
      const result = await call<{notifications:SiteNotification[]}>({action:'list_admin_notifications'})
      if (!result.notifications.length) { list.textContent = 'Nenhuma notificação cadastrada.'; return }
      list.innerHTML = result.notifications.map(item => `
        <article class="admin-extra-item">
          <strong>${escapeText(item.title)}</strong>
          <p>${escapeText(item.message)}</p>
          <small>${item.is_published ? 'Publicada' : 'Rascunho'} · ${new Date(item.created_at).toLocaleString('pt-BR')}</small>
          <div class="actions">
            <button type="button" data-edit-notification="${escapeText(item.id)}">Editar</button>
            <button type="button" class="danger" data-delete-notification="${escapeText(item.id)}">Excluir</button>
          </div>
        </article>`).join('')
    } catch (error) { list.textContent = 'Não foi possível carregar as notificações.'; feedback('notifications-feedback', error instanceof Error ? error.message : 'Erro ao carregar.', true) }
  }

  function escapeText(value: string): string {
    return value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!))
  }

  document.querySelector<HTMLButtonElement>('#save-maintenance')!.addEventListener('click', async event => {
    const button = event.currentTarget as HTMLButtonElement
    button.disabled = true
    try {
      await call({action:'update_admin_settings', maintenance_enabled:document.querySelector<HTMLInputElement>('#maintenance-enabled')!.checked, maintenance_message:document.querySelector<HTMLTextAreaElement>('#maintenance-message')!.value, maintenance_ends_at:document.querySelector<HTMLInputElement>('#maintenance-ends-at')!.value ? new Date(document.querySelector<HTMLInputElement>('#maintenance-ends-at')!.value).toISOString() : null})
      feedback('maintenance-feedback','Configurações de manutenção salvas.')
    } catch (error) { feedback('maintenance-feedback', error instanceof Error ? error.message : 'Erro ao salvar.', true) }
    finally { button.disabled = false }
  })

  document.querySelector<HTMLButtonElement>('#refresh-users')!.addEventListener('click', () => void loadUsers())
  document.querySelector<HTMLTableSectionElement>('#users-table-body')!.addEventListener('click', async event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-user-id]')
    if (!button) return
    button.disabled = true
    try {
      await call({action:'set_user_ban', user_id:button.dataset.userId, banned:button.dataset.banned !== 'true'})
      feedback('users-feedback','Status do usuário atualizado.')
      await loadUsers()
    } catch (error) { feedback('users-feedback', error instanceof Error ? error.message : 'Erro ao atualizar.', true); button.disabled = false }
  })

  const notificationForm = document.querySelector<HTMLFormElement>('#site-notification-form')!
  const resetNotificationForm = () => {
    notificationForm.reset()
    ;(notificationForm.elements.namedItem('id') as HTMLInputElement).value = ''
    ;(notificationForm.querySelector<HTMLButtonElement>('#save-notification')!).textContent = 'Publicar notificação'
    document.querySelector<HTMLButtonElement>('#cancel-notification-edit')!.hidden = true
  }
  notificationForm.addEventListener('submit', async event => {
    event.preventDefault()
    const data = new FormData(notificationForm)
    const button = document.querySelector<HTMLButtonElement>('#save-notification')!
    button.disabled = true
    try {
      await call({action:'save_notification', id:String(data.get('id') || '') || null, title:String(data.get('title') || ''), message:String(data.get('message') || ''), is_published:data.get('is_published') === 'on'})
      feedback('notifications-feedback','Notificação salva com sucesso.')
      resetNotificationForm()
      await loadNotifications()
    } catch (error) { feedback('notifications-feedback', error instanceof Error ? error.message : 'Erro ao salvar.', true) }
    finally { button.disabled = false }
  })
  document.querySelector<HTMLButtonElement>('#cancel-notification-edit')!.addEventListener('click', resetNotificationForm)
  document.querySelector<HTMLDivElement>('#admin-notifications-list')!.addEventListener('click', async event => {
    const target = event.target as HTMLElement
    const edit = target.closest<HTMLButtonElement>('[data-edit-notification]')
    const remove = target.closest<HTMLButtonElement>('[data-delete-notification]')
    if (edit) {
      const result = await call<{notifications:SiteNotification[]}>({action:'list_admin_notifications'})
      const item = result.notifications.find(n => n.id === edit.dataset.editNotification)
      if (!item) return
      ;(notificationForm.elements.namedItem('id') as HTMLInputElement).value = item.id
      ;(notificationForm.elements.namedItem('title') as HTMLInputElement).value = item.title
      ;(notificationForm.elements.namedItem('message') as HTMLTextAreaElement).value = item.message
      ;(notificationForm.elements.namedItem('is_published') as HTMLInputElement).checked = item.is_published
      document.querySelector<HTMLButtonElement>('#save-notification')!.textContent = 'Atualizar notificação'
      document.querySelector<HTMLButtonElement>('#cancel-notification-edit')!.hidden = false
      notificationForm.scrollIntoView({behavior:'smooth',block:'center'})
    }
    if (remove && confirm('Deseja realmente excluir esta notificação?')) {
      try { await call({action:'delete_notification',id:remove.dataset.deleteNotification}); feedback('notifications-feedback','Notificação excluída.'); await loadNotifications() }
      catch (error) { feedback('notifications-feedback', error instanceof Error ? error.message : 'Erro ao excluir.', true) }
    }
  })

  let selectedSupportConversation = ''
  const supportList = document.querySelector<HTMLDivElement>('#support-conversations')!
  const supportMessages = document.querySelector<HTMLDivElement>('#support-chat-messages')!
  const supportTitle = document.querySelector<HTMLDivElement>('#support-chat-title')!
  const loadSupportConversations = async () => {
    try {
      const result = await call<{conversations:Array<{id:string;subject:string;status:string;last_message_at:string;unread_count:number;profile:{full_name:string;email:string}|null}>}>({action:'support_admin_list'})
      if (!result.conversations.length) { supportList.textContent = 'Nenhuma conversa iniciada.'; return }
      supportList.innerHTML = result.conversations.map(c => `<button type="button" class="support-conversation ${c.id===selectedSupportConversation?'active':''}" data-support-id="${escapeText(c.id)}"><strong>${escapeText(c.profile?.full_name || c.profile?.email || 'Usuário')}</strong><small>${escapeText(c.subject)} · ${escapeText(c.status)}${c.unread_count ? ` · ${c.unread_count} não lida(s)` : ''}</small><small>${new Date(c.last_message_at).toLocaleString('pt-BR')}</small></button>`).join('')
    } catch(e) { supportList.textContent = e instanceof Error ? e.message : 'Falha ao carregar conversas.' }
  }
  const loadSupportMessages = async (id:string) => {
    selectedSupportConversation=id
    try {
      const result=await call<{conversation:{id:string;status:string;subject:string};messages:Array<{sender_role:string;body:string;created_at:string}>}>({action:'support_admin_messages',conversation_id:id})
      supportTitle.textContent=`${result.conversation.subject} · ${result.conversation.status}`
      supportMessages.innerHTML=result.messages.length?result.messages.map(m=>`<div class="support-admin-message ${m.sender_role==='admin'?'admin':''}">${escapeText(m.body)}<small>${m.sender_role==='admin'?'Administrador':'Usuário'} · ${new Date(m.created_at).toLocaleString('pt-BR')}</small></div>`).join(''):'Nenhuma mensagem.'
      supportMessages.scrollTop=supportMessages.scrollHeight
      await loadSupportConversations()
    } catch(e) { feedback('support-feedback',e instanceof Error?e.message:'Falha ao abrir conversa.',true) }
  }
  supportList.addEventListener('click',event=>{const button=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-support-id]');if(button)void loadSupportMessages(button.dataset.supportId!)})
  document.querySelector<HTMLButtonElement>('#support-refresh')!.addEventListener('click',()=>void loadSupportConversations())
  document.querySelector<HTMLFormElement>('#support-reply-form')!.addEventListener('submit',async event=>{
    event.preventDefault(); if(!selectedSupportConversation){feedback('support-feedback','Selecione uma conversa.',true);return}
    const form=event.currentTarget as HTMLFormElement, input=form.elements.namedItem('message') as HTMLTextAreaElement, button=form.querySelector<HTMLButtonElement>('button[type="submit"]')!
    const message=input.value.trim();if(!message)return;button.disabled=true
    try{await call({action:'support_admin_reply',conversation_id:selectedSupportConversation,message});input.value='';feedback('support-feedback','Resposta enviada.');await loadSupportMessages(selectedSupportConversation)}catch(e){feedback('support-feedback',e instanceof Error?e.message:'Falha ao enviar resposta.',true)}finally{button.disabled=false}
  })
  document.querySelector<HTMLButtonElement>('#support-close-conversation')!.addEventListener('click',async()=>{
    if(!selectedSupportConversation)return
    try{await call({action:'support_admin_status',conversation_id:selectedSupportConversation,status:'closed'});feedback('support-feedback','Conversa encerrada.');await loadSupportMessages(selectedSupportConversation)}catch(e){feedback('support-feedback',e instanceof Error?e.message:'Falha ao encerrar conversa.',true)}
  })
  await loadSupportConversations()
  window.setInterval(()=>{void loadSupportConversations();if(selectedSupportConversation)void loadSupportMessages(selectedSupportConversation)},10000)

  const analyticsCards=document.querySelector<HTMLDivElement>('#analytics-cards')!
  const loadAnalytics=async()=>{
    try{
      const {analytics}=await call<{analytics:{users:number;views:number;favorites:number;activities_7d:number;open_support:number;platforms:number;ranking:Array<{id:string;name:string;views_7d:number;favorites:number;published:boolean}>;recent_users:Array<{id:string;email:string;full_name:string;created_at:string}>}}>({action:'admin_analytics'})
      const cards=[['Usuários',analytics.users],['Visualizações',analytics.views],['Favoritos',analytics.favorites],['Atividades (7 dias)',analytics.activities_7d],['Atendimentos abertos',analytics.open_support],['Plataformas',analytics.platforms]]
      analyticsCards.innerHTML=cards.map(([label,value])=>`<div class="pit-analytics-card"><span>${label}</span><strong>${Number(value).toLocaleString('pt-BR')}</strong></div>`).join('')
      document.querySelector<HTMLDivElement>('#analytics-ranking')!.innerHTML=analytics.ranking.length?analytics.ranking.map((p,i)=>`<div class="pit-rank-row"><span>${i+1}. ${escapeText(p.name)}</span><small>${p.views_7d} visitas · ${p.favorites} favoritos</small></div>`).join(''):'Sem dados de acesso ainda.'
      document.querySelector<HTMLDivElement>('#analytics-users')!.innerHTML=analytics.recent_users.length?analytics.recent_users.map(u=>`<div class="pit-rank-row"><span>${escapeText(u.full_name||u.email||'Usuário')}</span><small>${new Date(u.created_at).toLocaleDateString('pt-BR')}</small></div>`).join(''):'Nenhum usuário.'
      feedback('analytics-feedback','Indicadores atualizados.')
    }catch(e){feedback('analytics-feedback',e instanceof Error?e.message:'Falha ao carregar indicadores.',true)}
  }
  document.querySelector<HTMLButtonElement>('#analytics-refresh')!.addEventListener('click',()=>void loadAnalytics())

  type NewsItem={id:string;title:string;summary:string;body:string;cover_url:string|null;is_published:boolean;created_at:string}
  const newsForm=document.querySelector<HTMLFormElement>('#admin-news-form')!
  const newsList=document.querySelector<HTMLDivElement>('#admin-news-list')!
  let newsItems:NewsItem[]=[]
  const resetNews=()=>{newsForm.reset();(newsForm.elements.namedItem('id') as HTMLInputElement).value='';(newsForm.querySelector('[name="is_published"]') as HTMLInputElement).checked=true;document.querySelector<HTMLButtonElement>('#news-cancel-edit')!.hidden=true}
  const loadNews=async()=>{
    try{const result=await call<{news:NewsItem[]}>({action:'admin_news_list'});newsItems=result.news;newsList.innerHTML=newsItems.length?newsItems.map(n=>`<article class="admin-extra-item"><strong>${escapeText(n.title)}</strong><p>${escapeText(n.summary||n.body.slice(0,180))}</p><small>${n.is_published?'Publicada':'Rascunho'} · ${new Date(n.created_at).toLocaleString('pt-BR')}</small><div class="actions"><button type="button" data-news-edit="${escapeText(n.id)}">Editar</button><button type="button" class="danger" data-news-delete="${escapeText(n.id)}">Excluir</button></div></article>`).join(''):'Nenhuma novidade cadastrada.'}catch(e){newsList.textContent=e instanceof Error?e.message:'Falha ao carregar novidades.'}
  }
  newsForm.addEventListener('submit',async event=>{event.preventDefault();const fd=new FormData(newsForm);const submit=newsForm.querySelector<HTMLButtonElement>('button[type="submit"]')!;submit.disabled=true;try{await call({action:'admin_news_save',id:String(fd.get('id')||'')||null,title:String(fd.get('title')||''),summary:String(fd.get('summary')||''),cover_url:String(fd.get('cover_url')||'')||null,body:String(fd.get('body')||''),is_published:fd.get('is_published')==='on'});feedback('news-feedback','Novidade salva com sucesso.');resetNews();await loadNews();}catch(e){feedback('news-feedback',e instanceof Error?e.message:'Falha ao salvar.',true)}finally{submit.disabled=false}})
  document.querySelector<HTMLButtonElement>('#news-cancel-edit')!.addEventListener('click',resetNews)
  newsList.addEventListener('click',async event=>{const target=event.target as HTMLElement;const edit=target.closest<HTMLButtonElement>('[data-news-edit]');const del=target.closest<HTMLButtonElement>('[data-news-delete]');if(edit){const n=newsItems.find(x=>x.id===edit.dataset.newsEdit);if(!n)return;(newsForm.elements.namedItem('id') as HTMLInputElement).value=n.id;(newsForm.elements.namedItem('title') as HTMLInputElement).value=n.title;(newsForm.elements.namedItem('summary') as HTMLInputElement).value=n.summary;(newsForm.elements.namedItem('cover_url') as HTMLInputElement).value=n.cover_url||'';(newsForm.elements.namedItem('body') as HTMLTextAreaElement).value=n.body;(newsForm.elements.namedItem('is_published') as HTMLInputElement).checked=n.is_published;document.querySelector<HTMLButtonElement>('#news-cancel-edit')!.hidden=false;newsForm.scrollIntoView({behavior:'smooth',block:'center'})}if(del&&confirm('Excluir esta novidade?')){try{await call({action:'admin_news_delete',id:del.dataset.newsDelete});feedback('news-feedback','Novidade excluída.');await loadNews()}catch(e){feedback('news-feedback',e instanceof Error?e.message:'Falha ao excluir.',true)}}})
  const loadAudit=async()=>{const body=document.querySelector<HTMLTableSectionElement>('#audit-table-body')!;try{const result=await call<{logs:Array<{created_at:string;action:string;target_type:string|null;target_id:string|null;details:Record<string,unknown>}>}>({action:'admin_audit_list'});body.innerHTML=result.logs.length?result.logs.map(log=>`<tr><td>${new Date(log.created_at).toLocaleString('pt-BR')}</td><td>${escapeText(log.action)}</td><td>${escapeText(log.target_type||'—')}<br><small>${escapeText(log.target_id||'')}</small></td><td>${escapeText(JSON.stringify(log.details||{}))}</td></tr>`).join(''):'Nenhuma ação registrada.'}catch(e){body.innerHTML='<tr><td colspan="4">Não foi possível carregar os registros.</td></tr>';feedback('audit-feedback',e instanceof Error?e.message:'Falha ao carregar auditoria.',true)}}
  document.querySelector<HTMLButtonElement>('#audit-refresh')!.addEventListener('click',()=>void loadAudit())
  await Promise.all([loadSettings(),loadUsers(),loadNotifications(),loadAnalytics(),loadNews(),loadAudit()])
}
