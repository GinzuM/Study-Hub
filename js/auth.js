// =========================================================================
// js/auth.js — Controle de Acesso Estrito via Supabase (Multi-Domínio)
// =========================================================================

const SUPABASE_URL = 'https://sqhymzvkfqudmridwmop.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_flOOhNjr0YJ8es0EtyLG5w_csXqh0n_';

let supabaseClient = null;
const isRealSupabaseConfigured =
  SUPABASE_URL.startsWith('https://') &&
  SUPABASE_URL.includes('.supabase.co') &&
  !SUPABASE_URL.includes('pending') &&
  !SUPABASE_URL.includes('COLE_AQUI') &&
  SUPABASE_ANON_KEY.length > 40;

try {
  if (window.supabase && isRealSupabaseConfigured) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    });
    window.supabaseClient = supabaseClient;
  }
} catch (err) {
  console.error('Erro ao iniciar cliente Supabase:', err);
}

// Helper global de tema (compartilhado entre login.html e index.html)
const THEME_STORAGE_KEY = 'studylab_clean_theme';

window.applyStudyTheme = function(theme) {
  const validTheme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', validTheme);
  try { localStorage.setItem(THEME_STORAGE_KEY, validTheme); } catch (e) {}

  document.querySelectorAll('[data-theme-icon="sun"]').forEach(el => {
    el.classList.toggle('hidden', validTheme === 'light');
  });
  document.querySelectorAll('[data-theme-icon="moon"]').forEach(el => {
    el.classList.toggle('hidden', validTheme === 'dark');
  });
};

window.toggleStudyTheme = function() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  window.applyStudyTheme(current === 'dark' ? 'light' : 'dark');
};

function initSavedTheme() {
  let saved = 'dark';
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
  } catch (e) {}
  window.applyStudyTheme(saved);
}

function isCurrentlyOnLoginPage() {
  const cleanPath = window.location.pathname.toLowerCase();
  return cleanPath.includes('/login') || cleanPath.includes('\\login') || !!document.getElementById('form-login');
}

function getAppUrl(pathFromRoot) {
  if (window.location.protocol.startsWith('http')) {
    return window.location.origin + pathFromRoot;
  }
  return isCurrentlyOnLoginPage()
    ? (pathFromRoot === '/index.html' ? '../index.html' : 'login.html')
    : pathFromRoot.replace(/^\//, '');
}

function redirectToMainApp() {
  window.location.replace(getAppUrl('/index.html'));
}

function redirectToLogin() {
  if (!isCurrentlyOnLoginPage()) {
    window.location.replace(getAppUrl('/pages/login.html'));
  }
}

function showFeedback(msg, isError = true) {
  const box = document.getElementById('auth-feedback');
  if (!box) return;
  box.textContent = msg;
  box.classList.remove('hidden');
  box.style.background = isError ? 'var(--danger-soft)' : 'var(--accent-soft)';
  box.style.color = isError ? 'var(--danger)' : 'var(--accent)';
  box.style.borderColor = isError ? 'var(--danger)' : 'var(--accent-border)';
}

window.toggleAuthMode = function() {
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');
  const toggleBtn = document.getElementById('toggle-auth-mode');
  const feedback = document.getElementById('auth-feedback');
  if (!formLogin || !formRegister) return;

  if (feedback) feedback.classList.add('hidden');

  const isLoginVisible = !formLogin.classList.contains('hidden');
  if (isLoginVisible) {
    formLogin.classList.add('hidden');
    formRegister.classList.remove('hidden');
    if (toggleBtn) toggleBtn.textContent = 'Já possui acesso? Voltar para o login';
  } else {
    formRegister.classList.add('hidden');
    formLogin.classList.remove('hidden');
    if (toggleBtn) toggleBtn.textContent = 'Ainda não tem conta? Criar acesso';
  }
};

window.handleLoginSubmit = async function(e) {
  if (e) e.preventDefault();
  const email = (document.getElementById('login-email')?.value || '').trim().toLowerCase();
  const password = document.getElementById('login-password')?.value || '';
  const btn = document.getElementById('btn-submit-login');

  if (!email || !password) {
    showFeedback('Informe seu e-mail e sua senha.', true);
    return false;
  }

  if (!supabaseClient || !isRealSupabaseConfigured) {
    showFeedback('Autenticação não configurada. Insira SUPABASE_URL e SUPABASE_ANON_KEY em js/auth.js.', true);
    return false;
  }

  const originalText = btn ? btn.textContent : 'Entrar';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Validando acesso...';
  }

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error || !data?.session || !data?.user) {
      showFeedback('Não foi possível entrar: ' + (error?.message || 'Credenciais inválidas.'), true);
      if (btn) {
        btn.disabled = false;
        btn.textContent = originalText;
      }
      return false;
    }

    showFeedback('Acesso liberado. Redirecionando...', false);
    setTimeout(() => redirectToMainApp(), 150);
  } catch (err) {
    showFeedback('Erro de conexão com o servidor de autenticação.', true);
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }

  return false;
};

window.handleRegisterSubmit = async function(e) {
  if (e) e.preventDefault();
  const email = (document.getElementById('register-email')?.value || '').trim().toLowerCase();
  const password = document.getElementById('register-password')?.value || '';
  const btn = document.getElementById('btn-submit-register');

  if (!email || password.length < 6) {
    showFeedback('Informe um e-mail válido e senha com no mínimo 6 caracteres.', true);
    return false;
  }

  if (!supabaseClient || !isRealSupabaseConfigured) {
    showFeedback('Autenticação não configurada em js/auth.js.', true);
    return false;
  }

  const originalText = btn ? btn.textContent : 'Criar conta';
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Criando conta...';
  }

  try {
    const redirectUrl = window.location.protocol.startsWith('http')
      ? window.location.origin + '/pages/login.html'
      : undefined;

    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: redirectUrl ? { emailRedirectTo: redirectUrl } : undefined
    });

    if (error) {
      showFeedback('Erro no cadastro: ' + error.message, true);
      if (btn) {
        btn.disabled = false;
        btn.textContent = originalText;
      }
      return false;
    }

    if (data?.session && data?.user) {
      showFeedback('Conta criada. Redirecionando...', false);
      setTimeout(() => redirectToMainApp(), 150);
      return false;
    }

    showFeedback('Cadastro realizado. Verifique seu e-mail para confirmar o acesso.', false);
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  } catch (err) {
    showFeedback('Erro de conexão ao registrar conta.', true);
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }

  return false;
};

async function checkSessionGuard() {
  const onLogin = isCurrentlyOnLoginPage();

  if (!supabaseClient || !isRealSupabaseConfigured) {
    if (!onLogin) {
      redirectToLogin();
    } else {
      showFeedback('Configure SUPABASE_URL e SUPABASE_ANON_KEY em js/auth.js.', true);
    }
    return;
  }

  let activeUser = null;
  try {
    const { data: { session }, error } = await supabaseClient.auth.getSession();
    if (!error && session && session.user) {
      activeUser = { id: session.user.id, email: session.user.email };
    }
  } catch (err) {
    activeUser = null;
  }

  if (!activeUser && !onLogin) {
    redirectToLogin();
    return;
  }

  if (activeUser && onLogin) {
    redirectToMainApp();
    return;
  }

  if (activeUser && !onLogin) {
    window.currentSessionUser = activeUser;
    document.querySelectorAll('.user-display-email').forEach(el => {
      el.textContent = activeUser.email;
    });
    if (typeof window.onAuthReady === 'function') {
      window.onAuthReady(activeUser);
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initSavedTheme();
  checkSessionGuard();

  if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        window.currentSessionUser = null;
        redirectToLogin();
      }
    });
  }

  document.querySelectorAll('#btn-logout, .btn-logout').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (supabaseClient && isRealSupabaseConfigured) {
        try { await supabaseClient.auth.signOut(); } catch (e) {}
      }
      redirectToLogin();
    });
  });
});
