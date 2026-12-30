// Saytı eyni serverdən paylayır. Diskdəki frontend faylları dəyişmir: api.js və config.js
// göndərilərkən API_BASE və AI_ENDPOINT avtomatik bu serverə yönəldilir, data.js və
// data-susa.js isə boş göndərilir (məkanlar API-dən gəlir).
const fs = require('fs');
const path = require('path');
const express = require('express');
const config = require('./config');

// Yalnız bu fayllar və js/, css/, images/ qovluqları açıqdır (backend/, docs/, .env və digər fayllar heç vaxt paylanmır)
const FILES = ['index.html', 'admin.html', 'biznes.html', 'sw.js'];
const DIRS = ['js', 'css', 'images'];

// Brauzerə yalnız publishable (anon) açar verilə bilər
function publicKey() {
  const k = config.supabasePublishableKey;
  if (!k) return '';
  let role = '';
  try { role = JSON.parse(Buffer.from(k.split('.')[1], 'base64url')).role; } catch { /* yeni formatlı açar */ }
  if (k.startsWith('sb_publishable_') || role === 'anon') return k;
  console.error('SUPABASE_PUBLISHABLE_KEY publishable açar deyil, brauzerə göndərilmədi!');
  return '';
}

function rewrite(file, ...replacements) {
  return (req, res) => {
    const src = fs.readFileSync(path.join(config.frontendDir, file), 'utf8');
    res.type('js').set('Cache-Control', 'no-cache').send(replacements.reduce((s, [from, to]) => s.replace(from, () => to), src));
  };
}

module.exports = function frontend() {
  const router = express.Router();
  router.get('/js/api.js', rewrite('js/api.js', [/const API_BASE = .*;/, "const API_BASE = '/v1';"]));
  const key = publicKey();
  // Dify qoşulmayıbsa sayt hər sualda 503 almır, birbaşa öz daxili köməkçisini işlədir
  const ai = config.difyUrl && config.difyKey ? '/v1/ai/ask' : '';
  const edits = [[/const AI_ENDPOINT = .*;/, `const AI_ENDPOINT = '${ai}';`]];
  if (key) edits.push([/const SUPABASE_PUBLISHABLE_KEY = '[^']*';/, `const SUPABASE_PUBLISHABLE_KEY = ${JSON.stringify(key)};`]);
  if (key && config.supabaseUrl) edits.push([/const SUPABASE_URL = '[^']*';/, `const SUPABASE_URL = ${JSON.stringify(config.supabaseUrl)};`]);
  router.get('/js/config.js', rewrite('js/config.js', ...edits));
  const script = body => (req, res) => res.type('js').set('Cache-Control', 'no-cache').send(body);
  router.get('/js/data.js', script('const categoryData = {}; // məkanlar /v1/places-dən yüklənir\n'));
  router.get('/js/data-susa.js', script('// məkanlar /v1/places-dən yüklənir\n'));
  router.get('/favicon.ico', (req, res) => res.sendFile(path.join(config.frontendDir, 'images', 'logo.png')));
  router.get('/', (req, res) => res.sendFile(path.join(config.frontendDir, 'index.html')));
  FILES.forEach(f => router.get('/' + f, (req, res) => res.sendFile(path.join(config.frontendDir, f))));
  // api.js, config.js, data.js və data-susa.js yuxarıdakı yollarda cavablanır, bura çatmır
  DIRS.forEach(d => router.use('/' + d, express.static(path.join(config.frontendDir, d), { index: false })));
  return router;
};
