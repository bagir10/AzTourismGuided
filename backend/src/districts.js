// Rayon id-ləri js/regions-data.js ilə eynidir (npm test bunu yoxlayır).
// İstisna: sayt daxilində "susa" və "xankendi" adlanan şəhərlər bazada və API-də "shusha" və "khankendi"-dir.
const { invalid } = require('./utils');

const MAP_IDS = ['baku', 'absheron', 'khizi', 'sumqayit', 'agsu', 'ismayilli', 'gobustan', 'shamakhi', 'ganja', 'dashkasan', 'goranboy', 'goygol',
  'samukh', 'naftalan', 'xankendi', 'susa', 'aghjabadi', 'agdam', 'barda', 'fuzuli', 'khojaly', 'khojavend', 'tartar', 'agstafa', 'gadabay', 'gazakh',
  'shamkir', 'tovuz', 'khachmaz', 'guba', 'gusar', 'shabran', 'siyazan', 'astara', 'jalilabad', 'lankaran', 'lerik', 'masalli', 'yardimli', 'agdash',
  'goychay', 'kurdamir', 'ujar', 'yevlakh', 'zardab', 'mingachevir', 'beylagan', 'imishli', 'saatli', 'sabirabad', 'balakan', 'gakh', 'oghuz', 'gabala',
  'shaki', 'zagatala', 'jabrayil', 'kalbajar', 'lachin', 'gubadli', 'zangilan', 'bilasuvar', 'hajigabul', 'neftchala', 'salyan', 'shirvan', 'babek',
  'julfa', 'kangarli', 'nakhchivan-city', 'ordubad', 'sadarak', 'shahbuz', 'sharur'];
const NAMES = { susa: 'shusha', xankendi: 'khankendi' };
const toDistrict = id => NAMES[id] || id;
const DISTRICTS = new Set(MAP_IDS.map(toDistrict));

// ?district= dəyəri: "susa" da, "shusha" da qəbul olunur
function parseDistrict(v) {
  const d = toDistrict(String(v).trim().toLowerCase());
  return DISTRICTS.has(d) ? d : invalid('Belə rayon yoxdur (məs. shusha, khankendi, guba)');
}
// Miqrasiya (supabase_migration_districts.sql) işlədilməyibsə, rayon cat_key-dən götürülür: hotels_susa → shusha
const districtOf = row => row.district || toDistrict(String(row.cat_key).split('_')[1] || '');

module.exports = { MAP_IDS, parseDistrict, districtOf };
