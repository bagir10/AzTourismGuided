// =====================================================================
// Google ilə giriş (Supabase Auth, PKCE).
// Axın: Google → Supabase → sayta ?code=... ilə qayıdış → Supabase tokeni backend-ə verilir →
// backend users cədvəli ilə sinxronlaşdırıb adi sayt tokeni qaytarır. Supabase sessiyası sonra silinir.
// Yalnız server rejimində işləyir (API_BASE dolu olanda).
// =====================================================================
const GoogleAuth = {
  FLAG: 'azt_oauth',
  // Versiya və heş birlikdə dəyişdirilməlidir
  SDK: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js',
  SRI: 'sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p',
  _client: null,

  available() {
    return API.live && !!SUPABASE_URL && !!SUPABASE_PUBLISHABLE_KEY && /^https?:$/.test(location.protocol);
  },
  // Kitabxana yalnız lazım olanda yüklənir
  async client() {
    if (GoogleAuth._client) return GoogleAuth._client;
    if (!window.supabase) {
      await new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = GoogleAuth.SDK; s.integrity = GoogleAuth.SRI; s.crossOrigin = 'anonymous';
        s.onload = resolve;
        s.onerror = () => { s.remove(); reject(new Error('SDK')); };
        document.head.appendChild(s);
      });
    }
    GoogleAuth._client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { flowType: 'pkce', detectSessionInUrl: false, autoRefreshToken: false, persistSession: true, storageKey: 'azt_sb_auth' }
    });
    return GoogleAuth._client;
  },
  async start() {
    const sb = await GoogleAuth.client();
    sessionStorage.setItem(GoogleAuth.FLAG, location.hash || '#/');
    const { error } = await sb.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } }
    });
    if (error) { sessionStorage.removeItem(GoogleAuth.FLAG); throw error; }
  },
  // Səhifə yüklənəndə: Google-dan qayıdış varsa, girişi tamamlayır
  async finish() {
    const back = sessionStorage.getItem(GoogleAuth.FLAG);
    if (back === null) return;
    sessionStorage.removeItem(GoogleAuth.FLAG);
    const q = new URLSearchParams(location.search);
    const code = q.get('code'), failed = q.get('error');
    if (!code && !failed) return; // istifadəçi geri qayıdıb
    history.replaceState(null, '', location.pathname + back);
    if (failed) { if (failed === 'access_denied') return; throw new Error(q.get('error_description') || failed); }
    if (!GoogleAuth.available()) return;
    const sb = await GoogleAuth.client();
    try {
      const { data, error } = await sb.auth.exchangeCodeForSession(code);
      if (error) throw error;
      await API.oauthLogin(data.session.access_token);
    } finally {
      await sb.auth.signOut({ scope: 'local' }).catch(() => {});
    }
  },
  message(e) {
    const m = {
      BLOCKED: { AZ: 'Hesabınız bloklanıb.', ENG: 'Your account is blocked.', RU: 'Ваш аккаунт заблокирован.' },
      ADMIN_PASSWORD: { AZ: 'Admin hesabına yalnız e-poçt və parolla daxil olmaq olar.', ENG: 'Admin accounts can only sign in with email and password.', RU: 'В аккаунт администратора можно войти только по эл. почте и паролю.' }
    }[e && e.code] || { AZ: 'Google ilə giriş alınmadı. Yenidən cəhd edin və ya e-poçtla davam edin.', ENG: 'Google sign-in failed. Try again or continue with email.', RU: 'Не удалось войти через Google. Повторите или продолжите с эл. почтой.' };
    return m[currentLang] || m.AZ;
  }
};
