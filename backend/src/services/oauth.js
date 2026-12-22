// Google (Supabase Auth) istifadəçisini users cədvəli ilə sinxronlaşdırır
const db = require('../db');
const A = require('../auth');
const { fail, uid, safeName } = require('../utils');

// Parolu olmayan hesab: bcrypt heşi olmadığı üçün heç bir parol uyğun gəlmir
const NO_PASSWORD = '!oauth';
const linkKey = userId => 'oauth:' + userId;

// Tokeni Supabase yoxlayır; yalnız Google ilə alınmış sessiya qəbul edilir
async function googleProfile(token) {
  if (typeof token !== 'string' || token.length > 8000) fail(400, 'VALIDATION', 'accessToken yoxdur');
  const { data, error } = await db.auth().getUser(token);
  if (error || !data.user) fail(401, 'OAUTH_FAILED', 'Google sessiyası etibarsızdır');
  const user = data.user;
  // İmza artıq yoxlanıb: tokendən yalnız giriş üsulu oxunur (e-poçt+parol sessiyası qəbul edilmir)
  const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  const methods = (claims.amr || []).map(a => a.method || a);
  const identity = (user.identities || []).find(i => i.provider === 'google');
  const info = (identity && identity.identity_data) || {};
  const email = String(info.email || '').toLowerCase();
  if (!methods.includes('oauth') || !email || info.email_verified !== true || email !== String(user.email || '').toLowerCase()) {
    console.warn('Google girişi rədd edildi:', { methods, google: !!identity, verified: info.email_verified });
    fail(401, 'OAUTH_FAILED', 'Təsdiqlənmiş Google hesabı tələb olunur');
  }
  return { authId: user.id, email, name: info.full_name || info.name || email.split('@')[0], linkedTo: (user.app_metadata || {}).azt_user_id };
}

const findByEmail = email => db.one(db.from('users').select('*').eq('email', email));

async function signInWithGoogle(token) {
  const profile = await googleProfile(token);
  let user = await findByEmail(profile.email);
  if (!user) {
    const fresh = {
      id: uid('u'), email: profile.email, name: safeName(String(profile.name).slice(0, 100), { max: 100 }) || 'Qonaq',
      phone: '', pass_hash: NO_PASSWORD, role: 'user', blocked: false, created: Date.now(), last_login: Date.now()
    };
    try { await db.run(db.from('users').insert(fresh)); user = fresh; }
    catch (e) { if (!db.isDuplicate(e)) throw e; user = await findByEmail(profile.email); }
  }
  if (user.blocked) fail(403, 'BLOCKED', 'Hesab bloklanıb');
  if (user.role === 'admin') fail(403, 'ADMIN_PASSWORD', 'Admin yalnız parolla daxil olur');

  if (profile.linkedTo !== user.id) {
    // İlk birləşdirmə. E-poçtla qeydiyyat ünvanı təsdiqləmir, ona görə hesabı başqası açmış ola bilər:
    // köhnə parol və açıq sessiyalar ləğv edilir, sahiblik Google ilə sübut olunan şəxsə keçir.
    if (user.pass_hash !== NO_PASSWORD) await db.run(db.from('users').update({ pass_hash: NO_PASSWORD }).eq('id', user.id));
    await A.destroyAll('user', user.id);
    await db.run(db.from('settings').upsert({ key: linkKey(user.id), value: { authId: profile.authId } }, { onConflict: 'key' }));
    // app_metadata-nı yalnız server yaza bilər
    const { error } = await db.auth().admin.updateUserById(profile.authId, { app_metadata: { azt_user_id: user.id } });
    if (error) throw new Error('Supabase Auth: ' + error.message);
  }
  await db.run(db.from('users').update({ last_login: Date.now() }).eq('id', user.id));
  return user;
}

// Hesab silinəndə Supabase Auth-dakı Google qeydi də silinir
async function removeOAuth(userId) {
  const row = await db.one(db.from('settings').select('value').eq('key', linkKey(userId)));
  if (!row) return;
  const { error } = await db.auth().admin.deleteUser(row.value.authId);
  if (error) console.error('Supabase Auth istifadəçisi silinmədi:', error.message);
  await db.run(db.from('settings').delete().eq('key', linkKey(userId)));
}

module.exports = { NO_PASSWORD, signInWithGoogle, removeOAuth };
