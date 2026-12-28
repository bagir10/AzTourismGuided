const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const config = require('./config');
const { ApiError } = require('./utils');
const { isMissing } = require('./db');

const app = express();
app.disable('x-powered-by');
if (config.trustProxy) app.set('trust proxy', config.trustProxy);

app.use((req, res, next) => { res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' }); next(); });
app.use('/uploads', express.static(config.uploadDir, { index: false }));

const api = express.Router();
api.use(cors({ origin: config.corsOrigins, allowedHeaders: ['Content-Type', 'Authorization'], methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] }));
// Webhook imzası xam gövdə üzərində yoxlanır, ona görə JSON parser-dən əvvəl
api.use('/payments/webhook', express.raw({ type: () => true, limit: '100kb' }));
// Şəkil (dataURL) göndərilən yollar üçün böyük limit, qalanları üçün kiçik
const big = express.json({ limit: '15mb' }), ticket = express.json({ limit: '6mb' }), small = express.json({ limit: '200kb' });
api.use((req, res, next) => (/^\/(biz\/(me|tours)|admin\/(tours|places|blog|popups|stories)|uploads)(\/|$)/.test(req.path) ? big : /^\/biz\/register\/?$/.test(req.path) ? ticket : small)(req, res, next));

api.get('/health', (req, res) => res.json({ ok: true }));
api.use('/auth', require('./routes/auth'));
api.use('/bookings', require('./routes/bookings'));
api.use('/payments', require('./routes/payments'));
api.use('/businesses', require('./routes/businesses'));
api.use('/biz', require('./routes/biz'));
api.use('/companions', require('./routes/companions'));
api.use('/transport', require('./routes/transport'));
api.use(require('./routes/home'));
api.use('/tours', require('./routes/tours'));
api.use('/group-trips', require('./routes/groups'));
api.use('/subscription', require('./routes/plans'));
api.use(require('./routes/rewards'));
api.use('/trip-requests', require('./routes/trips'));
api.use('/buddies', require('./routes/buddies'));
api.use('/today', require('./routes/today'));
api.use('/places', require('./routes/places'));
api.use('/reviews', require('./routes/reviews'));
api.use('/favorites', require('./routes/favorites'));
api.use('/zones', require('./routes/zones'));
api.use('/routes', require('./routes/routes'));
api.use('/ai', require('./routes/ai'));
api.use('/support', require('./routes/support'));
api.use('/sos', require('./routes/sos'));
api.use('/subscriptions', require('./routes/subscriptions'));
api.use('/uploads', require('./routes/uploads'));
api.use('/admin', require('./routes/admin'));
api.use((req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Belə endpoint yoxdur' } }));
app.use('/v1', api);

if (config.serveFrontend && fs.existsSync(path.join(config.frontendDir, 'index.html'))) app.use(require('./frontend')());

app.use((req, res) => res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Tapılmadı' } }));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err instanceof ApiError) return res.status(err.status).json({ error: { ...err.details, code: err.code, message: err.message } });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: { code: 'FILE_TOO_LARGE', message: 'Sorğu çox böyükdür' } });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: { code: 'VALIDATION', message: 'JSON düzgün deyil' } });
  if (isMissing(err)) {
    console.error(err.message);
    return res.status(503).json({ error: { code: 'MIGRATION_REQUIRED', message: 'Baza yenilənməyib: supabase_migration_frontend_v2.sql faylını Supabase SQL Editor-da işlədin' } });
  }
  console.error(err);
  res.status(500).json({ error: { code: 'SERVER_ERROR', message: 'Server xətası' } });
});

module.exports = app;
