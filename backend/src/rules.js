// Serverin öz qaydaları: paketlər, limitlər, coin sistemi. Brauzerdən gələn dəyərə etibar edilmir.
// js/config.js ilə eyni olmalıdır (npm test bunu yoxlayır).
const PLANS = {
  free: { price: 0, requestsPerWeek: 2, available: true },
  plus: { price: 25, requestsPerWeek: null, available: false },
  pro: { price: 45, requestsPerWeek: 10, available: true }
};
const PLAN_DAYS = 30;
const GROUP_MAX = 3;
const LASTMINUTE_MAX_DAYS = 3;
const REWARDS = {
  checkinCoins: 50, radiusM: 100, maxAccuracyM: 150, photoMaxAgeMin: 10, maxSpeedKmh: 150,
  dailyLimit: 10, streakDays: 3, placesPerDay: 3, couponDays: 30
};
const BADGES = [
  { id: 'cidir', places: ['parks_susa|susa-cidir-duzu'] },
  { id: 'qala', places: ['landmarks_susa|susa-gence-qapisi', 'landmarks_susa|susa-susa-qalasi'] },
  { id: 'xanqizi', places: ['landmarks_susa|susa-bulaq-xan-qizi'] },
  { id: 'mugam', places: ['landmarks_susa|susa-uzeyir-hacibeylinin-ev-muzeyi', 'landmarks_susa|susa-bulbulun-evi'] },
  { id: 'zefer', places: ['parks_xankendi|xankendi-zefer-parki'] },
  { id: 'xaribulbul', rule: 'streak' },
  { id: 'at', rule: 'rare' }
];
const SHOP = [
  { id: 'c-rest10', kind: 'coupon', scope: 'restaurant', percent: 10, cost: 300, name: 'Restoranda 10% endirim kuponu' },
  { id: 'c-stay10', kind: 'coupon', scope: 'stay', percent: 10, cost: 600, name: 'Otel və qonaq evində 10% endirim' },
  { id: 'b-at', kind: 'badge', badge: 'at', cost: 800, name: 'Nadir fiqur: Qarabağ atı' },
  { id: 's-magnet', kind: 'souvenir', cost: 1500, available: false, name: 'Fiziki suvenir (maqnit)' }
];

module.exports = { PLANS, PLAN_DAYS, GROUP_MAX, LASTMINUTE_MAX_DAYS, REWARDS, BADGES, SHOP };
