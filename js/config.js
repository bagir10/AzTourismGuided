// =====================================================================
// SAYTIN PARAMETRLƏRİ
// =====================================================================
// Bu e-poçtla daxil olan istifadəçinin kabinetində "Admin panel" keçidi görünür (demo, real təhlükəsizlik deyil)
const ADMIN_EMAILS = ['admin@azturizm.az'];

// Real Sİ üçün öz serverinin ünvanı: POST {question, lang} -> {answer}.
// Server qoşuludursa (js/api.js → API_BASE) onun /ai/ask ünvanıdır; cavab gəlməsə daxili köməkçi işləyir.
// Boşdursa: Admin paneldə yazılmış Gemini açarı (yalnız test) və ya daxili köməkçi işləyir.
const AI_ENDPOINT = typeof API_BASE === 'string' && API_BASE ? API_BASE + '/ai/ask' : '';

// Google ilə giriş (js/google-auth.js). Yalnız publishable açar yazıla bilər (brauzer üçündür, gizli deyil).
// Backend saytı özü paylayanda .env-dəki açarla əvəz edir.
const SUPABASE_URL = 'https://nnblttlpmpgqataooeql.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_E2yIrMRLrk1TpMlHuuEkLA_j1hVeCpy';

// ---- Xəritə (Google Maps, saytın içində) ----
// Boş qalsa açarsız embed işləyir. Rəsmi Maps Embed API üçün Google Cloud-da açar yaradın,
// onu yalnız saytın domeninə məhdudlaşdırın və bura yazın.
const GOOGLE_MAPS_KEY = '';

// Şəhər mərkəzləri (xəritə və hava üçün)
const CITY_CENTERS = { susa: { lat: 39.7583, lng: 46.7486 }, xankendi: { lat: 39.8153, lng: 46.7519 } };

// ---- Qiymətlər və qaydalar ----
// Kep tələbə: sabit qiymət yoxdur. Tələbə brendli köynək və kepka geyinir, turun sonunda turist
// istədiyi məbləği kepkaya qoyur (bəxşiş). Sayt ödəniş götürmür.
const COMPANION_TIP = true;
const LASTMINUTE_MAX_DAYS = 3;       // Endirimli tur başlamasına ən çoxu neçə gün qalmış qoyula bilər
const EXPERIENCE_COMMISSION = 0.12;  // Mini-təcrübələrdən komissiya (10–15%)
const GROUP_MAX = 3;                 // Birgə səyahət: maksimum nəfər

// Abunə paketləri. requestsPerWeek: tur şirkətlərinə həftəlik sorğu limiti (null = limitsiz)
// Plus paketinin tərkibi hələ dəqiqləşdirilməyib (available: false)
const PLANS = {
  free: { price: 0, requestsPerWeek: 2, aiRoute: false, available: true },
  plus: { price: 25, requestsPerWeek: null, aiRoute: false, available: false },
  pro: { price: 45, requestsPerWeek: 10, aiRoute: true, available: true }
};

// ---- Coin və kolleksiya sistemi (check-in) ----
// Hamısını server də yoxlamalıdır: brauzerdəki yoxlama yalnız istifadəçiyə ilkin cavab üçündür.
const REWARDS = {
  checkinCoins: 50,        // hər təsdiqlənmiş check-in üçün
  radiusM: 100,            // istifadəçi məkana bu qədər yaxın olmalıdır (metr)
  maxAccuracyM: 150,       // GPS dəqiqliyi bundan pisdirsə check-in qəbul olunmur
  photoMaxAgeMin: 10,      // şəkil bu qədər dəqiqədən köhnə olmamalıdır (evdən köhnə şəkil yükləməyin qarşısı)
  maxSpeedKmh: 150,        // iki check-in arası "uçmaq" (saxta GPS) yoxlaması
  dailyLimit: 10,          // gündə ən çox check-in
  streakDays: 3,           // ardıcıl gün seriyası → 2x
  placesPerDay: 3,         // bir gündə fərqli məkan → 2x
  couponDays: 30           // kuponun etibarlılıq müddəti
};
// Kolleksiya nişanları. places: check-in edildikdə nişan verilir; rule: xüsusi şərt
const REWARD_BADGES = [
  { id: 'cidir', icon: 'fa-mountain-sun', color: '#6a9c3f', places: ['parks_susa|susa-cidir-duzu'], name: { AZ: 'Cıdır düzü', ENG: 'Jidir Plain', RU: 'Джыдыр дюзю' } },
  { id: 'qala', icon: 'fa-dungeon', color: '#8a6a3a', places: ['landmarks_susa|susa-gence-qapisi', 'landmarks_susa|susa-susa-qalasi'], name: { AZ: 'Qala qapısı', ENG: 'Fortress Gate', RU: 'Крепостные ворота' } },
  { id: 'xanqizi', icon: 'fa-droplet', color: '#3a8fb0', places: ['landmarks_susa|susa-bulaq-xan-qizi'], name: { AZ: 'Xan qızı', ENG: 'Khan\'s Daughter', RU: 'Ханская дочь' } },
  { id: 'mugam', icon: 'fa-music', color: '#a0522d', places: ['landmarks_susa|susa-uzeyir-hacibeylinin-ev-muzeyi', 'landmarks_susa|susa-bulbulun-evi'], name: { AZ: 'Muğam', ENG: 'Mugham', RU: 'Мугам' } },
  { id: 'zefer', icon: 'fa-flag', color: '#c0392b', places: ['parks_xankendi|xankendi-zefer-parki'], name: { AZ: 'Zəfər', ENG: 'Victory', RU: 'Победа' } },
  { id: 'xaribulbul', icon: 'fa-seedling', color: '#7b3fa0', rule: 'streak', name: { AZ: 'Xarıbülbül', ENG: 'Kharibulbul', RU: 'Харыбюльбюль' } },
  { id: 'at', icon: 'fa-horse', color: '#c9a227', rule: 'rare', rare: true, name: { AZ: 'Qarabağ atı', ENG: 'Karabakh Horse', RU: 'Карабахский скакун' } }
];
// Coin mağazası
const REWARD_SHOP = [
  { id: 'c-rest10', kind: 'coupon', scope: 'restaurant', percent: 10, cost: 300, icon: 'fa-utensils', name: { AZ: 'Restoranda 10% endirim kuponu', ENG: '10% restaurant discount coupon', RU: 'Купон -10% в ресторане' } },
  { id: 'c-stay10', kind: 'coupon', scope: 'stay', percent: 10, cost: 600, icon: 'fa-bed', name: { AZ: 'Otel və qonaq evində 10% endirim', ENG: '10% off at hotels and guesthouses', RU: '-10% в отелях и гостевых домах' } },
  { id: 'b-at', kind: 'badge', badge: 'at', cost: 800, icon: 'fa-horse', name: { AZ: 'Nadir fiqur: Qarabağ atı', ENG: 'Rare figure: Karabakh Horse', RU: 'Редкая фигура: Карабахский скакун' } },
  { id: 's-magnet', kind: 'souvenir', cost: 1500, icon: 'fa-gift', available: false, name: { AZ: 'Fiziki suvenir (maqnit)', ENG: 'Physical souvenir (magnet)', RU: 'Сувенир (магнит)' } }
];
