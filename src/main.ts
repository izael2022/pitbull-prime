import './style.css'
import { supabase } from './lib/supabase'
import { initAdmin } from './admin'
import { initAuth } from './auth'

// ==========================================
// PAINEL ADMINISTRATIVO
// ==========================================

const appPath = window.location.pathname.startsWith(import.meta.env.BASE_URL)
  ? '/' + window.location.pathname.slice(import.meta.env.BASE_URL.length).replace(/^\\/+/, '')
  : window.location.pathname

if (appPath === '/admin') {
  initAdmin()
} else if (appPath === '/login') {
  void initAuth()
} else {

// ==========================================
// TIPAGENS
// ==========================================

interface Platform {
  id: string
  name: string
  description: string
  category: string
  destination_url: string
  image_path: string | null
  badge: string
  is_published: boolean
  sort_order: number
}

interface SiteBanner {
  id: string
  title: string
  description: string
  image_path: string | null
  button_label: string
  destination_url: string | null
  is_published: boolean
  starts_at: string | null
  ends_at: string | null
  sort_order: number
  display_duration_seconds?: number
  auto_advance?: boolean
}

// ==========================================
// ESTADO
// ==========================================

let platforms: Platform[] = []
let banners: SiteBanner[] = []
let selectedCategory = 'Todas'
let searchTerm = ''
let favoritePlatformIds = new Set<string>()
let showFavoritesOnly = false

// Carrega os favoritos vinculados à conta autenticada.
async function refreshFavorites(): Promise<void> {
  const { data: { session } } = await supabase.auth.getSession()

  if (!session) {
    favoritePlatformIds.clear()
    if (showFavoritesOnly) {
      showFavoritesOnly = false
      selectedCategory = 'Todas'
      categoryButtons.forEach(button => {
        button.classList.toggle('active', button.dataset.category === 'Todas')
      })
    }
    renderPlatforms()
    return
  }

  const { data, error } = await supabase.functions.invoke('pitbull-admin', {
    body: { action: 'user_favorites_list' }
  })

  if (error || data?.error) {
    console.error('Não foi possível carregar os favoritos:', error || data?.error)
    return
  }

  favoritePlatformIds = new Set<string>(
    (data?.favorites || []).map((item: { platform_id: string }) => item.platform_id)
  )
  renderPlatforms()
}

// ==========================================
// SEGURANÇA
// ==========================================

function escapeHTML(value: string): string {
  return value.replace(/[&<>"']/g, char => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    }

    return entities[char]
  })
}

function validURL(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

// ==========================================
// IMAGENS
// ==========================================

function getPlatformImage(path: string | null): string {
  if (!path) return ''

  if (validURL(path)) return path

  return supabase.storage
    .from('platform-logos')
    .getPublicUrl(path).data.publicUrl
}

function getBannerImage(path: string | null): string {
  if (!path) return ''

  if (validURL(path)) return path

  return supabase.storage
    .from('site-banners')
    .getPublicUrl(path).data.publicUrl
}

// ==========================================
// ESTRUTURA DO SITE
// ==========================================

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <header class="header">
    <a href="#inicio" class="brand" aria-label="PITBULL PRIME - Início">
      <img src="${import.meta.env.BASE_URL}pitbull-prime-logo-transparent.png" alt="PITBULL PRIME" class="brand-logo-image">
    </a>

    <nav class="navigation">
      <a href="#inicio">Início</a>
      <a href="#plataformas">Plataformas</a>
      <a href="#novidades">Novidades</a>
    </nav>

    <div class="header-actions">
      <button type="button" class="profile-trigger" id="profile-trigger" aria-label="Meu perfil" hidden>Minha conta</button>
      <button type="button" class="inbox-trigger" id="inbox-trigger" aria-label="Abrir caixa de mensagens" hidden><span class="inbox-trigger-icon">✉</span><span class="inbox-unread-badge" id="inbox-unread-badge" hidden>0</span></button>
      <a href="${import.meta.env.BASE_URL}login" class="header-login">Entrar</a>
      <a href="#plataformas" class="header-button">Explorar agora</a>
    </div>
  </header>

  <main>

    <section class="hero-section" id="inicio">
      <div class="hero-content">
        <span class="eyebrow">
          ✦ SEU UNIVERSO DE PLATAFORMAS
        </span>

        <h1>
          TUDO EM UM SÓ
          <span>LUGAR.</span>
        </h1>

        <p>
          Descubra novas plataformas, acompanhe os lançamentos
          e encontre tudo em um só lugar.
        </p>

        <a href="#plataformas" class="main-button">
          EXPLORAR PLATAFORMAS <span>→</span>
        </a>

        <div class="hero-stats">
          <div>
            <strong>24/7</strong>
            <small>ACESSO AO SITE</small>
          </div>

          <div>
            <strong>100%</strong>
            <small>ORGANIZADO</small>
          </div>
        </div>
      </div>

      <div class="hero-decoration hero-santa-wrap" aria-hidden="true">
        <div class="hero-santa-glow"></div>
        <img class="hero-santa" src="/santa-hero.png" alt="Papai Noel da edição especial de Natal PITBULL PRIME">
      </div>

      <div class="christmas-feature-cards" aria-label="Destaques PITBULL PRIME">
        <article class="christmas-feature-card"><span class="feature-icon">♛</span><div><strong>Plataformas<br>Confiáveis</strong><small>Apenas sites verificados.</small></div></article>
        <article class="christmas-feature-card"><span class="feature-icon">ϟ</span><div><strong>Novidades<br>Sempre</strong><small>Fique por dentro dos lançamentos.</small></div></article>
        <article class="christmas-feature-card"><span class="feature-icon">◇</span><div><strong>Segurança<br>e Privacidade</strong><small>Seus dados sempre protegidos.</small></div></article>
      </div>
    </section>

    <section class="platform-section" id="plataformas">
      <div class="section-heading">
        <div>
          <span class="eyebrow">NOSSO CATÁLOGO</span>

          <h2>
            PLATAFORMAS
            <span>DISPONÍVEIS</span>
          </h2>

          <p>
            Encontre aqui nossas plataformas e lançamentos.
          </p>
        </div>
      </div>

      <div class="search-area">
        <input
          type="search"
          id="search-platform"
          placeholder="Pesquisar plataforma..."
          aria-label="Pesquisar plataforma"
        />
      </div>

      <div class="category-list">
        <button class="category active" data-category="Todas">
          Todas
        </button>

        <button class="category" data-category="Plataforma free">
          Plataforma free
        </button>

        <button class="category" data-category="Plataforma antiga">
          Plataforma antiga
        </button>

        <button class="category" data-category="Plataforma recente">
          Plataforma recente
        </button>

        <button class="category" data-category="Plataforma lançamento">
          Plataforma lançamento
        </button>
        <button class="category" data-category="__favoritos">
          ♥ Favoritos
        </button>
      </div>

      <div class="platform-grid" id="platform-grid">
        <p class="empty-message">
          Carregando plataformas...
        </p>
      </div>
    </section>

    <section class="news-section" id="novidades">
      <span class="eyebrow">FIQUE POR DENTRO</span>

      <h2>
        SEMPRE TEM
        <span>NOVIDADE.</span>
      </h2>

      <p>
        Novas plataformas serão adicionadas ao nosso catálogo.
        Volte sempre para conferir as novidades.
      </p>
    </section>

  </main>

  <footer class="footer">
    <a href="#inicio" class="brand" aria-label="PITBULL PRIME - Início">
      <img src="${import.meta.env.BASE_URL}pitbull-prime-logo-transparent.png" alt="PITBULL PRIME" class="brand-logo-image">
    </a>

    <p>
      © 2026 PITBULL PRIME. Todos os direitos reservados.
    </p>
  </footer>
`

// ==========================================
// AUTENTICAÇÃO NO CABEÇALHO
// ==========================================

const headerAuthLink = document.querySelector<HTMLAnchorElement>(
  '.header-login'
)

function updateHeaderAuth(isLoggedIn: boolean): void {
  if (!headerAuthLink) return

  headerAuthLink.textContent = isLoggedIn ? 'Sair' : 'Entrar'
  headerAuthLink.href = isLoggedIn ? '#sair' : `${import.meta.env.BASE_URL}login`
  const profileButton = document.querySelector<HTMLButtonElement>('#profile-trigger')
  if (profileButton) profileButton.hidden = !isLoggedIn
}

headerAuthLink?.addEventListener('click', async event => {
  // Interrompe a navegação imediatamente quando o botão for Sair.
  if (headerAuthLink.href.endsWith('#sair')) {
    event.preventDefault()

    const { error } = await supabase.auth.signOut()

    if (error) {
      console.error('Erro ao sair da conta:', error)
      return
    }

    updateHeaderAuth(false)
  }
})

// Verifica se já existe uma sessão salva neste navegador.
void supabase.auth.getSession().then(({ data, error }) => {
  if (error) {
    console.error('Erro ao verificar sessão:', error)
    return
  }

  updateHeaderAuth(Boolean(data.session))
})

// PERFIL DO USUÁRIO: edição de dados, foto e senha.
function mountProfile(): void {
  const trigger = document.querySelector<HTMLButtonElement>('#profile-trigger')
  if (!trigger || document.querySelector('#pit-profile-overlay')) return

  const overlay = document.createElement('div')
  overlay.id = 'pit-profile-overlay'
  overlay.className = 'pit-profile-overlay'
  overlay.hidden = true
  overlay.innerHTML = `
    <section class="pit-profile-card" role="dialog" aria-modal="true" aria-labelledby="pit-profile-title">
      <header><div><small>✦ EDIÇÃO ESPECIAL DE NATAL</small><h2 id="pit-profile-title">Meu perfil</h2><p class="pit-profile-holiday-subtitle">Sua área exclusiva na PITBULL PRIME</p></div><button type="button" class="pit-profile-close" aria-label="Fechar">×</button></header>
      <section class="pit-client-dashboard">
        <div class="pit-client-stat"><span>Favoritos salvos</span><strong data-client-favorites>—</strong></div>
        <div class="pit-client-stat"><span>Atividades registradas</span><strong data-client-activities>—</strong></div>
        <div class="pit-client-activity"><strong>Atividade recente</strong><div data-client-activity-list>Carregando...</div></div>
      </section>
      <form class="pit-profile-form">
        <div class="pit-profile-avatar-wrap"><img class="pit-profile-avatar" alt="Foto do perfil"><label class="pit-profile-photo-label">Alterar foto<input class="pit-profile-photo" type="file" accept="image/png,image/jpeg,image/webp"></label></div>
        <label>Nome completo<input name="full_name" type="text" minlength="2" maxlength="100" required></label>
        <label>E-mail<input name="email" type="email" readonly></label>
        <label>Telefone<input name="phone" type="tel" maxlength="20" required></label>
        <div class="pit-profile-message" role="status" aria-live="polite"></div>
        <button class="pit-profile-save" type="submit">Salvar alterações</button>
      </form>
      <form class="pit-profile-password-form">
        <h3>Alterar senha</h3>
        <label>Nova senha<input name="password" type="password" minlength="8" autocomplete="new-password" required placeholder="Mínimo de 8 caracteres"></label>
        <label>Confirmar nova senha<input name="confirm" type="password" minlength="8" autocomplete="new-password" required></label>
        <div class="pit-profile-password-message" role="status" aria-live="polite"></div>
        <button type="submit">Atualizar senha</button>
      </form>
    </section>`
  document.body.appendChild(overlay)

  const style = document.createElement('style')
  style.textContent = `
    .profile-trigger[hidden]{display:none}.profile-trigger{border:1px solid #4b3560;border-radius:11px;background:#21152d;color:#ead7ff;padding:10px 13px;font-weight:800;cursor:pointer}
    .pit-profile-overlay{position:fixed;inset:0;z-index:10001;background:#05030bdc;backdrop-filter:blur(5px);display:grid;place-items:center;padding:18px;overflow:auto}
    .pit-profile-overlay[hidden]{display:none}.pit-profile-card{width:min(100%,520px);max-height:calc(100vh - 36px);overflow:auto;border:1px solid #573b70;border-radius:18px;background:linear-gradient(155deg,#21152e,#100c17);color:#fff;box-shadow:0 25px 80px #0009;padding:22px}
    .pit-profile-card header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:18px}.pit-profile-card header small{color:#c084fc;font-size:10px;font-weight:900;letter-spacing:2px}.pit-profile-card h2{margin:5px 0;font-size:24px}.pit-profile-close{border:0;background:#352342;color:#fff;border-radius:10px;font-size:25px;width:38px;height:38px;cursor:pointer}
    .pit-client-dashboard{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 20px}
    .pit-client-stat,.pit-client-activity{border:1px solid #49345b;border-radius:12px;background:linear-gradient(140deg,#281936,#15101e);padding:13px;animation:pitClientIn .4s ease both}
    .pit-client-stat span{display:block;color:#bba9c9;font-size:11px}.pit-client-stat strong{display:block;color:#d8b4fe;font-size:24px;margin-top:5px}
    .pit-client-activity{grid-column:1/-1}.pit-client-activity>strong{font-size:13px}.pit-client-activity [data-client-activity-list]{margin-top:8px;display:grid;gap:7px}
    .pit-client-activity-item{display:flex;justify-content:space-between;gap:10px;color:#d8cce3;font-size:11px;border-top:1px solid #3a2a47;padding-top:7px}
    @keyframes pitClientIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
    .pit-profile-form,.pit-profile-password-form{display:grid;gap:12px}.pit-profile-card label{display:grid;gap:6px;color:#d9cbe5;font-size:12px;font-weight:700}.pit-profile-card input:not([type=file]){width:100%;box-sizing:border-box;border:1px solid #503b60;border-radius:9px;background:#130e1a;color:#fff;padding:11px;font:inherit}.pit-profile-card input[readonly]{opacity:.65}
    .pit-profile-avatar-wrap{display:flex;align-items:center;gap:14px;margin-bottom:5px}.pit-profile-avatar[hidden]{display:none}.pit-profile-avatar{width:76px;height:76px;border-radius:50%;object-fit:cover;background:#39234b;border:2px solid #9b5bd1}.pit-profile-photo-label{display:inline-flex!important;border-radius:9px;background:#352342;padding:10px 13px;cursor:pointer!important}.pit-profile-photo{display:none}
    .pit-profile-save,.pit-profile-password-form button{border:0;border-radius:10px;background:linear-gradient(100deg,#9333ea,#6d28d9);color:#fff;padding:12px;font-weight:900;cursor:pointer}.pit-profile-card button:disabled{opacity:.6;cursor:wait}.pit-profile-message,.pit-profile-password-message{min-height:16px;color:#86efac;font-size:12px}.pit-profile-message.error,.pit-profile-password-message.error{color:#fca5a5}
    .pit-profile-password-form{margin-top:22px;padding-top:18px;border-top:1px solid #44304f}.pit-profile-password-form h3{margin:0 0 2px;font-size:16px}
    @media(max-width:600px){.pit-profile-card{padding:17px}.profile-trigger{font-size:11px;padding:9px}}
  `
  document.head.appendChild(style)

  const close = () => { overlay.hidden = true }
  overlay.querySelector('.pit-profile-close')?.addEventListener('click', close)
  overlay.addEventListener('click', event => { if (event.target === overlay) close() })
  trigger.addEventListener('click', () => { overlay.hidden = false; void loadProfile() })

  const profileForm = overlay.querySelector<HTMLFormElement>('.pit-profile-form')!
  const passwordForm = overlay.querySelector<HTMLFormElement>('.pit-profile-password-form')!
  const photoInput = overlay.querySelector<HTMLInputElement>('.pit-profile-photo')!
  const avatar = overlay.querySelector<HTMLImageElement>('.pit-profile-avatar')!
  const message = overlay.querySelector<HTMLDivElement>('.pit-profile-message')!
  const passwordMessage = overlay.querySelector<HTMLDivElement>('.pit-profile-password-message')!
  let avatarUrl: string | null = null

  async function loadProfile() {
    message.textContent = 'Carregando dados...'
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) { message.textContent = 'Entre novamente para acessar seu perfil.'; return }
    const { data, error } = await supabase.functions.invoke('pitbull-admin', { body: { action: 'user_profile_get' } })
    if (error || data?.error) { message.textContent = 'Não foi possível carregar o perfil.'; message.classList.add('error'); return }
    const profile = data.profile || {}
    ;(profileForm.elements.namedItem('full_name') as HTMLInputElement).value = profile.full_name || String(userData.user.user_metadata?.full_name || '')
    ;(profileForm.elements.namedItem('email') as HTMLInputElement).value = userData.user.email || ''
    ;(profileForm.elements.namedItem('phone') as HTMLInputElement).value = profile.phone || String(userData.user.user_metadata?.phone || '')
    avatarUrl = profile.avatar_url || null
    avatar.src = avatarUrl || ''
    avatar.hidden = !avatarUrl
    message.textContent = ''
    message.classList.remove('error')
    const [summaryResult, activityResult] = await Promise.all([
      supabase.functions.invoke('pitbull-admin', { body: { action: 'user_dashboard_summary' } }),
      supabase.functions.invoke('pitbull-admin', { body: { action: 'user_activity_list' } })
    ])
    const summary = summaryResult.data?.summary
    overlay.querySelector<HTMLElement>('[data-client-favorites]')!.textContent = String(summary?.favorites_count ?? 0)
    overlay.querySelector<HTMLElement>('[data-client-activities]')!.textContent = String(summary?.activities_count ?? 0)
    const activityList = overlay.querySelector<HTMLElement>('[data-client-activity-list]')!
    const activities = activityResult.data?.activities || []
    activityList.innerHTML = activities.length ? activities.slice(0,5).map((item: {activity_type:string;created_at:string}) => `<div class="pit-client-activity-item"><span>${escapeHTML(item.activity_type.replace(/_/g,' '))}</span><time>${new Date(item.created_at).toLocaleDateString('pt-BR')}</time></div>`).join('') : '<small>Nenhuma atividade recente.</small>'
  }

  photoInput.addEventListener('change', async () => {
    const file = photoInput.files?.[0]
    if (!file) return
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      message.textContent = 'Escolha uma imagem JPG, PNG ou WEBP de até 2 MB.'
      message.classList.add('error')
      photoInput.value = ''
      return
    }
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) return
    const extension = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg'
    const path = `${userData.user.id}/avatar.${extension}`
    message.textContent = 'Enviando foto...'
    const { error } = await supabase.storage.from('pitbull-avatars').upload(path, file, { upsert: true, contentType: file.type })
    if (error) { message.textContent = 'Não foi possível enviar a foto. Tente novamente.'; message.classList.add('error'); return }
    const { data: publicData } = supabase.storage.from('pitbull-avatars').getPublicUrl(path)
    avatarUrl = `${publicData.publicUrl}?v=${Date.now()}`
    avatar.src = avatarUrl
    avatar.hidden = false
    message.textContent = 'Foto carregada. Clique em Salvar alterações para confirmar.'
    message.classList.remove('error')
  })

  profileForm.addEventListener('submit', async event => {
    event.preventDefault()
    const button = profileForm.querySelector<HTMLButtonElement>('button[type=submit]')!
    const formData = new FormData(profileForm)
    const full_name = String(formData.get('full_name') || '').trim()
    const phone = String(formData.get('phone') || '').trim()
    if (phone.replace(/\D/g, '').length < 10) { message.textContent = 'Informe um telefone válido com DDD.'; message.classList.add('error'); return }
    button.disabled = true; button.textContent = 'Salvando...'
    const { data, error } = await supabase.functions.invoke('pitbull-admin', { body: { action: 'user_profile_update', full_name, phone, avatar_url: avatarUrl } })
    button.disabled = false; button.textContent = 'Salvar alterações'
    if (error || data?.error) { message.textContent = data?.error || 'Não foi possível salvar as alterações.'; message.classList.add('error'); return }
    message.textContent = 'Perfil atualizado com sucesso!'; message.classList.remove('error')
  })

  passwordForm.addEventListener('submit', async event => {
    event.preventDefault()
    const data = new FormData(passwordForm)
    const password = String(data.get('password') || '')
    const confirm = String(data.get('confirm') || '')
    if (password.length < 8) { passwordMessage.textContent = 'A senha precisa ter pelo menos 8 caracteres.'; passwordMessage.classList.add('error'); return }
    if (password !== confirm) { passwordMessage.textContent = 'As senhas não coincidem.'; passwordMessage.classList.add('error'); return }
    const button = passwordForm.querySelector<HTMLButtonElement>('button[type=submit]')!
    button.disabled = true; button.textContent = 'Atualizando...'
    const { error } = await supabase.auth.updateUser({ password })
    button.disabled = false; button.textContent = 'Atualizar senha'
    if (error) { passwordMessage.textContent = 'Não foi possível atualizar a senha.'; passwordMessage.classList.add('error'); return }
    passwordForm.reset(); passwordMessage.textContent = 'Senha atualizada com sucesso!'; passwordMessage.classList.remove('error')
  })
}

mountProfile()

// Mantém o botão sincronizado quando o usuário entra ou sai.
supabase.auth.onAuthStateChange((_event, session) => {
  updateHeaderAuth(Boolean(session))
  void refreshFavorites()
})


// ==========================================
// CAIXA DE MENSAGENS DO USUÁRIO
// ==========================================

interface InboxItem {
  id: string
  read_at: string | null
  delivered_at: string
  notification: { id: string; title: string; message: string; created_at: string }
}

const inboxTrigger = document.querySelector<HTMLButtonElement>('#inbox-trigger')
const inboxBadge = document.querySelector<HTMLSpanElement>('#inbox-unread-badge')
let inboxItems: InboxItem[] = []

function renderInboxBadge(): void {
  const unread = inboxItems.filter(item => !item.read_at).length
  if (inboxBadge) {
    inboxBadge.textContent = unread > 99 ? '99+' : String(unread)
    inboxBadge.hidden = unread === 0
  }
}

async function refreshInbox(): Promise<void> {
  const { data: sessionData } = await supabase.auth.getSession()
  if (!sessionData.session) {
    if (inboxTrigger) inboxTrigger.hidden = true
    inboxItems = []
    return
  }
  if (inboxTrigger) inboxTrigger.hidden = false
  const { data, error } = await supabase.functions.invoke('pitbull-admin', {
    body: { action: 'user_inbox' }
  })
  if (error || data?.error) {
    console.error('Não foi possível carregar a caixa de mensagens:', error || data?.error)
    return
  }
  inboxItems = (data?.messages || []) as InboxItem[]
  renderInboxBadge()
}

function closeInbox(): void {
  document.querySelector('#inbox-overlay')?.remove()
}

function openInbox(): void {
  closeInbox()
  const overlay = document.createElement('div')
  overlay.id = 'inbox-overlay'
  overlay.className = 'inbox-overlay'
  overlay.innerHTML = `
    <section class="inbox-panel" role="dialog" aria-modal="true" aria-labelledby="inbox-title">
      <header class="inbox-panel-header">
        <div><span class="inbox-kicker">PITBULL PRIME</span><h2 id="inbox-title">Caixa de mensagens</h2><p>Seus comunicados e novidades.</p></div>
        <button type="button" class="inbox-close" aria-label="Fechar">×</button>
      </header>
      <div class="inbox-list" id="inbox-list"></div>
    </section>
  `
  document.body.appendChild(overlay)
  const list = overlay.querySelector<HTMLDivElement>('#inbox-list')!
  if (!inboxItems.length) {
    list.innerHTML = '<div class="inbox-empty"><span>✉</span><strong>Nenhuma mensagem por enquanto</strong><p>Quando houver um novo comunicado, ele aparecerá aqui.</p></div>'
  } else {
    list.innerHTML = inboxItems.map(item => `
      <article class="inbox-message ${item.read_at ? 'is-read' : 'is-unread'}">
        <div class="inbox-message-top"><span class="inbox-message-dot"></span><small>${item.read_at ? 'Lida' : 'Nova mensagem'}</small><time>${new Date(item.notification.created_at).toLocaleDateString('pt-BR')}</time></div>
        <h3>${escapeHTML(item.notification.title)}</h3>
        <p>${escapeHTML(item.notification.message)}</p>
        ${item.read_at ? '' : `<button type="button" data-read-message="${escapeHTML(item.id)}">Marcar como lida</button>`}
      </article>
    `).join('')
  }
  overlay.querySelector('.inbox-close')?.addEventListener('click', closeInbox)
  overlay.addEventListener('click', event => { if (event.target === overlay) closeInbox() })
  list.addEventListener('click', async event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-read-message]')
    if (!button) return
    button.disabled = true
    const { data, error } = await supabase.functions.invoke('pitbull-admin', {
      body: { action: 'mark_inbox_read', message_id: button.dataset.readMessage }
    })
    if (error || data?.error) {
      button.disabled = false
      console.error('Erro ao marcar mensagem como lida:', error || data?.error)
      return
    }
    const item = inboxItems.find(entry => entry.id === button.dataset.readMessage)
    if (item) item.read_at = new Date().toISOString()
    renderInboxBadge()
    openInbox()
  })
}

inboxTrigger?.addEventListener('click', openInbox)
void refreshInbox()
supabase.auth.onAuthStateChange(() => { void refreshInbox() })

// ==========================================
// ELEMENTOS
// ==========================================

const grid = document.querySelector<HTMLDivElement>(
  '#platform-grid'
)!

const search = document.querySelector<HTMLInputElement>(
  '#search-platform'
)!

const categoryButtons =
  document.querySelectorAll<HTMLButtonElement>('.category')

// ==========================================
// CARREGAR BANNERS DO SUPABASE
// ==========================================

async function loadBanners(): Promise<void> {
  const { data, error } = await supabase
    .from('site_banners')
    .select(`
      id,
      title,
      description,
      image_path,
      button_label,
      destination_url,
      is_published,
      starts_at,
      ends_at,
      sort_order,
      display_duration_seconds,
      auto_advance
    `)
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Erro ao carregar banners:', error)
    return
  }

  const now = Date.now()

  banners = ((data || []) as SiteBanner[]).filter(banner => {
    const starts = banner.starts_at
      ? new Date(banner.starts_at).getTime()
      : null

    const ends = banner.ends_at
      ? new Date(banner.ends_at).getTime()
      : null

    if (
      starts !== null &&
      (!Number.isFinite(starts) || now < starts)
    ) {
      return false
    }

    if (
      ends !== null &&
      (!Number.isFinite(ends) || now > ends)
    ) {
      return false
    }

    return true
  })

  renderBanners()

  console.log('Banners carregados:', banners.length)
}

// ==========================================
// EXIBIR ANÚNCIO POP-UP
// ==========================================

function renderBanners(): void {
  if (banners.length === 0) return

  // O usuário fecha o conjunto de anúncios apenas uma vez por sessão.
  const storageKey = 'pitbull-banner-popup-closed'

  try {
    if (sessionStorage.getItem(storageKey) === 'true') return
  } catch (error) {
    console.warn('Não foi possível acessar a sessão:', error)
  }

  let currentIndex = 0
  let autoAdvanceTimer: number | null = null

  const popup = document.createElement('div')
  popup.id = 'pitbull-banner-popup'
  popup.className = 'banner-popup-overlay'

  popup.innerHTML = `
    <div
      class="banner-popup-content"
      role="dialog"
      aria-modal="true"
      aria-label="Anúncios PITBULL PRIME"
    >
      <div class="banner-popup-ad" id="banner-popup-slide"></div>

      ${banners.length > 1 ? `
        <div class="banner-popup-navigation" aria-label="Navegação dos anúncios">
          <button type="button" class="banner-popup-prev" aria-label="Anúncio anterior">‹</button>
          <div class="banner-popup-dots">
            ${banners.map((_, index) => `
              <button
                type="button"
                class="banner-popup-dot${index === 0 ? ' active' : ''}"
                data-banner-index="${index}"
                aria-label="Ir para anúncio ${index + 1}"
                aria-current="${index === 0 ? 'true' : 'false'}"
              ></button>
            `).join('')}
          </div>
          <button type="button" class="banner-popup-next" aria-label="Próximo anúncio">›</button>
        </div>
      ` : ''}

      <button
        type="button"
        class="banner-popup-close"
        aria-label="Fechar anúncio"
      >
        <span>✕</span>
        Fechar anúncio
      </button>
    </div>
  `

  document.body.appendChild(popup)
  document.body.style.overflow = 'hidden'

  const slideContainer = popup.querySelector<HTMLDivElement>(
    '#banner-popup-slide'
  )!

  const closeButton = popup.querySelector<HTMLButtonElement>(
    '.banner-popup-close'
  )!

  function renderCurrentBanner(): void {
    const banner = banners[currentIndex]
    if (!banner) return

    if (autoAdvanceTimer !== null) {
      window.clearTimeout(autoAdvanceTimer)
      autoAdvanceTimer = null
    }

    const title = escapeHTML(banner.title || '')
    const description = escapeHTML(banner.description || '')
    const buttonLabel = escapeHTML(banner.button_label || 'SAIBA MAIS')
    const image = getBannerImage(banner.image_path)
    const hasDestination = !!banner.destination_url && validURL(banner.destination_url)

    // A imagem inteira é clicável, inclusive o SAIBA MAIS desenhado na arte.
    const imageHTML = image
      ? hasDestination
        ? `
          <a
            class="banner-popup-image-link"
            href="${escapeHTML(banner.destination_url!)}"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="${buttonLabel}"
          >
            <img
              class="banner-popup-image"
              src="${escapeHTML(image)}"
              alt="${title}"
            />
          </a>
        `
        : `
          <img
            class="banner-popup-image"
            src="${escapeHTML(image)}"
            alt="${title}"
          />
        `
      : ''

    const accessHTML = !image && hasDestination
      ? `
        <a
          class="banner-popup-button"
          href="${escapeHTML(banner.destination_url!)}"
          target="_blank"
          rel="noopener noreferrer"
        >
          ${buttonLabel} →
        </a>
      `
      : ''

    slideContainer.innerHTML = `
      ${imageHTML}
      <div class="banner-popup-info">
        <h2>${title}</h2>
        <p>${description}</p>
        ${accessHTML}
      </div>
    `

    popup.querySelectorAll<HTMLButtonElement>('.banner-popup-dot').forEach((dot, index) => {
      const active = index === currentIndex
      dot.classList.toggle('active', active)
      dot.setAttribute('aria-current', active ? 'true' : 'false')
    })

    const durationSeconds = Number(banner.display_duration_seconds || 5)
    if (banners.length > 1 && banner.auto_advance !== false && durationSeconds > 0) {
      autoAdvanceTimer = window.setTimeout(() => {
        showBanner(currentIndex + 1)
      }, Math.min(durationSeconds, 3600) * 1000)
    }
  }

  function showBanner(index: number): void {
    currentIndex = (index + banners.length) % banners.length
    renderCurrentBanner()
  }

  function closePopup(): void {
    try {
      sessionStorage.setItem(storageKey, 'true')
    } catch (error) {
      console.warn('Não foi possível salvar o fechamento:', error)
    }

    if (autoAdvanceTimer !== null) {
      window.clearTimeout(autoAdvanceTimer)
      autoAdvanceTimer = null
    }

    popup.classList.add('banner-popup-closing')
    document.body.style.overflow = ''
    document.removeEventListener('keydown', handleKeyboard)

    setTimeout(() => popup.remove(), 200)
  }

  function handleKeyboard(event: KeyboardEvent): void {
    if (event.key === 'Escape') closePopup()
    if (banners.length > 1 && event.key === 'ArrowRight') showBanner(currentIndex + 1)
    if (banners.length > 1 && event.key === 'ArrowLeft') showBanner(currentIndex - 1)
  }

  popup.querySelector<HTMLButtonElement>('.banner-popup-prev')?.addEventListener(
    'click',
    () => showBanner(currentIndex - 1)
  )

  popup.querySelector<HTMLButtonElement>('.banner-popup-next')?.addEventListener(
    'click',
    () => showBanner(currentIndex + 1)
  )

  popup.querySelectorAll<HTMLButtonElement>('.banner-popup-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      const index = Number(dot.dataset.bannerIndex)
      if (Number.isInteger(index)) showBanner(index)
    })
  })

  closeButton.addEventListener('click', closePopup)

  popup.addEventListener('click', event => {
    if (event.target === popup) closePopup()
  })

  document.addEventListener('keydown', handleKeyboard)

  renderCurrentBanner()
  closeButton.focus()
}

// ==========================================
// RENDERIZAR PLATAFORMAS
// ==========================================

function renderPlatforms(): void {
  const filtered = platforms.filter(platform => {
    const name = platform.name.toLowerCase()
    const description = platform.description.toLowerCase()

    const matchesSearch =
      name.includes(searchTerm) ||
      description.includes(searchTerm)

    const matchesCategory =
      selectedCategory === 'Todas' ||
      selectedCategory === '__favoritos' ||
      platform.category === selectedCategory
    const matchesFavorites = !showFavoritesOnly || favoritePlatformIds.has(platform.id)

    return matchesSearch && matchesCategory && matchesFavorites
  })

  if (filtered.length === 0) {
    grid.innerHTML = `
      <p class="empty-message">
        Nenhuma plataforma encontrada.
      </p>
    `
    return
  }

  grid.innerHTML = filtered.map(platform => {
    const name = escapeHTML(platform.name)
    const description = escapeHTML(platform.description)
    const badge = escapeHTML(platform.badge || 'Disponível')

    const image = getPlatformImage(platform.image_path)

    const imageHTML = image
      ? `
        <img
          src="${escapeHTML(image)}"
          alt="${name}"
          class="platform-logo"
          loading="lazy"
        />
      `
      : `<div class="platform-icon">⭐</div>`

    const accessHTML = validURL(platform.destination_url)
      ? `
        <a
          class="platform-coming"
          href="${escapeHTML(platform.destination_url)}"
          target="_blank"
          rel="noopener noreferrer"
          data-track-platform="${escapeHTML(platform.id)}"
        >
          ACESSAR PLATAFORMA →
        </a>
      `
      : `
        <span class="platform-coming">
          ACESSO INDISPONÍVEL
        </span>
      `

    const isFavorite = favoritePlatformIds.has(platform.id)
    const favoriteHTML = `
      <button type="button" class="pit-favorite-toggle ${isFavorite ? 'is-favorite' : ''}"
        data-favorite-platform="${escapeHTML(platform.id)}"
        aria-pressed="${isFavorite ? 'true' : 'false'}"
        aria-label="${isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}">
        ${isFavorite ? '♥ Salvo' : '♡ Favoritar'}
      </button>
    `

    return `
      <article class="platform-card">

        ${favoriteHTML}
        ${imageHTML}

        <span class="platform-status">
          ${badge}
        </span>

        <h3>${name}</h3>

        <p>${description}</p>

        ${accessHTML}

      </article>
    `
  }).join('')
}

// Registrar acessos para estatísticas. O servidor valida a sessão e a plataforma.
grid.addEventListener('click', event => {
  const link = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[data-track-platform]')
  if (!link) return
  const platformId = link.dataset.trackPlatform
  if (!platformId) return
  void supabase.functions.invoke('pitbull-admin', { body: { action: 'track_platform_view', platform_id: platformId } })
})

// ==========================================
// CARREGAR PLATAFORMAS
// ==========================================

async function loadPlatforms(): Promise<void> {
  grid.innerHTML = `
    <p class="empty-message">
      Carregando plataformas...
    </p>
  `

  const { data, error } = await supabase
    .from('platforms')
    .select(`
      id,
      name,
      description,
      category,
      destination_url,
      image_path,
      badge,
      is_published,
      sort_order,
      created_at
    `)
    .eq('is_published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Erro ao carregar plataformas:', error)

    grid.innerHTML = `
      <p class="empty-message">
        Não foi possível carregar as plataformas.
        Tente novamente mais tarde.
      </p>
    `

    return
  }

  platforms = (data || []) as Platform[]

  console.log(
    'PITBULL PRIME conectado ao Supabase!',
    platforms
  )

  renderPlatforms()
  await refreshFavorites()
}

// ==========================================
// PESQUISA
// ==========================================

search.addEventListener('input', () => {
  searchTerm = search.value.trim().toLowerCase()
  renderPlatforms()
})

// Clique nos botões de favorito das plataformas (delegação para cards renderizados).
grid.addEventListener('click', async event => {
  const target = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-favorite-platform]')
  if (!target) return

  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    window.location.href = `${import.meta.env.BASE_URL}login`
    return
  }

  const platformId = target.dataset.favoritePlatform
  if (!platformId) return

  target.disabled = true
  const { data, error } = await supabase.functions.invoke('pitbull-admin', {
    body: { action: 'user_favorite_toggle', platform_id: platformId }
  })
  target.disabled = false

  if (error || data?.error) {
    console.error('Não foi possível atualizar o favorito:', error || data?.error)
    window.alert(data?.error || 'Não foi possível atualizar seus favoritos. Tente novamente.')
    return
  }

  await refreshFavorites()
})

// ==========================================
// FILTROS
// ==========================================

categoryButtons.forEach(button => {
  button.addEventListener('click', () => {
    selectedCategory = button.dataset.category || 'Todas'
    showFavoritesOnly = selectedCategory === '__favoritos'
    categoryButtons.forEach(item => {
      item.classList.toggle('active', item === button)
    })

    renderPlatforms()
  })
})

// ==========================================
// MANUTENÇÃO E NOTIFICAÇÕES PÚBLICAS
// ==========================================

interface PublicNotification {
  id: string
  title: string
  message: string
  created_at: string
}

async function loadPublicControls(): Promise<boolean> {
  try {
    const { data: statusData, error: statusError } =
      await supabase.functions.invoke('pitbull-admin', {
        body: { action: 'public_status' }
      })

    if (statusError) throw statusError
    if (statusData?.error) throw new Error(String(statusData.error))

    const settings = statusData?.settings

    if (settings?.maintenance_enabled === true) {
      const message = escapeHTML(
        String(settings.maintenance_message || 'Estamos realizando uma manutenção. Voltaremos em breve.')
      )

      const maintenanceEnd = settings.maintenance_ends_at ? new Date(settings.maintenance_ends_at).getTime() : null
      document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
        <main class="maintenance-screen">
          <div class="maintenance-orbit orbit-one"></div><div class="maintenance-orbit orbit-two"></div>
          <div class="maintenance-card">
            <span class="maintenance-brand">PITBULL <strong>PRIME</strong></span>
            <div class="maintenance-visual"><div class="maintenance-gear">⚙</div><span class="maintenance-spark spark-one">✦</span><span class="maintenance-spark spark-two">✧</span></div>
            <span class="maintenance-eyebrow">ESTAMOS PREPARANDO NOVIDADES</span>
            <h1>Voltaremos em breve!</h1>
            <p>${message}</p>
            <div class="maintenance-countdown-wrap">
              <span class="maintenance-countdown-label">PREVISÃO DE RETORNO</span>
              <div class="maintenance-countdown" id="maintenance-countdown">
                <div><strong>--</strong><small>DIAS</small></div><b>:</b><div><strong>--</strong><small>HORAS</small></div><b>:</b><div><strong>--</strong><small>MIN</small></div><b>:</b><div><strong>--</strong><small>SEG</small></div>
              </div>
            </div>
            <small class="maintenance-footer">Estamos trabalhando para melhorar sua experiência.</small>
          </div>
        </main>
      `
      const maintenanceStyle = document.createElement('style')
      maintenanceStyle.textContent = `
        .maintenance-screen{position:relative;isolation:isolate;overflow:hidden;min-height:100vh;display:grid;place-items:center;padding:28px;background:radial-gradient(ellipse at 50% 35%,#39204f 0,#160d22 42%,#08060d 100%);color:#fff;font-family:inherit}
        .maintenance-card{position:relative;z-index:2;width:min(100%,650px);padding:clamp(30px,6vw,58px);text-align:center;border:1px solid #70499a88;border-radius:28px;background:linear-gradient(145deg,#1c1428ee,#100b18f5);box-shadow:0 30px 100px #0009,inset 0 1px #ffffff12;backdrop-filter:blur(16px);animation:maintenance-enter .8s cubic-bezier(.2,.8,.2,1) both}
        .maintenance-brand{font-size:19px;letter-spacing:3px;color:#eee}.maintenance-brand strong{color:#c084fc}
        .maintenance-visual{position:relative;width:112px;height:112px;margin:32px auto 22px;display:grid;place-items:center}
        .maintenance-visual:before,.maintenance-visual:after{content:'';position:absolute;inset:2px;border:1px solid #a855f788;border-radius:32%;animation:maintenance-spin 12s linear infinite}
        .maintenance-visual:after{inset:12px;border-color:#d8b4fe55;border-radius:50%;animation-direction:reverse;animation-duration:8s}
        .maintenance-gear{width:68px;height:68px;display:grid;place-items:center;border-radius:22px;background:linear-gradient(145deg,#a855f7,#5b21b6);font-size:36px;box-shadow:0 0 38px #9333ea88;animation:maintenance-float 3s ease-in-out infinite}
        .maintenance-spark{position:absolute;color:#e9d5ff;animation:maintenance-pulse 1.8s ease-in-out infinite}.spark-one{top:0;right:4px}.spark-two{bottom:4px;left:0;animation-delay:.7s}
        .maintenance-orbit{position:absolute;width:480px;height:480px;border:1px solid #a855f714;border-radius:50%;animation:maintenance-spin 40s linear infinite;z-index:-1}.orbit-one{width:680px;height:680px}.orbit-two{width:900px;height:900px;animation-direction:reverse}
        .maintenance-eyebrow{color:#d8b4fe;font-size:10px;font-weight:800;letter-spacing:2.4px}
        .maintenance-card h1{margin:14px 0;font-size:clamp(30px,6vw,48px);letter-spacing:-1.5px}
        .maintenance-card>p{color:#ddd1e8;font-size:15px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere}
        .maintenance-countdown-wrap{margin:30px auto 0;padding:18px 16px;border:1px solid #65418488;border-radius:17px;background:#09060f88}
        .maintenance-countdown-label{display:block;margin-bottom:13px;color:#b99bd3;font-size:10px;font-weight:800;letter-spacing:2px}
        .maintenance-countdown{display:flex;justify-content:center;align-items:center;gap:clamp(8px,3vw,22px)}
        .maintenance-countdown div{display:grid;gap:5px;min-width:48px}.maintenance-countdown strong{font-variant-numeric:tabular-nums;font-size:clamp(24px,5vw,34px);color:#fff}.maintenance-countdown small{font-size:9px;letter-spacing:1.5px;color:#a99bb7}.maintenance-countdown>b{color:#8755ae;font-size:22px;margin-top:-12px}
        .maintenance-footer{display:block;margin-top:25px;color:#a99bb7}
        @keyframes maintenance-spin{to{transform:rotate(360deg)}}@keyframes maintenance-float{0%,100%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-7px) rotate(5deg)}}@keyframes maintenance-pulse{0%,100%{opacity:.35;transform:scale(.8)}50%{opacity:1;transform:scale(1.2)}}@keyframes maintenance-enter{from{opacity:0;transform:translateY(22px) scale(.98)}to{opacity:1;transform:translateY(0) scale(1)}}
        @media(prefers-reduced-motion:reduce){.maintenance-card,.maintenance-gear,.maintenance-visual:before,.maintenance-visual:after,.maintenance-orbit,.maintenance-spark{animation:none}}
        @media(max-width:520px){.maintenance-card{padding:30px 20px}.maintenance-countdown{gap:8px}.maintenance-countdown div{min-width:42px}}
      `
      document.head.appendChild(maintenanceStyle)
      const countdown = document.querySelector<HTMLDivElement>('#maintenance-countdown')
      const updateCountdown = () => {
        if (!countdown || !maintenanceEnd) {
          if (countdown) countdown.innerHTML = '<span class="maintenance-no-date">Retorno em breve</span>'
          return
        }
        const remaining = Math.max(0, maintenanceEnd - Date.now())
        const days = Math.floor(remaining / 86400000)
        const hours = Math.floor((remaining % 86400000) / 3600000)
        const minutes = Math.floor((remaining % 3600000) / 60000)
        const seconds = Math.floor((remaining % 60000) / 1000)
        countdown.innerHTML = [days,hours,minutes,seconds].map((value,index)=>`<div><strong>${String(value).padStart(2,'0')}</strong><small>${['DIAS','HORAS','MIN','SEG'][index]}</small></div>`).join('<b>:</b>')
        if (remaining <= 0) {
          countdown.innerHTML = '<span class="maintenance-no-date">Estamos liberando o acesso ao site...</span>'
          void confirmMaintenanceFinished()
        }
      }

      let checkingMaintenance = false
      async function confirmMaintenanceFinished(): Promise<void> {
        if (!countdown || checkingMaintenance) return
        checkingMaintenance = true
        try {
          // O servidor verifica o horário e desativa a manutenção no Supabase.
          const { data, error } = await supabase.functions.invoke('pitbull-admin', {
            body: { action: 'public_status' }
          })
          if (error) throw error
          if (data?.error) throw new Error(String(data.error))

          if (data?.settings?.maintenance_enabled !== true) {
            window.location.reload()
            return
          }

          countdown.innerHTML = '<span class="maintenance-no-date">Estamos finalizando os últimos ajustes...</span>'
        } catch (error) {
          console.error('Erro ao confirmar o fim da manutenção:', error)
          countdown.innerHTML = '<span class="maintenance-no-date">Reconectando para liberar o site...</span>'
        } finally {
          checkingMaintenance = false
        }

        // Tenta novamente caso a atualização do servidor ainda não tenha sido concluída.
        window.setTimeout(() => {
          if (document.querySelector('#maintenance-countdown')) {
            void confirmMaintenanceFinished()
          }
        }, 5000)
      }

      updateCountdown()
      if (maintenanceEnd && maintenanceEnd > Date.now()) {
        window.setInterval(updateCountdown, 1000)
      }
      return false
    }

    const { data: notificationData, error: notificationError } =
      await supabase.functions.invoke('pitbull-admin', {
        body: { action: 'public_notifications' }
      })

    if (notificationError) throw notificationError
    if (notificationData?.error) throw new Error(String(notificationData.error))

    const notifications = (notificationData?.notifications || []) as PublicNotification[]
    const newsSection = document.querySelector<HTMLElement>('#novidades')

    if (newsSection && notifications.length > 0) {
      const notificationCards = notifications.map(item => `
        <article class="public-notification">
          <span class="public-notification-label">COMUNICADO</span>
          <h3>${escapeHTML(String(item.title || ''))}</h3>
          <p>${escapeHTML(String(item.message || ''))}</p>
          <small>${item.created_at ? new Date(item.created_at).toLocaleDateString('pt-BR') : ''}</small>
        </article>
      `).join('')

      newsSection.insertAdjacentHTML('beforeend', `
        <div class="public-notifications">
          <h3>AVISOS E COMUNICADOS</h3>
          <div class="public-notifications-list">${notificationCards}</div>
        </div>
      `)

      const notificationStyle = document.createElement('style')
      notificationStyle.textContent = `
        .public-notifications{width:min(100%,1000px);margin:38px auto 0;text-align:left}
        .public-notifications>h3{margin:0 0 16px;color:#c69bea;font-size:13px;letter-spacing:2px}
        .public-notifications-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:14px}
        .public-notification{padding:20px;border:1px solid #49315f;border-radius:14px;background:rgba(20,14,29,.78);text-align:left}
        .public-notification-label{color:#c69bea;font-size:10px;font-weight:700;letter-spacing:1.5px}
        .public-notification h3{margin:10px 0;color:#fff;font-size:18px}
        .public-notification p{margin:0;color:#d6cadd;line-height:1.65;white-space:pre-wrap;overflow-wrap:anywhere}
        .public-notification small{display:block;margin-top:14px;color:#a99bb7}
      `
      document.head.appendChild(notificationStyle)
    }

    return true
  } catch (error) {
    // Se o serviço público estiver indisponível, o catálogo continua acessível.
    // O erro fica registrado para facilitar a investigação sem bloquear o site.
    console.error('Não foi possível carregar manutenção/notificações:', error)
    return true
  }
}

// ==========================================
// MONITORAR ATIVACAO/DESATIVACAO DA MANUTENCAO
// ==========================================

let maintenanceCheckInProgress = false

async function checkMaintenanceStatus(): Promise<void> {
  if (maintenanceCheckInProgress) return
  maintenanceCheckInProgress = true

  try {
    const { data, error } = await supabase.functions.invoke('pitbull-admin', {
      body: { action: 'public_status' }
    })

    if (error) throw error
    if (data?.error) throw new Error(String(data.error))

    const maintenanceEnabled = data?.settings?.maintenance_enabled === true
    const maintenanceScreenVisible = Boolean(document.querySelector('.maintenance-screen'))

    // Mostra a tela de manutenção assim que o administrador a ativar.
    if (maintenanceEnabled && !maintenanceScreenVisible) {
      await loadPublicControls()
      return
    }

    // Quando o servidor liberar o acesso, reconstrói a página normal.
    if (!maintenanceEnabled && maintenanceScreenVisible) {
      window.location.reload()
    }
  } catch (error) {
    console.error('Erro ao verificar o estado da manutenção:', error)
  } finally {
    maintenanceCheckInProgress = false
  }
}

// Consulta o estado a cada 5 segundos, sem exigir atualização manual.
window.setInterval(() => {
  void checkMaintenanceStatus()
}, 5000)

// ==========================================
// ATENDIMENTO FLUTUANTE PITBULL PRIME
// ==========================================
async function mountSupportWidget(): Promise<void> {
  if (document.querySelector('#pit-support-root')) return
  const root = document.createElement('div')
  root.id = 'pit-support-root'
  root.innerHTML = `
    <div class="pit-float-actions">
      <a class="pit-float-btn pit-telegram-btn" href="https://t.me/PITBULLPRIME" target="_blank" rel="noopener noreferrer" aria-label="Abrir grupo PITBULL PRIME no Telegram" title="Grupo no Telegram">➤</a>
      <button class="pit-float-btn pit-support-btn" type="button" aria-label="Abrir suporte" title="Suporte">💬</button>
    </div>
    <section class="pit-support-panel" aria-label="Atendimento PITBULL PRIME" hidden>
      <header><div><strong>Suporte PITBULL PRIME</strong><small>Atendimento pelo site</small></div><button type="button" class="pit-support-close" aria-label="Fechar">×</button></header>
      <div class="pit-support-messages" aria-live="polite"><p class="pit-support-hint">Carregando atendimento...</p></div>
      <form class="pit-support-form"><textarea maxlength="4000" rows="2" placeholder="Digite sua mensagem..." required></textarea><button type="submit">Enviar</button></form>
      <small class="pit-support-foot">Não envie senhas ou dados bancários.</small>
    </section>`
  document.body.appendChild(root)
  const styles = document.createElement('style')
  styles.textContent = `
    .news-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-top:28px;text-align:left}
    .pit-public-news-card{overflow:hidden;border:1px solid #39284c;border-radius:16px;background:linear-gradient(145deg,#1c1428,#100c17);transition:transform .25s,border-color .25s}
    .pit-public-news-card:hover{transform:translateY(-5px);border-color:#a855f7}
    .pit-public-news-card img{width:100%;height:150px;object-fit:cover}
    .pit-public-news-card div{padding:18px}.pit-public-news-card small{color:#c084fc}
    .pit-public-news-card h3{margin:8px 0}.pit-public-news-card p{color:#a99bb7;line-height:1.6}
    #pit-support-root{position:fixed;right:22px;bottom:22px;z-index:9998;font-family:inherit}
    .pit-float-actions{display:flex;flex-direction:column;align-items:center;gap:11px}
    .pit-float-btn{width:54px;height:54px;border:0;border-radius:50%;display:grid;place-items:center;color:#fff;text-decoration:none;font-size:23px;box-shadow:0 8px 28px #0005;cursor:pointer}
    .pit-telegram-btn{background:#229ed9;font-size:25px}.pit-support-btn{background:#7136a8}
    .pit-support-panel{position:absolute;right:0;bottom:132px;width:min(360px,calc(100vw - 32px));height:460px;max-height:calc(100vh - 170px);background:#171020;border:1px solid #55366d;border-radius:17px;box-shadow:0 18px 55px #0009;overflow:hidden;display:flex;flex-direction:column;color:#f7efff}
    .pit-support-panel[hidden]{display:none}.pit-support-panel header{padding:15px;background:#281735;display:flex;justify-content:space-between;align-items:center}.pit-support-panel header strong,.pit-support-panel header small{display:block}.pit-support-panel header small,.pit-support-foot{font-size:11px;color:#bba9c9;margin-top:4px}.pit-support-close{background:none;border:0;color:white;font-size:26px;cursor:pointer}
    .pit-support-messages{padding:13px;overflow:auto;flex:1;display:flex;flex-direction:column;gap:9px}.pit-support-hint{color:#c5b6d0;font-size:13px}.pit-support-msg{max-width:88%;padding:10px 12px;border-radius:12px;background:#30223c;white-space:pre-wrap;overflow-wrap:anywhere;font-size:13px}.pit-support-msg.mine{align-self:flex-end;background:#65339a}.pit-support-msg small{display:block;opacity:.7;font-size:10px;margin-top:5px}
    .pit-support-form{display:flex;gap:8px;padding:10px;border-top:1px solid #392844}.pit-support-form textarea{min-width:0;flex:1;resize:none;background:#21182a;color:#fff;border:1px solid #59436a;border-radius:9px;padding:9px;font:inherit;font-size:13px}.pit-support-form button{border:0;border-radius:9px;background:#7136a8;color:#fff;padding:0 13px;font-weight:700;cursor:pointer}.pit-support-foot{padding:0 12px 9px}
    @media(max-width:600px){#pit-support-root{right:14px;bottom:14px}.pit-float-btn{width:50px;height:50px}.pit-support-panel{bottom:122px}}
  `
  document.head.appendChild(styles)
  const panel = root.querySelector<HTMLElement>('.pit-support-panel')!
  const list = root.querySelector<HTMLDivElement>('.pit-support-messages')!
  const form = root.querySelector<HTMLFormElement>('.pit-support-form')!
  const input = form.querySelector<HTMLTextAreaElement>('textarea')!
  let conversationId = ''
  let pollId = 0
  let loading = false
  const stopPolling = () => { if (pollId) window.clearInterval(pollId); pollId = 0 }
  const renderMessages = (messages: Array<{sender_role:string;body:string;created_at:string}>) => {
    list.innerHTML = messages.length ? messages.map(m => `<div class="pit-support-msg ${m.sender_role === 'user' ? 'mine' : ''}">${escapeHTML(m.body)}<small>${m.sender_role === 'user' ? 'Você' : 'Suporte'} · ${new Date(m.created_at).toLocaleString('pt-BR')}</small></div>`).join('') : '<p class="pit-support-hint">Olá! Envie sua mensagem para iniciar o atendimento.</p>'
    list.scrollTop = list.scrollHeight
  }
  const loadMessages = async () => {
    if (!conversationId || loading) return
    loading = true
    try {
      const {data,error} = await supabase.functions.invoke('pitbull-admin',{body:{action:'support_list_messages',conversation_id:conversationId}})
      if(error) throw error
      if(data?.error) throw new Error(String(data.error))
      renderMessages(data.messages || [])
    } catch (e) { list.innerHTML = `<p class="pit-support-hint">${escapeHTML(e instanceof Error ? e.message : 'Não foi possível carregar o atendimento.')}</p>` }
    finally { loading = false }
  }
  const openPanel = async () => {
    panel.hidden = false
    const {data:{user}} = await supabase.auth.getUser()
    if (!user) {
      list.innerHTML = '<p class="pit-support-hint">Para falar com o suporte, entre na sua conta primeiro.</p><a href="${import.meta.env.BASE_URL}login" style="color:#d8b4fe">Entrar ou criar conta</a>'
      form.hidden = true
      return
    }
    form.hidden = false
    try {
      const {data,error} = await supabase.functions.invoke('pitbull-admin',{body:{action:'support_get_or_create'}})
      if(error) throw error
      if(data?.error) throw new Error(String(data.error))
      conversationId = data.conversation.id
      await loadMessages()
      if (!pollId) pollId = window.setInterval(() => { if (!panel.hidden && document.visibilityState === 'visible') void loadMessages() },10000)
    } catch(e) { list.textContent = e instanceof Error ? e.message : 'Erro ao iniciar atendimento.' }
  }
  root.querySelector('.pit-support-btn')?.addEventListener('click', () => { if(panel.hidden) void openPanel(); else { panel.hidden = true; stopPolling() } })
  root.querySelector('.pit-support-close')?.addEventListener('click', () => { panel.hidden = true; stopPolling() })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') return; if (!panel.hidden && conversationId) void loadMessages() })
  form.addEventListener('submit', async event => {
    event.preventDefault()
    const message = input.value.trim()
    if (!message || !conversationId) return
    const button = form.querySelector<HTMLButtonElement>('button')!
    button.disabled = true
    try {
      const {data,error} = await supabase.functions.invoke('pitbull-admin',{body:{action:'support_send_message',conversation_id:conversationId,message}})
      if(error) throw error
      if(data?.error) throw new Error(String(data.error))
      input.value = ''
      await loadMessages()
    } catch(e) { list.insertAdjacentHTML('beforeend',`<p class="pit-support-hint">${escapeHTML(e instanceof Error ? e.message : 'Falha ao enviar mensagem.')}</p>`) }
    finally { button.disabled = false }
  })
}

// ==========================================
// INICIAR SITE
// ==========================================

async function loadPublicNews(): Promise<void> {
  const section = document.querySelector<HTMLElement>('#novidades')
  if (!section) return
  try {
    const { data, error } = await supabase.functions.invoke('pitbull-admin', { body: { action: 'public_news' } })
    if (error || data?.error) throw error || new Error(String(data?.error || 'Falha ao carregar novidades.'))
    const items = (data?.news || []) as Array<{id:string;title:string;summary:string;body:string;cover_url:string|null;published_at:string|null;created_at:string}>
    const cards = items.map(item => `
      <article class="pit-public-news-card">
        ${item.cover_url ? `<img src="${escapeHTML(item.cover_url)}" alt="" loading="lazy">` : ''}
        <div><small>${new Date(item.published_at || item.created_at).toLocaleDateString('pt-BR')}</small>
        <h3>${escapeHTML(item.title)}</h3><p>${escapeHTML(item.summary || item.body.slice(0,220))}</p></div>
      </article>`).join('')
    section.querySelector('.news-list')?.remove()
    if (items.length) {
      const list = document.createElement('div')
      list.className = 'news-list'
      list.innerHTML = cards
      section.appendChild(list)
    }
  } catch (error) {
    console.warn('Não foi possível carregar as novidades publicadas.', error)
  }
}

async function initializeSite(): Promise<void> {
  const canShowSite = await loadPublicControls()
  if (!canShowSite) return

  await Promise.all([
    loadBanners(),
    loadPlatforms(),
    loadPublicNews()
  ])
  await mountSupportWidget()
}

initializeSite()

}