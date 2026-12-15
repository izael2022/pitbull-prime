import { supabase } from './lib/supabase'

const app = document.querySelector<HTMLDivElement>('#app')

export function escapeHTML(value: string): string {
  return value.replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
  })[char]!)
}

export async function initAuth(): Promise<void> {
  if (!app) return

  const { data: sessionData } = await supabase.auth.getSession()
  const alreadyLoggedIn = Boolean(sessionData.session)

  app.innerHTML = `
    <main class="auth-page auth-christmas">
      <div class="auth-holiday-glow" aria-hidden="true"></div>
      <section class="auth-card auth-christmas-card">
        <a class="auth-brand" href="${import.meta.env.BASE_URL}" aria-label="PITBULL PRIME - Início">
          <img src="${import.meta.env.BASE_URL}pitbull-prime-logo.webp" alt="PITBULL PRIME" class="auth-brand-logo">
        </a>
        <div class="auth-holiday-heading">
          <span class="auth-holiday-kicker">✦ EDIÇÃO ESPECIAL ✦</span>
          <p>O espírito do Natal chegou à PITBULL PRIME</p>
        </div>

        <div id="auth-current-session" ${alreadyLoggedIn ? '' : 'hidden'}>
          <h1>Você já está conectado!</h1>
          <p class="auth-subtitle">Sua conta PITBULL PRIME está ativa neste navegador.</p>
          <button class="auth-submit" id="auth-home" type="button">Voltar ao site</button>
          <button class="auth-secondary" id="auth-logout" type="button">Sair da conta</button>
        </div>

        <div id="auth-forms" ${alreadyLoggedIn ? 'hidden' : ''}>
          <div class="auth-tabs" role="tablist" aria-label="Acesso à conta">
            <button type="button" class="auth-tab active" id="show-login">Entrar</button>
            <button type="button" class="auth-tab" id="show-signup">Criar conta</button>
          </div>

          <form id="login-form" class="auth-form">
            <h1>Bem-vindo de volta</h1>
            <p class="auth-subtitle">Entre na sua conta PITBULL PRIME.</p>
            <label for="login-email">E-mail</label>
            <input id="login-email" name="email" type="email" autocomplete="email" required placeholder="seuemail@exemplo.com">
            <label for="login-password">Senha</label>
            <input id="login-password" name="password" type="password" autocomplete="current-password" required minlength="6" placeholder="Sua senha">
            <div class="auth-message" id="login-message" role="status" aria-live="polite"></div>
            <button class="auth-submit" type="submit">Entrar</button>
          </form>

          <form id="signup-form" class="auth-form" hidden>
            <h1>Crie sua conta</h1>
            <p class="auth-subtitle">Preencha seus dados para começar.</p>
            <label for="signup-name">Nome completo</label>
            <input id="signup-name" name="name" type="text" autocomplete="name" required minlength="2" maxlength="100" placeholder="Seu nome">
            <label for="signup-email">E-mail</label>
            <input id="signup-email" name="email" type="email" autocomplete="email" required placeholder="seuemail@exemplo.com">
            <label for="signup-phone">Telefone</label>
            <input id="signup-phone" name="phone" type="tel" autocomplete="tel" inputmode="tel" required maxlength="20" placeholder="(00) 00000-0000">
            <label for="signup-password">Senha</label>
            <input id="signup-password" name="password" type="password" autocomplete="new-password" required minlength="8" placeholder="Crie uma senha com pelo menos 8 caracteres">
            <label for="signup-password-confirm">Confirmar senha</label>
            <input id="signup-password-confirm" name="password_confirm" type="password" autocomplete="new-password" required minlength="8" placeholder="Digite a senha novamente">
            <p class="auth-privacy-note">Seu telefone será usado apenas como dado de contato da conta. Não enviaremos SMS nem código de confirmação.</p>
            <div class="auth-message" id="signup-message" role="status" aria-live="polite"></div>
            <button class="auth-submit" type="submit">Criar minha conta</button>
          </form>
        </div>

        <a class="auth-back" href="${import.meta.env.BASE_URL}">← Voltar para o site</a>
      </section>
    </main>
  `

  const loginForm = document.querySelector<HTMLFormElement>('#login-form')!
  const signupForm = document.querySelector<HTMLFormElement>('#signup-form')!
  const loginTab = document.querySelector<HTMLButtonElement>('#show-login')!
  const signupTab = document.querySelector<HTMLButtonElement>('#show-signup')!

  function showForm(mode: 'login' | 'signup') {
    loginForm.hidden = mode !== 'login'
    signupForm.hidden = mode !== 'signup'
    loginTab.classList.toggle('active', mode === 'login')
    signupTab.classList.toggle('active', mode === 'signup')
  }

  function setMessage(id: string, message: string, error = false) {
    const element = document.querySelector<HTMLElement>(`#${id}`)
    if (!element) return
    element.textContent = message
    element.classList.toggle('error', error)
  }

  loginTab.addEventListener('click', () => showForm('login'))
  signupTab.addEventListener('click', () => showForm('signup'))

  loginForm.addEventListener('submit', async event => {
    event.preventDefault()
    const button = loginForm.querySelector<HTMLButtonElement>('button[type="submit"]')!
    const data = new FormData(loginForm)
    const email = String(data.get('email') || '').trim().toLowerCase()
    const password = String(data.get('password') || '')

    button.disabled = true
    button.textContent = 'Entrando...'
    setMessage('login-message', '')

    const { error } = await supabase.auth.signInWithPassword({ email, password })

    button.disabled = false
    button.textContent = 'Entrar'

    if (error) {
      setMessage('login-message', 'Não foi possível entrar. Confira seu e-mail e sua senha.', true)
      console.error('Erro no login:', error)
      return
    }

    window.location.assign(import.meta.env.BASE_URL)
  })

  signupForm.addEventListener('submit', async event => {
    event.preventDefault()
    const button = signupForm.querySelector<HTMLButtonElement>('button[type="submit"]')!
    const data = new FormData(signupForm)
    const name = String(data.get('name') || '').trim()
    const email = String(data.get('email') || '').trim().toLowerCase()
    const phone = String(data.get('phone') || '').trim()
    const digits = phone.replace(/\D/g, '')
    const password = String(data.get('password') || '')
    const passwordConfirm = String(data.get('password_confirm') || '')

    if (digits.length < 10 || digits.length > 13) {
      setMessage('signup-message', 'Informe um telefone válido com DDD.', true)
      return
    }
    if (password !== passwordConfirm) {
      setMessage('signup-message', 'As senhas não coincidem.', true)
      return
    }
    if (password.length < 8) {
      setMessage('signup-message', 'A senha precisa ter pelo menos 8 caracteres.', true)
      return
    }

    button.disabled = true
    button.textContent = 'Criando conta...'
    setMessage('signup-message', '')

    const { data: result, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          phone,
        }
      }
    })

    button.disabled = false
    button.textContent = 'Criar minha conta'

    if (error) {
      setMessage('signup-message', error.message.includes('already registered')
        ? 'Este e-mail já possui uma conta. Entre com sua senha.'
        : 'Não foi possível criar a conta. Verifique os dados e tente novamente.', true)
      console.error('Erro no cadastro:', error)
      return
    }

    if (!result.session) {
      setMessage('signup-message', 'O cadastro foi recebido, mas a confirmação de e-mail ainda está ativa no Supabase. O administrador precisa desativar “Confirm email” para liberar o acesso imediato.', true)
      return
    }

    window.location.assign(import.meta.env.BASE_URL)
  })

  document.querySelector<HTMLButtonElement>('#auth-home')?.addEventListener('click', () => {
    window.location.assign(import.meta.env.BASE_URL)
  })

  document.querySelector<HTMLButtonElement>('#auth-logout')?.addEventListener('click', async () => {
    await supabase.auth.signOut()
    window.location.reload()
  })
}
