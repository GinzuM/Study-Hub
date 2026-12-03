// =========================================================================
// js/auth.js — Autenticação Estrita + Sessão Única (1 Dispositivo por Vez)
// =========================================================================

const SUPABASE_URL = 'https://sqhymzvkfqudmridwmop.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_flOOhNjr0YJ8es0EtyLG5w_csXqh0n_';

const THEME_STORAGE_KEY = 'studylab_clean_theme';
const SESSION_TOKEN_KEY = 'studylab_clean_session_token';

let supabaseClient = null;
let sessionRealtimeChannel = null;
let sessionHeartbeatTimer = null;
let isKickingOut = false;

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

// =========================================================================
// TEMA (COMPARTILHADO ENTRE LOGIN.HTML E INDEX.HTML)
// =========================================================================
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

// =========================================================================
// NAVEGAÇÃO E FEEDBACK
// =========================================================================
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

function redirectToLogin(reason) {
  if (!isCurrentlyOnLoginPage()) {
    const suffix = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    window.location.replace(getAppUrl('/pages/login.html') + suffix);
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

// =========================================================================
// CONTROLE DE SESSÃO ÚNICA (1 DISPOSITIVO POR CONTA)
// =========================================================================
function generateSessionToken() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return window.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

function getLocalSessionToken() {
  try { return localStorage.getItem(SESSION_TOKEN_KEY); } catch (e) { return null; }
}

function setLocalSessionToken(token) {
  try { localStorage.setItem(SESSION_TOKEN_KEY, token); } catch (e) {}
}

function clearLocalSessionToken() {
  try { localStorage.removeItem(SESSION_TOKEN_KEY); } catch (e) {}
}

function cleanupSessionWatchers() {
  if (sessionHeartbeatTimer) {
    clearInterval(sessionHeartbeatTimer);
    sessionHeartbeatTimer = null;
  }
  if (sessionRealtimeChannel && supabaseClient) {
    try { supabaseClient.removeChannel(sessionRealtimeChannel); } catch (e) {}
    sessionRealtimeChannel = null;
  }
}

async function registerSingleSession(userId) {
  const token = generateSessionToken();
  setLocalSessionToken(token);

  const { error } = await supabaseClient
    .from('user_sessions')
    .upsert(
      { user_id: userId, session_token: token, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' }
    );

  if (error) {
    clearLocalSessionToken();
    throw error;
  }

  // Revoga refresh tokens de outros dispositivos imediatamente
  try {
    await supabaseClient.auth.signOut({ scope: 'others' });
  } catch (e) {}
}

async function isCurrentDeviceSessionValid(userId) {
  const localToken = getLocalSessionToken();
  if (!localToken) return false;

  const { data, error } = await supabaseClient
    .from('user_sessions')
    .select('session_token')
    .eq('user_id', userId)
    .maybeSingle();

  if (error || !data) return false;
  return data.session_token === localToken;
}

async function kickOutSession(reason = 'session_replaced') {
  if (isKickingOut) return;
  isKickingOut = true;

  cleanupSessionWatchers();
  clearLocalSessionToken();
  window.currentSessionUser = null;

  if (supabaseClient) {
    try { await supabaseClient.auth.signOut({ scope: 'local' }); } catch (e) {}
  }

  if (isCurrentlyOnLoginPage()) {
    isKickingOut = false;
    if (reason === 'session_replaced') {
      showFeedback('Sua conta foi conectada em outro dispositivo. Esta sessão foi encerrada.', true);
    }
  } else {
    redirectToLogin(reason);
  }
}

function startSingleSessionWatcher(userId) {
  cleanupSessionWatchers();

  // 1) Derrubada instantânea via Supabase Realtime
  sessionRealtimeChannel = supabaseClient
    .channel(`single-session-${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'user_sessions',
        filter: `user_id=eq.${userId}`
      },
      (payload) => {
        const localToken = getLocalSessionToken();
        if (payload.eventType === 'DELETE') {
          kickOutSession('session_replaced');
          return;
        }
        const remoteToken = payload.new && payload.new.session_token;
        if (remoteToken && remoteToken !== localToken) {
          kickOutSession('session_replaced');
        }
      }
    )
    .subscribe();

  // 2) Revalidação ao retornar para a aba
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && window.currentSessionUser) {
      const valid = await isCurrentDeviceSessionValid(userId);
      if (!valid) kickOutSession('session_replaced');
    }
  });

  // 3) Fallback periódico caso o WebSocket caia em redes restritas
  sessionHeartbeatTimer = setInterval(async () => {
    if (!window.currentSessionUser) return;
    const valid = await isCurrentDeviceSessionValid(userId);
    if (!valid) kickOutSession('session_replaced');
  }, 60000);
}

// =========================================================================
// LOGIN (APENAS CONTAS PRÉ-CRIADAS NO SUPABASE)
// =========================================================================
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
    showFeedback('Autenticação não configurada em js/auth.js.', true);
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

    await registerSingleSession(data.user.id);
    showFeedback('Acesso liberado. Redirecionando...', false);
    setTimeout(() => redirectToMainApp(), 150);
  } catch (err) {
    try { await supabaseClient.auth.signOut({ scope: 'local' }); } catch (e2) {}
    showFeedback('Erro ao registrar sessão única. Verifique sua conexão e tente novamente.', true);
    if (btn) {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }

  return false;
};

// =========================================================================
// GUARDA DE SESSÃO
// =========================================================================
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

  if (onLogin) {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'session_replaced') {
      showFeedback('Sua conta foi conectada em outro dispositivo. Esta sessão foi encerrada.', true);
    }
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

  if (!activeUser) {
    if (!onLogin) redirectToLogin();
    return;
  }

  const deviceValid = await isCurrentDeviceSessionValid(activeUser.id);
  if (!deviceValid) {
    await kickOutSession('session_replaced');
    return;
  }

  if (onLogin) {
    redirectToMainApp();
    return;
  }

  window.currentSessionUser = activeUser;
  document.querySelectorAll('.user-display-email').forEach(el => {
    el.textContent = activeUser.email;
  });

  startSingleSessionWatcher(activeUser.id);

  if (typeof window.onAuthReady === 'function') {
    window.onAuthReady(activeUser);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initSavedTheme();
  checkSessionGuard();

  if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        cleanupSessionWatchers();
        clearLocalSessionToken();
        window.currentSessionUser = null;
        if (!isKickingOut) redirectToLogin();
      }
    });
  }

  document.querySelectorAll('#btn-logout, .btn-logout').forEach(btn => {
    btn.addEventListener('click', async () => {
      isKickingOut = true;
      cleanupSessionWatchers();
      clearLocalSessionToken();
      if (supabaseClient && isRealSupabaseConfigured) {
        try { await supabaseClient.auth.signOut({ scope: 'local' }); } catch (e) {}
      }
      redirectToLogin();
    });
  });
});
