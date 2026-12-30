const path = require('path');
const env = process.env;
const root = path.join(__dirname, '..');
const port = Number(env.PORT) || 3000;
// PUBLIC_URL yazılmayıbsa, Render öz ünvanını RENDER_EXTERNAL_URL-də verir
const publicUrl = (env.PUBLIC_URL || env.RENDER_EXTERNAL_URL || `http://localhost:${port}`).replace(/\/+$/, '');
const production = env.NODE_ENV === 'production';

module.exports = {
  root,
  port,
  publicUrl,
  production,
  frontendDir: path.join(root, '..'),
  serveFrontend: env.SERVE_FRONTEND !== 'false',
  corsOrigins: (env.CORS_ORIGINS || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean),
  supabaseUrl: (env.SUPABASE_URL || '').replace(/\/+$/, ''),
  supabaseKey: env.SUPABASE_SECRET_KEY || '',
  supabasePublishableKey: env.SUPABASE_PUBLISHABLE_KEY || '',
  uploadDir: path.resolve(root, env.UPLOAD_DIR || './uploads'),
  // Tələbə biletləri: heç bir ünvanla paylanmır, yalnız adminə API ilə verilir
  privateDir: path.resolve(root, env.PRIVATE_DIR || (env.UPLOAD_DIR || './uploads') + '-private'),
  trustProxy: Number(env.TRUST_PROXY) || 0,
  adminEmail: (env.ADMIN_EMAIL || 'admin@azturizm.az').toLowerCase(),
  adminPassword: env.ADMIN_PASSWORD || '',
  seedDemo: env.SEED_DEMO === 'true' && !production,
  paymentProvider: env.PAYMENT_PROVIDER || (production ? 'none' : 'mock'),
  webhookSecret: env.PAYMENT_WEBHOOK_SECRET || '',
  geminiKey: (env.GEMINI_API_KEY || '').trim(),
  // gemini-2.5-flash yeni açarlara bağlıdır, Google əvəzinə bu modeli tövsiyə edir
  geminiModel: (env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim(),
  notifyUrl: env.NOTIFY_WEBHOOK_URL || ''
};
