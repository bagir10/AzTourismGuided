// Frontend-in data fayllarından seed/data.json yaradır: npm run seed:export
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', '..');
const src = ['data.js', 'data-susa.js', 'zones-data.js', 'demo-data.js'].map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8')).join('\n');
const ctx = vm.createContext({});
vm.runInContext(src + '\n;this.out = { places: categoryData, zones: OFFICIAL_ZONES, safety: SAFETY, businesses: DEMO.businesses, tours: DEMO.tours };', ctx);
const out = ctx.out;

fs.writeFileSync(path.join(__dirname, 'data.json'), JSON.stringify(out, null, 1));
const total = Object.values(out.places).reduce((s, a) => s + a.length, 0);
console.log(`seed/data.json: ${total} məkan, ${out.zones.length} zona, ${out.businesses.length} demo biznes, ${out.tours.length} demo tur`);
