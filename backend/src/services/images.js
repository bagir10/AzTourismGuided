// Şəkil yaddaşı: dataURL və ya xam bayt → uploads/ qovluğunda fayl → tam URL
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config');
const { fail, invalid } = require('../utils');

const MAX = 4 * 1024 * 1024;
function detect(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 4).toString('hex') === '89504e47') return 'png';
  if (buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}
function saveBuffer(buf) {
  if (buf.length > MAX) fail(413, 'FILE_TOO_LARGE', 'Şəkil 4 MB-dan böyükdür');
  const ext = detect(buf);
  if (!ext) invalid('Yalnız JPG, PNG və ya WEBP şəkil qəbul olunur');
  fs.mkdirSync(config.uploadDir, { recursive: true });
  const name = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32) + '.' + ext;
  fs.writeFileSync(path.join(config.uploadDir, name), buf);
  return `${config.publicUrl}/uploads/${name}`;
}
// Frontend-dən gələn dəyər: dataURL → fayla çevrilir; mövcud URL və ya images/... yolu olduğu kimi qalır
function storeImage(v) {
  if (!v) return '';
  if (typeof v !== 'string') invalid('Şəkil düzgün deyil');
  const m = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(v);
  if (m) return saveBuffer(Buffer.from(m[1], 'base64'));
  if (v.length <= 500 && /^(https?:\/\/|images\/)[^\s"'<>\\]+$/.test(v)) return v;
  return invalid('Şəkil ünvanı düzgün deyil');
}
module.exports = { saveBuffer, storeImage };
