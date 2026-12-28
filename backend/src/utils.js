const crypto = require('crypto');

class ApiError extends Error {
  constructor(status, code, message, details) { super(message || code); this.status = status; this.code = code; this.details = details; }
}
const fail = (status, code, message, details) => { throw new ApiError(status, code, message, details); };
const invalid = message => fail(400, 'VALIDATION', message);
const notFound = () => fail(404, 'NOT_FOUND', 'Tapılmadı');

const uid = prefix => prefix + Date.now().toString(36) + crypto.randomBytes(5).toString('hex');
const code = prefix => prefix + '-' + crypto.randomBytes(4).toString('hex').slice(0, 6).toUpperCase();

// Mətn sahəsi: tip, boşluq və uzunluq yoxlaması
function str(v, { max = 500, required = false, name = 'sahə' } = {}) {
  if (v === undefined || v === null) v = '';
  if (typeof v !== 'string' && typeof v !== 'number') invalid(`${name}: mətn olmalıdır`);
  v = String(v).trim();
  if (required && !v) invalid(`${name} boş ola bilməz`);
  if (v.length > max) invalid(`${name}: ən çox ${max} simvol`);
  return v;
}
// Frontend bəzi adları onclick atributunun içinə yazır, ona görə dırnaq və teq simvolları silinir
const safeName = (v, opts) => str(v, opts).replace(/[<>"'`\\]/g, '’').trim();
function email(v) {
  const e = str(v, { max: 200, required: true, name: 'email' }).toLowerCase();
  if (!/^[^\s@<>"'`\\]+@[^\s@<>"'`\\]+\.[^\s@<>"'`\\]+$/.test(e)) invalid('E-poçt düzgün deyil');
  return e;
}
function password(v) {
  if (typeof v !== 'string' || v.length < 6 || Buffer.byteLength(v) > 72) invalid('Parol 6–72 simvol olmalıdır');
  return v;
}
function num(v, { min = 0, max = 1e9, name = 'rəqəm' } = {}) {
  const n = Number(v);
  if (v === '' || v === null || v === undefined || !Number.isFinite(n) || n < min || n > max) invalid(`${name} düzgün deyil`);
  return n;
}
const optNum = (v, opts) => (v === '' || v === null || v === undefined ? null : num(v, opts));
function oneOf(v, list, name) { if (!list.includes(v)) invalid(`${name}: ${list.join(' | ')}`); return v; }
function isDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}
const dayBaku = t => new Date(t + 4 * 3600e3).toISOString().slice(0, 10);
const todayBaku = () => dayBaku(Date.now());
const addDays = (day, n) => new Date(Date.parse(day) + n * 864e5).toISOString().slice(0, 10);
const PHONE = /^\+?[\d\s()-]{9,}$/;
function phone(v) {
  const p = str(v, { max: 30, required: true, name: 'Telefon' });
  return PHONE.test(p) ? p : invalid('Telefon nömrəsi düzgün deyil');
}
// Gündəlik iş saatı: "09:00-18:00"; gecəyarısından keçə bilər ("10:00-02:00")
function hoursRange(v) {
  const x = str(v, { max: 20 }).replace(/\s/g, '').replace(/[–—]/g, '-');
  if (x === '24/7') return '00:00-24:00';
  const m = /^((?:[01]\d|2[0-3]):[0-5]\d)-((?:[01]\d|2[0-3]):[0-5]\d|24:00)$/.exec(x);
  if (x && (!m || m[1] === m[2])) invalid('İş saatı düzgün deyil (məs. 09:00-18:00)');
  return x;
}
const lang = v => (['AZ', 'ENG', 'RU'].includes(v) ? v : 'AZ');
const tri = (v, max = 4000) => {
  const o = v && typeof v === 'object' ? v : { AZ: v };
  return { AZ: str(o.AZ, { max }), ENG: str(o.ENG, { max }), RU: str(o.RU, { max }) };
};
function httpUrl(v) {
  const s = str(v, { max: 300 });
  if (!s) return '';
  return /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : invalid('Vebsayt http(s):// ilə başlamalıdır');
}
const list = (v, max = 30) => (Array.isArray(v) ? v.slice(0, max) : []);

module.exports = { ApiError, fail, invalid, notFound, uid, code, str, safeName, email, password, num, optNum, oneOf, isDate, dayBaku, todayBaku, addDays, phone, hoursRange, lang, tri, httpUrl, list };
