require('dotenv').config({ path: require('path').join(__dirname, '.env'), quiet: true });
const config = require('./src/config');
const app = require('./src/app');
const db = require('./src/db');

// Bağlantı problemi dərhal görünsün
db.run(db.from('settings').select('key').limit(1))
  .then(() => console.log('Supabase bağlantısı: OK'))
  .catch(e => console.error('Supabase bağlantısı alınmadı:', e.message, '\n.env açarlarını və supabase_schema.sql-in işlədildiyini yoxlayın.'));

app.listen(config.port, () => {
  console.log(`AzTurizm backend: ${config.publicUrl}  (API: ${config.publicUrl}/v1)`);
  if (config.serveFrontend) console.log(`Sayt: ${config.publicUrl}/  ·  Admin: /admin.html  ·  Biznes: /biznes.html`);
});
