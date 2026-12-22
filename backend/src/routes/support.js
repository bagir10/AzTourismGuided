// Dəstək: operatora müraciət və Sİ söhbət jurnalı
const router = require('express').Router();
const db = require('../db');
const A = require('../auth');
const U = require('../utils');
const { notify } = require('../services/notify');

const limit = A.limiter(10, 15);

router.post('/tickets', limit, A.optionalUser, async (req, res) => {
  const b = req.body || {};
  const t = {
    id: U.uid('k'), code: U.code('SUP'), userEmail: req.user ? req.user.email : null, status: 'open', createdAt: Date.now(), replies: [],
    name: U.safeName(b.name, { max: 100, required: true, name: 'Ad' }),
    contact: U.str(b.contact, { max: 200, required: true, name: 'Əlaqə' }),
    message: U.str(b.message, { max: 3000, required: true, name: 'Mesaj' }),
    chatId: U.str(b.chatId, { max: 60 }),
    chat: U.list(b.chat, 20).map(m => ({ role: m && m.role === 'user' ? 'user' : 'bot', text: U.str(String((m && m.text) || '').slice(0, 2000), { max: 2000 }), t: Number(m && m.t) || Date.now(), src: U.str(m && m.src, { max: 20 }) })),
    lang: U.lang(b.lang)
  };
  await db.run(db.from('tickets').insert({ id: t.id, user_id: req.user ? req.user.id : null, created: t.createdAt, data: t }));
  await notify('admin', 'ticket.new', { code: t.code, name: t.name });
  res.status(201).json(t);
});

router.get('/tickets/my', A.requireUser, async (req, res) => {
  const rows = await db.all(() => db.from('tickets').select('data').eq('user_id', req.user.id).order('created', { ascending: false }).order('seq', { ascending: false }));
  res.json(rows.map(r => r.data));
});

router.post('/messages', A.limiter(300, 15), A.optionalUser, async (req, res) => {
  const b = req.body || {};
  const id = U.str(b.chatId, { max: 60, required: true, name: 'chatId' });
  const msg = { role: b.role === 'user' ? 'user' : 'bot', text: U.str(b.text, { max: 3000, required: true, name: 'text' }), t: Date.now(), src: U.str(b.src, { max: 20 }) };
  const userId = req.user ? req.user.id : null;

  const row = await db.one(db.from('chats').select('user_id').eq('id', id));
  if (!row) {
    const chat = { id, user: req.user ? req.user.email : null, started: Date.now(), messages: [msg] };
    try {
      await db.run(db.from('chats').insert({ id, user_id: userId, started: chat.started, data: chat }));
      return res.status(201).json({});
    } catch (e) { if (!db.isDuplicate(e)) throw e; } // paralel sorğu artıq yaradıb
  } else if (row.user_id && row.user_id !== userId) U.fail(403, 'FORBIDDEN', 'Söhbət sizin deyil');

  await db.mutate('chats', id, chat => { chat.messages = [...chat.messages, msg].slice(-100); });
  res.status(201).json({});
});

module.exports = router;
