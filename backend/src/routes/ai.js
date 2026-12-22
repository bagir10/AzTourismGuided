// Dify.ai Chatflow proxy. Açar yalnız serverdə qalır.
// POST /ai/ask {question, lang, conversationId?} → {answer, conversationId}
const crypto = require('crypto');
const router = require('express').Router();
const config = require('../config');
const A = require('../auth');
const { fail, str, lang } = require('../utils');

const LANG = { AZ: 'Azərbaycan', ENG: 'English', RU: 'Русский' };

router.post('/ask', A.limiter(20, 1), async (req, res) => {
  const b = req.body || {};
  const question = str(b.question, { max: 2000, required: true, name: 'question' });
  const l = lang(b.lang);
  // 503 alanda sayt öz daxili köməkçisinə keçir
  if (!config.difyUrl || !config.difyKey) fail(503, 'AI_NOT_CONFIGURED', 'Sİ köməkçi qoşulmayıb');

  const user = 'web-' + crypto.createHash('sha256').update(req.ip || '').digest('hex').slice(0, 16);
  let data;
  try {
    const r = await fetch(config.difyUrl + '/chat-messages', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + config.difyKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inputs: { lang: LANG[l] }, query: question, response_mode: 'blocking', conversation_id: str(b.conversationId, { max: 100 }), user }),
      signal: AbortSignal.timeout(60000)
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
    data = await r.json();
  } catch (e) {
    console.error('Dify xətası:', e.message);
    fail(502, 'AI_UNAVAILABLE', 'Sİ xidməti cavab vermədi');
  }
  const answer = String(data.answer || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
  res.json({ answer: answer || 'OPERATOR', conversationId: data.conversation_id || '' });
});

module.exports = router;
