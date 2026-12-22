// Bildirişlər: bazaya yazılır; NOTIFY_WEBHOOK_URL varsa ora da POST olunur
// (e-poçt / SMS / WhatsApp xidməti həmin webhook-a qoşulur).
const db = require('../db');
const config = require('../config');

// Bildiriş xətası əsas əməliyyatı dayandırmır
async function notify(to, event, payload = {}, lang = 'AZ') {
  const msg = { to, event, lang, payload };
  try { await db.run(db.from('notifications').insert({ created: Date.now(), data: msg })); }
  catch (e) { console.error('Bildiriş yazılmadı:', e.message); }
  if (config.notifyUrl) {
    fetch(config.notifyUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(msg), signal: AbortSignal.timeout(8000) })
      .catch(e => console.error('Bildiriş göndərilmədi:', e.message));
  }
}
module.exports = { notify };
