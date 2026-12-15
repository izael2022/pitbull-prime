
import { supabase } from './lib/supabase'
import { mountAdminControls } from './admin-controls'

// ==========================================
// CONFIGURAÇÕES
// ==========================================

const ADMIN_EMAIL = 'pitbull@premio.com'
const BUCKET = 'platform-logos'
const BANNER_BUCKET = 'site-banners'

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
  created_at?: string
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
  display_duration_seconds: number
  auto_advance: boolean
  created_at?: string
}

export function initAdmin() {
  const adminPath = window.location.pathname.startsWith(import.meta.env.BASE_URL)
    ? '/' + window.location.pathname.slice(import.meta.env.BASE_URL.length).replace(/^\\/+/, '')
    : window.location.pathname
  if (adminPath !== '/admin') return

  const app = document.querySelector<HTMLDivElement>('#app')
  if (!app) return

  let editingId: string | null = null
  let platforms: Platform[] = []
  let banners: SiteBanner[] = []
  let editingBannerId: string | null = null

  // ==========================================
  // PROTEÇÃO CONTRA HTML INJETADO
  // ==========================================

  const escapeHTML = (value: unknown): string =>
    String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]!)

  // ==========================================
  // ESTILIZAÇÃO DO PAINEL
  // ==========================================

  const styles = document.createElement('style')

  styles.textContent = `
    body {
      margin: 0;
      background: #09070f;
      color: white;
      font-family: Inter, Arial, sans-serif;
    }

    .admin {
      min-height: 100vh;
      padding: 35px;
      max-width: 1250px;
      margin: auto;
      box-sizing: border-box;
    }

    .admin-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 30px;
      gap: 15px;
    }

    .admin h1 {
      font-size: 28px;
      margin: 0 0 5px;
    }

    .admin h1 span {
      color: #a855f7;
    }

    .admin h2 {
      margin-top: 0;
    }

    .admin-card {
      background: #15111e;
      border: 1px solid #30243d;
      border-radius: 14px;
      padding: 24px;
      margin-bottom: 25px;
    }

    .admin input,
    .admin select,
    .admin textarea {
      width: 100%;
      box-sizing: border-box;
      padding: 13px;
      margin: 8px 0 16px;
      border-radius: 8px;
      border: 1px solid #40334c;
      background: #0c0912;
      color: white;
      font-size: 14px;
    }

    .admin textarea {
      min-height: 100px;
      resize: vertical;
    }

    .admin label {
      color: #c8b9d6;
      font-size: 13px;
    }

    .admin button {
      padding: 12px 18px;
      border: none;
      border-radius: 8px;
      background: linear-gradient(120deg,#9333ea,#6d28d9);
      color: white;
      font-weight: bold;
      cursor: pointer;
      margin: 4px;
      transition: .2s;
    }

    .admin button:hover {
      filter: brightness(1.15);
      transform: translateY(-1px);
    }

    .admin button:disabled {
      opacity: .55;
      cursor: not-allowed;
      transform: none;
    }

    .admin button.secondary {
      background: #30243d;
    }

    .admin button.danger {
      background: #a5263c;
    }

    .admin button.success {
      background: #166534;
    }

    .admin-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit,minmax(260px,1fr));
      gap: 18px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3,minmax(0,1fr));
      gap: 16px;
      margin-bottom: 25px;
    }

    .stat-card {
      background: linear-gradient(145deg,#21152f,#15111e);
      border: 1px solid #39284c;
      border-radius: 12px;
      padding: 22px;
    }

    .stat-card span {
      color: #aaa3b6;
      font-size: 13px;
    }

    .stat-card strong {
      display: block;
      font-size: 30px;
      margin-top: 10px;
      color: #c084fc;
    }

    .platform-card {
      background: #1b1425;
      border: 1px solid #39284c;
      padding: 18px;
      border-radius: 12px;
      min-width: 0;
    }

    .platform-card img {
      width: 100%;
      height: 150px;
      object-fit: contain;
      border-radius: 10px;
      background: #100b19;
      margin-bottom: 12px;
    }

    .platform-card p {
      color: #aaa3b6;
      font-size: 13px;
      overflow-wrap: anywhere;
    }

    .platform-card h3 {
      margin: 8px 0;
    }

    .admin-message {
      padding: 12px;
      margin: 15px 0;
      border-radius: 8px;
      background: #21172e;
      color: #d8b4fe;
      min-height: 18px;
    }

    .admin-message.error {
      color: #fca5a5;
      background: #35151d;
    }

    .login-box {
      max-width: 420px;
      margin: 12vh auto;
    }

    .admin .check-row {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 12px 0;
    }

    .admin .check-row input {
      width: auto;
      margin: 0;
    }

    .status {
      display: inline-block;
      padding: 6px 10px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: bold;
      margin: 5px 0;
    }

    .status.published {
      background: #14532d;
      color: #86efac;
    }

    .status.draft {
      background: #422006;
      color: #fcd34d;
    }

    .platform-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-top: 15px;
    }

    .image-preview {
      max-width: 180px;
      max-height: 120px;
      object-fit: contain;
      display: block;
      margin: 10px 0;
      border-radius: 8px;
    }

    .banner-card {
      background: #1b1425;
      border: 1px solid #39284c;
      padding: 18px;
      border-radius: 12px;
      min-width: 0;
    }

    .banner-card img {
      width: 100%;
      height: 150px;
      object-fit: cover;
      border-radius: 9px;
      background: #100b19;
      margin-bottom: 12px;
    }

    .banner-meta {
      color: #aaa3b6;
      font-size: 12px;
      overflow-wrap: anywhere;
    }

    .banner-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-top: 15px;
    }

    @media(max-width:850px){.admin-shell{grid-template-columns:1fr}.admin-sidebar{position:relative;top:auto;min-height:auto}.admin-sidebar nav{display:flex;gap:7px;overflow-x:auto;padding-bottom:8px}.admin-sidebar nav a{white-space:nowrap;flex:0 0 auto}.admin-sidebar-label{display:none}}
    @media(max-width:650px) {
      .admin {
        padding: 18px;
      }

      .admin-header {
        align-items: flex-start;
      }

      .stats-grid {
        grid-template-columns: 1fr;
      }

      .admin-card {
        padding: 17px;
      }
    }
  `

  document.head.appendChild(styles)

  styles.textContent += `
    .admin{max-width:none;width:100%;padding:22px 26px 48px;background:radial-gradient(ellipse at 12% 0%,#21152f 0,transparent 36%),#09070f;min-height:100vh}
    .admin-card,.stat-card,.platform-card,.banner-card{box-shadow:0 14px 38px #0003;transition:transform .25s ease,border-color .25s ease,box-shadow .25s ease}
    .admin-card:hover,.stat-card:hover,.platform-card:hover,.banner-card:hover{border-color:#8050a8;box-shadow:0 18px 45px #0005}
    .admin-sidebar nav a{transition:background .2s ease,transform .2s ease,border-color .2s ease}
    .admin-sidebar nav a:hover{transform:translateX(4px)}
    .admin-sidebar nav a.active{box-shadow:inset 3px 0 #c084fc}
    .admin-header{position:relative;padding:22px 24px;border:1px solid #30243d;border-radius:18px;background:linear-gradient(110deg,#1c1428,#100c17);box-shadow:0 18px 44px #0004}
    .admin h1{letter-spacing:-.7px}
    .admin-card{animation:adminEnter .45s ease both}
    @keyframes adminEnter{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
    .admin-shell{display:grid;grid-template-columns:248px minmax(0,1fr);gap:26px;max-width:1600px;margin:0 auto}
    .admin-sidebar{position:sticky;top:22px;align-self:start;min-height:calc(100vh - 44px);padding:22px 14px;border:1px solid #30243d;border-radius:20px;background:linear-gradient(180deg,#17111f,#100c17);box-shadow:0 18px 50px #0003}
    .admin-sidebar-brand{padding:5px 12px 24px;border-bottom:1px solid #30243d;margin-bottom:18px}
    .admin-sidebar-brand strong{display:block;font-size:18px;letter-spacing:1px}.admin-sidebar-brand span{color:#b77bea}
    .admin-sidebar-label{padding:0 12px;margin:18px 0 8px;color:#82758e;font-size:10px;font-weight:800;letter-spacing:1.7px;text-transform:uppercase}
    .admin-sidebar nav{display:grid;gap:5px}
    .admin-sidebar a{display:flex;align-items:center;gap:11px;padding:11px 12px;border-radius:10px;color:#c9bdd4;font-size:13px;font-weight:650;transition:.2s}
    .admin-sidebar a:hover,.admin-sidebar a.active{background:linear-gradient(100deg,#7435a7,#49206f);color:white}
    .admin-sidebar a span{width:20px;text-align:center;font-size:16px}
    .admin-main{min-width:0}
    .admin-header{padding:10px 2px 22px;margin-bottom:14px;border-bottom:1px solid #30243d}
    .admin-header p{color:#a99bb7}
    .admin-main>.admin-card,.admin-main>section>.admin-card{box-shadow:0 12px 35px #0002}
    .admin-main h2{font-size:19px;letter-spacing:-.3px}
    .admin-main section[id]{scroll-margin-top:24px}
    .admin-main .stats-grid{gap:14px}
    .admin-main .stat-card{position:relative;overflow:hidden;min-height:112px}
    .admin-main .stat-card:after{content:'';position:absolute;width:90px;height:90px;right:-24px;bottom:-38px;border-radius:50%;background:#a855f722}
    .admin-main .admin-card{border-radius:17px;border-color:#342641}
    .admin-main input:focus,.admin-main textarea:focus,.admin-main select:focus{outline:2px solid #a855f7;outline-offset:1px}
    #admin-extra-controls{display:contents}
    #admin-extra-controls>.admin-card{margin-bottom:25px}
    .admin-section-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:16px}
    .admin-section-heading p{color:#a99bb7;font-size:13px}
    @media(max-width:900px){.admin-shell{grid-template-columns:1fr}.admin-sidebar{position:relative;top:auto;min-height:0}.admin-sidebar nav{display:flex;flex-wrap:wrap}.admin-sidebar-label{display:none}.admin-sidebar a{flex:1 1 145px}.admin{padding:18px}}
    @media(max-width:560px){.admin-sidebar nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.admin-sidebar a{font-size:12px;padding:10px}.admin-header{align-items:center}.admin-main .stats-grid{grid-template-columns:1fr}}
  `

  // ==========================================
  // MENSAGENS
  // ==========================================

  function message(text: string, error = false) {
    const element = document.querySelector('#admin-message')

    if (element) {
      element.textContent = text
      element.classList.toggle('error', error)
    }
  }

  // ==========================================
  // VALIDAR ADMINISTRADOR
  // ==========================================

  async function isAdmin(): Promise<boolean> {
    const { data, error } = await supabase.auth.getUser()

    return (
      !error &&
      data.user?.email?.toLowerCase() === ADMIN_EMAIL
    )
  }

  // ==========================================
  // LOGIN
  // ==========================================

  function loginScreen() {
    app!.innerHTML = `
      <div class="admin">
        <div class="admin-card login-box">
          <h1>PITBULL <span>PRIME</span></h1>
          <h2>Painel administrativo</h2>
          <p>Entre com sua conta de administrador.</p>

          <form id="login-form">
            <label>E-mail</label>
            <input name="email" type="email"
              placeholder="Seu e-mail" required>

            <label>Senha</label>
            <input name="password" type="password"
              placeholder="Sua senha" required>

            <div id="admin-message" class="admin-message"></div>

            <button type="submit">Entrar no painel</button>
          </form>
        </div>
      </div>
    `

    document.querySelector('#login-form')!
      .addEventListener('submit', async event => {
        event.preventDefault()

        const form = event.currentTarget as HTMLFormElement
        const data = new FormData(form)

        const email = String(data.get('email')).trim().toLowerCase()
        const password = String(data.get('password'))

        if (email !== ADMIN_EMAIL) {
          message('E-mail sem autorização administrativa.', true)
          return
        }

        const { data: result, error } =
          await supabase.auth.signInWithPassword({
            email,
            password
          })

        if (error) {
          message('Erro no login: ' + error.message, true)
          return
        }

        if (result.user.email?.toLowerCase() !== ADMIN_EMAIL) {
          await supabase.auth.signOut()
          message('Acesso não autorizado.', true)
          return
        }

        await dashboard()
      })
  }

  // ==========================================
  // PAINEL PRINCIPAL
  // ==========================================

  async function dashboard() {
    if (!(await isAdmin())) {
      await supabase.auth.signOut()
      loginScreen()
      return
    }

    app!.innerHTML = `
      <div class="admin">

        <header class="admin-header">
          <div>
            <h1>PITBULL <span>PRIME</span></h1>
            <p>Painel de gerenciamento de plataformas</p>
          </div>

          <button class="secondary" id="logout">Sair</button>
        </header>

        <section class="stats-grid">

          <div class="stat-card">
            <span>Total de plataformas</span>
            <strong id="stat-total">0</strong>
          </div>

          <div class="stat-card">
            <span>Publicadas</span>
            <strong id="stat-published">0</strong>
          </div>

          <div class="stat-card">
            <span>Rascunhos</span>
            <strong id="stat-drafts">0</strong>
          </div>

        </section>

        <section class="admin-card">

          <h2 id="form-title">Cadastrar plataforma</h2>

          <form id="platform-form">

            <label>Nome da plataforma</label>
            <input name="name" required minlength="2"
              maxlength="100" placeholder="Ex: Plataforma XYZ">

            <label>Descrição</label>
            <textarea name="description"
              maxlength="500"
              placeholder="Descrição da plataforma"></textarea>

            <label>Categoria</label>
            <select name="category" required>
              <option value="Plataforma free">Plataforma free</option>
              <option value="Plataforma antiga">Plataforma antiga</option>
              <option value="Plataforma recente">Plataforma recente</option>
              <option value="Plataforma lançamento">Plataforma lançamento</option>
            </select>
            <small>Escolha uma categoria para organizar a plataforma no catálogo do site.</small>

            <label>Link de acesso</label>
            <input name="destination_url" type="url"
              required placeholder="https://...">

            <label>Logotipo da plataforma</label>
            <input name="logo" type="file"
              accept="image/png,image/jpeg,image/webp">

            <div id="current-image"></div>

            <label>Identificação</label>
            <select name="badge">
              <option value="Disponível">Disponível</option>
              <option value="Nova">Nova</option>
              <option value="Popular">Popular</option>
            </select>

            <label>Ordem de exibição</label>
            <input name="sort_order" type="number" value="0">

            <div class="check-row">
              <input type="checkbox" name="is_published" checked>
              <label>Publicar no site</label>
            </div>

            <button type="submit" id="save-button">
              Salvar plataforma
            </button>

            <button type="button" class="secondary"
              id="cancel-edit" hidden>
              Cancelar edição
            </button>

          </form>

          <div id="admin-message" class="admin-message"></div>

        </section>

        <section>
          <h2>Plataformas cadastradas</h2>

          <div id="platform-list" class="admin-grid">
            Carregando...
          </div>
        </section>

        <section class="admin-card">
          <h2 id="banner-form-title">Gerenciar banners do site</h2>
          <p>Cadastre banners para exibição na página inicial. Você pode deixar um banner como rascunho ou programar o período de publicação.</p>

          <form id="banner-form">
            <label>Título do banner</label>
            <input name="title" required minlength="2" maxlength="120"
              placeholder="Ex: Confira nossos novos lançamentos">

            <label>Descrição</label>
            <textarea name="description" maxlength="500"
              placeholder="Texto que aparecerá junto ao banner"></textarea>

            <label>Imagem do banner</label>
            <input name="banner_image" type="file"
              accept="image/png,image/jpeg,image/webp,image/gif">
            <div id="banner-image-preview"></div>

            <label>Texto do botão</label>
            <input name="button_label" maxlength="40" value="SAIBA MAIS"
              placeholder="Ex: ACESSAR AGORA">

            <label>Link do botão (opcional)</label>
            <input name="destination_url" type="url"
              placeholder="https://...">

            <label>Início da publicação (opcional)</label>
            <input name="starts_at" type="datetime-local">

            <label>Fim da publicação (opcional)</label>
            <input name="ends_at" type="datetime-local">

            <label>Ordem de exibição</label>
            <input name="sort_order" type="number" value="0">

            <div class="check-row">
              <input type="checkbox" name="is_published" checked>
              <label>Publicar banner</label>
            </div>

            <button type="submit" id="save-banner-button">Salvar banner</button>
            <button type="button" class="secondary" id="cancel-banner-edit" hidden>
              Cancelar edição
            </button>
          </form>

          <div id="banner-message" class="admin-message"></div>
        </section>

        <section>
          <h2>Banners cadastrados</h2>
          <div id="banner-list" class="admin-grid">Carregando...</div>
        </section>

      </div>
    `

    document.querySelector('#logout')!
      .addEventListener('click', async () => {
        await supabase.auth.signOut()
        loginScreen()
      })

    document.querySelector('#cancel-edit')!
      .addEventListener('click', () => resetForm())

    document.querySelector('#platform-form')!
      .addEventListener('submit', savePlatform)

    document.querySelector<HTMLInputElement>(
      '[name="logo"]'
    )!.addEventListener('change', previewImage)

    document.querySelector('#banner-form')!
      .addEventListener('submit', saveBanner)

    document.querySelector<HTMLInputElement>(
      '[name="banner_image"]'
    )!.addEventListener('change', previewBannerImage)

    document.querySelector('#cancel-banner-edit')!
      .addEventListener('click', () => resetBannerForm())

    await loadPlatforms()
    await loadBanners()
    await mountAdminControls()

    const root = app!.querySelector<HTMLElement>('.admin')
    if (root && !root.querySelector('.admin-shell')) {
      const ids = [
        ['platform-form','Cadastrar plataforma','＋','Cadastros'],
        ['platform-list','Plataformas','▦','Cadastros'],
        ['banner-form','Criar banner','▣','Conteúdo'],
        ['banner-list','Banners','▤','Conteúdo'],
        ['maintenance-panel','Manutenção','⚙','Sistema'],
        ['users-panel','Usuários','♙','Sistema'],
        ['notifications-panel','Mensagens','✉','Sistema'],
        ['support-admin-panel','Atendimento','💬','Sistema'],
        ['analytics-panel','Estatísticas','▥','Gestão'],
        ['news-panel','Novidades','✦','Conteúdo'],
        ['audit-panel','Auditoria','⛨','Segurança']
      ] as const
      const targets: Array<{id:string;label:string;icon:string;group:string}> = []
      const platformForm=root.querySelector('#platform-form')?.closest('section')
      const platformList=root.querySelector('#platform-list')?.closest('section')
      const bannerForm=root.querySelector('#banner-form')?.closest('section')
      const bannerList=root.querySelector('#banner-list')?.closest('section')
      const extra=root.querySelector('#admin-extra-controls')
      const extraCards=extra ? Array.from(extra.querySelectorAll<HTMLElement>(':scope > .admin-card')) : []
      const mapped=[platformForm,platformList,bannerForm,bannerList,...extraCards]
      mapped.forEach((el,index)=>{
        if(!el)return
        const item=ids[index]
        if(!item)return
        el.id=item[0]+'-section'
        targets.push({id:el.id,label:item[1],icon:item[2],group:item[3]})
      })
      const shell=document.createElement('div')
      shell.className='admin-shell'
      const sidebar=document.createElement('aside')
      sidebar.className='admin-sidebar'
      sidebar.innerHTML=`
        <div class="admin-sidebar-brand"><strong>PITBULL <span>PRIME</span></strong><small>Central administrativa</small></div>
        <div class="admin-sidebar-label">Visão geral</div>
        <nav>
          <a href="#admin-top" class="active"><span>⌂</span>Visão geral</a>
          ${targets.map(t=>`<a href="#${t.id}"><span>${t.icon}</span>${t.label}</a>`).join('')}
        </nav>
      `
      const main=document.createElement('div')
      main.className='admin-main'
      const children=Array.from(root.children)
      children.forEach(child=>main.appendChild(child))
      shell.append(sidebar,main)
      root.appendChild(shell)
      main.querySelector('.admin-header')?.setAttribute('id','admin-top')
      sidebar.querySelectorAll<HTMLAnchorElement>('a').forEach(link=>{
        link.addEventListener('click',()=>{
          sidebar.querySelectorAll('a').forEach(a=>a.classList.toggle('active',a===link))
        })
      })
    }
  }

  // ==========================================
  // PRÉ-VISUALIZAÇÃO DA IMAGEM
  // ==========================================

  function previewImage(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]

    const container = document.querySelector('#current-image')
    if (!container) return

    if (!file) {
      container.innerHTML = ''
      return
    }

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      message('Formato de imagem não permitido.', true)
      input.value = ''
      return
    }

    if (file.size > 3 * 1024 * 1024) {
      message('A imagem deve ter no máximo 3 MB.', true)
      input.value = ''
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      container.innerHTML = `
        <p>Pré-visualização:</p>
        <img
          class="image-preview"
          src="${escapeHTML(reader.result)}"
          alt="Pré-visualização"
        >
      `
    }

    reader.readAsDataURL(file)
  }

  // ==========================================
  // RESETAR FORMULÁRIO
  // ==========================================

  function resetForm() {
    editingId = null

    const form = document.querySelector<HTMLFormElement>(
      '#platform-form'
    )

    form?.reset()

    const title = document.querySelector('#form-title')
    if (title) title.textContent = 'Cadastrar plataforma'

    const button = document.querySelector('#save-button')
    if (button) button.textContent = 'Salvar plataforma'

    const cancel = document.querySelector<HTMLButtonElement>(
      '#cancel-edit'
    )

    if (cancel) cancel.hidden = true

    const image = document.querySelector('#current-image')
    if (image) image.innerHTML = ''

    message('')
  }

  // ==========================================
  // OBTER CAMINHO DA IMAGEM
  // ==========================================

  function getImagePath(platform: Platform): string | null {
    const path = platform.image_path

    if (!path) return null

    // Não tentar remover imagens externas do Storage.
    if (/^https?:\/\//i.test(path)) return null

    return path
  }

  // ==========================================
  // REMOVER IMAGEM DO STORAGE
  // ==========================================

  async function removeStorageImage(path: string | null) {
    if (!path) return

    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([path])

    if (error) {
      console.error('Erro ao remover imagem:', error)
      throw error
    }
  }

  // ==========================================
  // SALVAR PLATAFORMA
  // ==========================================

  async function savePlatform(event: Event) {
    event.preventDefault()

    const form = event.currentTarget as HTMLFormElement
    const data = new FormData(form)

    const saveButton = document.querySelector<HTMLButtonElement>(
      '#save-button'
    )!

    if (!(await isAdmin())) {
      message('Sessão administrativa inválida.', true)
      return
    }

    const name = String(data.get('name') || '').trim()
    const destination = String(
      data.get('destination_url') || ''
    ).trim()

    let uploadedImage: string | null = null

    if (!name || !destination) {
      message('Preencha os campos obrigatórios.', true)
      return
    }

    try {
      const url = new URL(destination)

      if (!['http:', 'https:'].includes(url.protocol)) {
        throw new Error('Link de acesso inválido.')
      }

      const file = data.get('logo') as File

      saveButton.disabled = true
      saveButton.textContent = 'Salvando...'

      const oldPlatform = editingId
        ? platforms.find(item => item.id === editingId)
        : undefined

      if (editingId && !oldPlatform) {
        throw new Error('Plataforma não encontrada. Atualize a página.')
      }

      // Upload da nova imagem.
      if (file && file.size > 0) {
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
          throw new Error('Formato de imagem não permitido.')
        }

        if (file.size > 3 * 1024 * 1024) {
          throw new Error('A imagem deve ter no máximo 3 MB.')
        }

        const extension = file.type === 'image/png'
          ? 'png'
          : file.type === 'image/webp'
            ? 'webp'
            : 'jpg'

        uploadedImage = `${crypto.randomUUID()}.${extension}`

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(uploadedImage, file, {
            contentType: file.type,
            upsert: false
          })

        if (uploadError) throw uploadError
      }

      const platform = {
        name,
        description: String(data.get('description') || ''),
        category: String(data.get('category')),
        destination_url: destination,
        badge: String(data.get('badge')),
        sort_order: Number(data.get('sort_order') || 0),
        is_published: data.get('is_published') === 'on',
        updated_at: new Date().toISOString()
      }

      // Só altera image_path quando uma imagem nova foi enviada.
      const payload = uploadedImage
        ? { ...platform, image_path: uploadedImage }
        : platform

      const { data: result, error: saveError } = await supabase.functions.invoke('pitbull-admin', {
        body: { action: 'admin_platform_save', id: editingId, payload }
      })

      if (saveError || result?.error) {
        throw new Error(result?.error || saveError?.message || 'Falha ao salvar plataforma.')
      }

      // A imagem antiga só é removida depois da atualização no banco.
      if (uploadedImage && oldPlatform) {
        const oldPath = getImagePath(oldPlatform)

        if (oldPath && oldPath !== uploadedImage) {
          try {
            await removeStorageImage(oldPath)
          } catch {
            console.warn('A plataforma foi atualizada, mas a imagem antiga não foi removida.')
          }
        }
      }

      message(
        editingId
          ? 'Plataforma atualizada com sucesso!'
          : 'Plataforma cadastrada com sucesso!'
      )

      resetForm()
      await loadPlatforms()

    } catch (error) {
      // Se o banco falhou, tenta remover o arquivo recém-enviado.
      if (uploadedImage) {
        try {
          await removeStorageImage(uploadedImage)
        } catch (cleanupError) {
          console.error('Falha ao limpar upload:', cleanupError)
        }
      }

      const errorMessage = error && typeof error === 'object' && 'message' in error
        ? String((error as { message?: unknown }).message || 'Erro desconhecido ao salvar plataforma.')
        : error instanceof Error
          ? error.message
          : 'Erro desconhecido ao salvar plataforma.'

      console.error('Erro ao salvar plataforma:', error)
      message('Erro ao salvar plataforma: ' + errorMessage, true)

    } finally {
      saveButton.disabled = false
      saveButton.textContent = editingId
        ? 'Atualizar plataforma'
        : 'Salvar plataforma'
    }
  }

  // ==========================================
  // ESTATÍSTICAS
  // ==========================================

  function updateStats() {
    const total = platforms.length

    const published = platforms.filter(
      item => item.is_published
    ).length

    const drafts = total - published

    const totalElement = document.querySelector('#stat-total')
    const publishedElement = document.querySelector('#stat-published')
    const draftsElement = document.querySelector('#stat-drafts')

    if (totalElement) totalElement.textContent = String(total)
    if (publishedElement) publishedElement.textContent = String(published)
    if (draftsElement) draftsElement.textContent = String(drafts)
  }

  // ==========================================
  // CARREGAR PLATAFORMAS
  // ==========================================

  async function loadPlatforms() {
    const list = document.querySelector('#platform-list')
    if (!list) return

    list.textContent = 'Carregando plataformas...'

    const { data, error } = await supabase.functions.invoke('pitbull-admin', {
      body: { action: 'admin_platform_list' }
    })

    if (error || data?.error) {
      list.textContent = 'Erro ao carregar plataformas: ' + (data?.error || error?.message || 'Falha inesperada.')
      return
    }

    platforms = (data?.platforms || []) as Platform[]

    updateStats()

    if (!platforms.length) {
      list.textContent = 'Nenhuma plataforma cadastrada.'
      return
    }

    list.innerHTML = platforms.map(platform => {
      const image = platform.image_path
        ? supabase.storage
            .from(BUCKET)
            .getPublicUrl(platform.image_path).data.publicUrl
        : ''

      const status = platform.is_published
        ? '<span class="status published">PUBLICADO</span>'
        : '<span class="status draft">RASCUNHO</span>'

      return `
        <article class="platform-card">

          ${image
            ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(platform.name)}">`
            : '<div>Sem logotipo</div>'}

          <h3>${escapeHTML(platform.name)}</h3>

          <p>${escapeHTML(platform.description)}</p>

          <p>Categoria: ${escapeHTML(platform.category)}</p>

          ${status}

          <div class="platform-actions">

            <button data-edit="${escapeHTML(platform.id)}">
              Editar
            </button>

            <button
              class="${platform.is_published ? 'secondary' : 'success'}"
              data-toggle="${escapeHTML(platform.id)}">
              ${platform.is_published ? 'Despublicar' : 'Publicar'}
            </button>

            <button class="danger"
              data-delete="${escapeHTML(platform.id)}">
              Excluir
            </button>

          </div>
        </article>
      `
    }).join('')

    attachPlatformActions(list)
  }

  // ==========================================
  // AÇÕES DAS PLATAFORMAS
  // ==========================================

  function attachPlatformActions(list: Element) {

    // EDITAR
    list.querySelectorAll<HTMLButtonElement>('[data-edit]')
      .forEach(button => {
        button.addEventListener('click', () => {
          const platform = platforms.find(
            item => item.id === button.dataset.edit
          )

          if (!platform) return

          editingId = platform.id

          const form = document.querySelector<HTMLFormElement>(
            '#platform-form'
          )!

          const fields = form.elements as any

          fields.name.value = platform.name
          fields.description.value = platform.description

          // Mantém categorias antigas selecionáveis durante a edição,
          // sem exibi-las como opções para novos cadastros.
          const knownCategories = [
            'Plataforma free',
            'Plataforma antiga',
            'Plataforma recente',
            'Plataforma lançamento'
          ]

          if (platform.category && !knownCategories.includes(platform.category)) {
            const legacyOption = document.createElement('option')
            legacyOption.value = platform.category
            legacyOption.textContent = `Categoria anterior: ${platform.category}`
            fields.category.appendChild(legacyOption)
          }

          fields.category.value = platform.category
          fields.destination_url.value = platform.destination_url
          fields.badge.value = platform.badge
          fields.sort_order.value = platform.sort_order
          fields.is_published.checked = platform.is_published

          const imageContainer = document.querySelector('#current-image')

          if (imageContainer) {
            const image = platform.image_path
              ? supabase.storage
                  .from(BUCKET)
                  .getPublicUrl(platform.image_path).data.publicUrl
              : ''

            imageContainer.innerHTML = image
              ? `
                <p>Imagem atual:</p>
                <img
                  class="image-preview"
                  src="${escapeHTML(image)}"
                  alt="Imagem atual"
                >
                <p>Envie outra imagem somente se desejar substituí-la.</p>
              `
              : ''
          }

          document.querySelector('#form-title')!.textContent =
            'Editar plataforma'

          document.querySelector('#save-button')!.textContent =
            'Atualizar plataforma'

          document.querySelector<HTMLButtonElement>(
            '#cancel-edit'
          )!.hidden = false

          message('Editando: ' + platform.name)

          window.scrollTo({ top: 0, behavior: 'smooth' })
        })
      })

    // PUBLICAR / DESPUBLICAR
    list.querySelectorAll<HTMLButtonElement>('[data-toggle]')
      .forEach(button => {
        button.addEventListener('click', async () => {
          const platform = platforms.find(
            item => item.id === button.dataset.toggle
          )

          if (!platform) return

          if (!(await isAdmin())) {
            message('Sessão administrativa inválida.', true)
            return
          }

          button.disabled = true

          const { data, error } = await supabase.functions.invoke('pitbull-admin', {
            body: { action: 'admin_platform_toggle', id: platform.id, is_published: !platform.is_published }
          })

          if (error || data?.error) {
            message('Erro ao alterar publicação: ' + (data?.error || error?.message || 'Falha inesperada.'), true)
            button.disabled = false
            return
          }

          message(
            platform.is_published
              ? 'Plataforma despublicada.'
              : 'Plataforma publicada com sucesso!'
          )

          await loadPlatforms()
        })
      })

    // EXCLUIR
    list.querySelectorAll<HTMLButtonElement>('[data-delete]')
      .forEach(button => {
        button.addEventListener('click', async () => {
          const platform = platforms.find(
            item => item.id === button.dataset.delete
          )

          if (!platform) return

          const confirmed = confirm(
            `Tem certeza que deseja excluir "${platform.name}"? Esta ação não pode ser desfeita.`
          )

          if (!confirmed) return

          if (!(await isAdmin())) {
            message('Sessão administrativa inválida.', true)
            return
          }

          button.disabled = true

          // Exclusão administrativa no servidor: não concede DELETE direto ao navegador.
          const { data, error } = await supabase.functions.invoke('pitbull-admin', {
            body: { action: 'admin_platform_delete', id: platform.id }
          })

          if (error || data?.error) {
            message('Erro ao excluir plataforma: ' + (data?.error || error?.message || 'Falha inesperada.'), true)
            button.disabled = false
            return
          }

          const imagePath = getImagePath(platform)

          if (editingId === platform.id) {
            resetForm()
          }

          await loadPlatforms()

          if (!imagePath) {
            message('Plataforma excluída com sucesso.')
          } else {
            message('Plataforma excluída. Verifique o Storage se houver falha de remoção.')
          }
        })
      })
  }

  // ==========================================
  // GERENCIAMENTO DE BANNERS
  // ==========================================

  function bannerMessage(text: string, error = false) {
    const element = document.querySelector('#banner-message')
    if (!element) return
    element.textContent = text
    element.classList.toggle('error', error)
  }

  function bannerImagePath(banner: SiteBanner): string | null {
    const path = banner.image_path
    if (!path || /^https?:\/\//i.test(path)) return null
    return path
  }

  async function removeBannerStorageImage(path: string | null) {
    if (!path) return
    const { error } = await supabase.storage
      .from(BANNER_BUCKET)
      .remove([path])
    if (error) throw error
  }

  function previewBannerImage(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    const container = document.querySelector('#banner-image-preview')
    if (!container) return

    if (!file) {
      container.innerHTML = ''
      return
    }

    const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
    if (!allowed.includes(file.type)) {
      bannerMessage('Formato inválido. Use PNG, JPG, WEBP ou GIF.', true)
      input.value = ''
      container.innerHTML = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      bannerMessage('A imagem do banner deve ter no máximo 5 MB.', true)
      input.value = ''
      container.innerHTML = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      container.innerHTML = `
        <p>Pré-visualização:</p>
        <img class="image-preview" src="${escapeHTML(reader.result)}"
          alt="Pré-visualização do banner">
      `
    }
    reader.readAsDataURL(file)
  }

  function resetBannerForm() {
    editingBannerId = null
    const form = document.querySelector<HTMLFormElement>('#banner-form')
    form?.reset()

    const title = document.querySelector('#banner-form-title')
    if (title) title.textContent = 'Gerenciar banners do site'

    const button = document.querySelector('#save-banner-button')
    if (button) button.textContent = 'Salvar banner'

    const cancel = document.querySelector<HTMLButtonElement>('#cancel-banner-edit')
    if (cancel) cancel.hidden = true

    const preview = document.querySelector('#banner-image-preview')
    if (preview) preview.innerHTML = ''

    bannerMessage('')
  }

  async function saveBanner(event: Event) {
    event.preventDefault()

    // Capture o formulário enquanto o evento ainda está ativo.
    // Não leia event.currentTarget depois de um await: o navegador pode limpá-lo.
    const form = event.currentTarget

    if (!(form instanceof HTMLFormElement)) {
      bannerMessage('Formulário do banner não encontrado.', true)
      return
    }

    const data = new FormData(form)

    const saveButton = document.querySelector<HTMLButtonElement>(
      '#save-banner-button'
    )

    if (!saveButton) {
      bannerMessage('Botão de salvar banner não encontrado.', true)
      return
    }

    if (!(await isAdmin())) {
      bannerMessage('Sessão administrativa inválida.', true)
      return
    }

    const title = String(data.get('title') || '').trim()
    const destination = String(data.get('destination_url') || '').trim()
    const file = data.get('banner_image') as File
    let uploadedImage: string | null = null

    if (!title) {
      bannerMessage('Informe o título do banner.', true)
      return
    }

    let destinationUrl: string | null = null
    if (destination) {
      try {
        const parsed = new URL(destination)
        if (!['http:', 'https:'].includes(parsed.protocol)) {
          throw new Error('Link do botão inválido.')
        }
        destinationUrl = parsed.toString()
      } catch {
        bannerMessage('Informe um link válido começando com https:// ou http://.', true)
        return
      }
    }

    const startsValue = String(data.get('starts_at') || '')
    const endsValue = String(data.get('ends_at') || '')
    const startsAt = startsValue ? new Date(startsValue) : null
    const endsAt = endsValue ? new Date(endsValue) : null

    if (startsAt && Number.isNaN(startsAt.getTime())) {
      bannerMessage('A data de início é inválida.', true)
      return
    }
    if (endsAt && Number.isNaN(endsAt.getTime())) {
      bannerMessage('A data de término é inválida.', true)
      return
    }
    if (startsAt && endsAt && endsAt <= startsAt) {
      bannerMessage('A data de término deve ser posterior à data de início.', true)
      return
    }

    const oldBanner = editingBannerId
      ? banners.find(item => item.id === editingBannerId)
      : undefined

    if (editingBannerId && !oldBanner) {
      bannerMessage('Banner não encontrado. Atualize a página.', true)
      return
    }

    try {
      saveButton.disabled = true
      saveButton.textContent = 'Salvando...'

      if (file && file.size > 0) {
        const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']
        if (!allowed.includes(file.type)) {
          throw new Error('Formato inválido. Use PNG, JPG, WEBP ou GIF.')
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error('A imagem do banner deve ter no máximo 5 MB.')
        }

        const extension = file.type === 'image/png' ? 'png'
          : file.type === 'image/webp' ? 'webp'
          : file.type === 'image/gif' ? 'gif' : 'jpg'

        uploadedImage = `${crypto.randomUUID()}.${extension}`
        const { error: uploadError } = await supabase.storage
          .from(BANNER_BUCKET)
          .upload(uploadedImage, file, {
            contentType: file.type,
            upsert: false
          })
        if (uploadError) throw uploadError
      }

      const payload = {
        title,
        description: String(data.get('description') || '').trim(),
        button_label: String(data.get('button_label') || 'SAIBA MAIS').trim() || 'SAIBA MAIS',
        destination_url: destinationUrl,
        starts_at: startsAt ? startsAt.toISOString() : null,
        ends_at: endsAt ? endsAt.toISOString() : null,
        sort_order: Number(data.get('sort_order') || 0),
        is_published: data.get('is_published') === 'on',
        updated_at: new Date().toISOString(),
        ...(uploadedImage ? { image_path: uploadedImage } : {})
      }

      const { data: result, error: saveError } = await supabase.functions.invoke('pitbull-admin', {
        body: { action: 'admin_banner_save', id: editingBannerId, payload }
      })

      if (saveError || result?.error) {
        throw new Error(result?.error || saveError?.message || 'Falha ao salvar banner.')
      }

      if (uploadedImage && oldBanner) {
        const oldPath = bannerImagePath(oldBanner)
        if (oldPath && oldPath !== uploadedImage) {
          try {
            await removeBannerStorageImage(oldPath)
          } catch (cleanupError) {
            console.warn('Banner atualizado, mas a imagem anterior não foi removida.', cleanupError)
          }
        }
      }

      bannerMessage(editingBannerId
        ? 'Banner atualizado com sucesso!'
        : 'Banner cadastrado com sucesso!')

      resetBannerForm()
      await loadBanners()
    } catch (error) {
      if (uploadedImage) {
        try {
          await removeBannerStorageImage(uploadedImage)
        } catch (cleanupError) {
          console.error('Falha ao limpar upload do banner:', cleanupError)
        }
      }
      bannerMessage(
        error instanceof Error ? error.message : 'Erro ao salvar banner.',
        true
      )
    } finally {
      saveButton.disabled = false
      saveButton.textContent = editingBannerId ? 'Atualizar banner' : 'Salvar banner'
    }
  }

  async function loadBanners() {
    const list = document.querySelector('#banner-list')
    if (!list) return

    list.textContent = 'Carregando banners...'

    const { data, error } = await supabase.functions.invoke('pitbull-admin', {
      body: { action: 'admin_banner_list' }
    })

    if (error || data?.error) {
      list.textContent = 'Erro ao carregar banners: ' + (data?.error || error?.message || 'Falha inesperada.')
      return
    }

    banners = (data?.banners || []) as SiteBanner[]

    if (!banners.length) {
      list.textContent = 'Nenhum banner cadastrado.'
      return
    }

    list.innerHTML = banners.map(banner => {
      const image = banner.image_path
        ? supabase.storage.from(BANNER_BUCKET)
            .getPublicUrl(banner.image_path).data.publicUrl
        : ''

      const status = banner.is_published
        ? '<span class="status published">PUBLICADO</span>'
        : '<span class="status draft">RASCUNHO</span>'

      const period = [
        banner.starts_at ? `Início: ${new Date(banner.starts_at).toLocaleString('pt-BR')}` : '',
        banner.ends_at ? `Fim: ${new Date(banner.ends_at).toLocaleString('pt-BR')}` : ''
      ].filter(Boolean).join(' · ')

      return `
        <article class="banner-card">
          ${image
            ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(banner.title)}">`
            : '<div>Sem imagem</div>'}
          <h3>${escapeHTML(banner.title)}</h3>
          <p>${escapeHTML(banner.description)}</p>
          <p class="banner-meta">Botão: ${escapeHTML(banner.button_label)}</p>
          <p class="banner-meta">Duração: ${Number(banner.display_duration_seconds || 5)}s · Troca automática: ${banner.auto_advance === false ? 'Desativada' : 'Ativada'}</p>
          ${period ? `<p class="banner-meta">${escapeHTML(period)}</p>` : ''}
          ${status}
          <div class="banner-actions">
            <button data-banner-edit="${escapeHTML(banner.id)}">Editar</button>
            <button class="${banner.is_published ? 'secondary' : 'success'}"
              data-banner-toggle="${escapeHTML(banner.id)}">
              ${banner.is_published ? 'Despublicar' : 'Publicar'}
            </button>
            <button class="danger" data-banner-delete="${escapeHTML(banner.id)}">
              Excluir
            </button>
          </div>
        </article>
      `
    }).join('')

    attachBannerActions(list)
  }

  function attachBannerActions(list: Element) {
    list.querySelectorAll<HTMLButtonElement>('[data-banner-edit]')
      .forEach(button => button.addEventListener('click', () => {
        const banner = banners.find(item => item.id === button.dataset.bannerEdit)
        if (!banner) return

        editingBannerId = banner.id
        const form = document.querySelector<HTMLFormElement>('#banner-form')!
        const fields = form.elements as any

        fields.title.value = banner.title
        fields.description.value = banner.description
        fields.button_label.value = banner.button_label
        fields.destination_url.value = banner.destination_url || ''
        fields.starts_at.value = banner.starts_at
          ? new Date(banner.starts_at).toISOString().slice(0, 16)
          : ''
        fields.ends_at.value = banner.ends_at
          ? new Date(banner.ends_at).toISOString().slice(0, 16)
          : ''
        fields.sort_order.value = banner.sort_order
        fields.display_duration_seconds.value = banner.display_duration_seconds ?? 5
        fields.auto_advance.checked = banner.auto_advance !== false
        fields.is_published.checked = banner.is_published

        const imageContainer = document.querySelector('#banner-image-preview')
        const image = banner.image_path
          ? supabase.storage.from(BANNER_BUCKET)
              .getPublicUrl(banner.image_path).data.publicUrl
          : ''

        if (imageContainer) {
          imageContainer.innerHTML = image
            ? `<p>Imagem atual:</p><img class="image-preview"
                src="${escapeHTML(image)}" alt="Imagem atual do banner">
               <p>Envie outra imagem somente se desejar substituí-la.</p>`
            : ''
        }

        document.querySelector('#banner-form-title')!.textContent = 'Editar banner'
        document.querySelector('#save-banner-button')!.textContent = 'Atualizar banner'
        document.querySelector<HTMLButtonElement>('#cancel-banner-edit')!.hidden = false
        bannerMessage('Editando: ' + banner.title)
        window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
      }))

    list.querySelectorAll<HTMLButtonElement>('[data-banner-toggle]')
      .forEach(button => button.addEventListener('click', async () => {
        const banner = banners.find(item => item.id === button.dataset.bannerToggle)
        if (!banner) return

        if (!(await isAdmin())) {
          bannerMessage('Sessão administrativa inválida.', true)
          return
        }

        button.disabled = true
        const { data, error } = await supabase.functions.invoke('pitbull-admin', {
          body: { action: 'admin_banner_toggle', id: banner.id, is_published: !banner.is_published }
        })

        if (error || data?.error) {
          bannerMessage('Erro ao alterar publicação: ' + (data?.error || error?.message || 'Falha inesperada.'), true)
          button.disabled = false
          return
        }

        bannerMessage(banner.is_published
          ? 'Banner despublicado.'
          : 'Banner publicado com sucesso!')
        await loadBanners()
      }))

    list.querySelectorAll<HTMLButtonElement>('[data-banner-delete]')
      .forEach(button => button.addEventListener('click', async () => {
        const banner = banners.find(item => item.id === button.dataset.bannerDelete)
        if (!banner) return

        if (!confirm(`Tem certeza que deseja excluir o banner "${banner.title}"?`)) return

        if (!(await isAdmin())) {
          bannerMessage('Sessão administrativa inválida.', true)
          return
        }

        button.disabled = true
        const { data, error } = await supabase.functions.invoke('pitbull-admin', {
          body: { action: 'admin_banner_delete', id: banner.id }
        })

        if (error || data?.error) {
          bannerMessage('Erro ao excluir banner: ' + (data?.error || error?.message || 'Falha inesperada.'), true)
          button.disabled = false
          return
        }

        if (editingBannerId === banner.id) resetBannerForm()
        await loadBanners()
        bannerMessage(data?.storage_warning || 'Banner excluído com sucesso.', Boolean(data?.storage_warning))
      }))
  }

  // ==========================================
  // INICIAR
  // ==========================================

  async function start() {
    const { data, error } = await supabase.auth.getSession()

    if (error) {
      loginScreen()
      return
    }

    if (data.session) {
      await dashboard()
    } else {
      loginScreen()
    }
  }

  start()
}
